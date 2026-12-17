import TimetableSession from '../models/TimetableSession.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { generateAITimetable, rescheduleMissedSessions, validateSchedule } from '../services/aiTimetableService.js';

// @desc    Get timetable sessions
// @route   GET /api/timetable?startDate=...&endDate=...
// @access  Private
export const getTimetable = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate, status } = req.query;

    const query = { userId };
    if (status) query.status = status;
    if (startDate || endDate) {
      query.startTime = {};
      if (startDate) query.startTime.$gte = new Date(startDate);
      if (endDate) query.startTime.$lte = new Date(endDate);
    }

    const sessions = await TimetableSession.find(query)
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name difficulty')
      .populate('taskId', 'title dueDate priority')
      .sort({ startTime: 1 });

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI timetable schedule
// @route   POST /api/timetable/generate
// @access  Private
export const generateSchedule = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { startDate, daysAhead = 7, clearExisting = false } = req.body;

    const [user, subjects, topics, tasks] = await Promise.all([
      User.findById(userId),
      Subject.find({ userId }),
      Topic.find({ userId }),
      Task.find({ userId, status: { $ne: 'Completed' } }),
    ]);

    const generatedSessions = await generateAITimetable({
      subjects,
      topics,
      tasks,
      preferences: user?.preferences,
      startDate: startDate || new Date(),
      daysAhead: parseInt(daysAhead, 10) || 7,
    });

    if (clearExisting) {
      const start = new Date(startDate || new Date());
      const end = new Date(start.getTime() + daysAhead * 24 * 60 * 60 * 1000);
      await TimetableSession.deleteMany({
        userId,
        startTime: { $gte: start, $lte: end },
        status: 'Scheduled',
      });
    }

    // Save generated sessions
    const docsToInsert = generatedSessions.map((s) => ({
      userId,
      subjectId: s.subjectId || null,
      topicId: s.topicId || null,
      taskId: s.taskId || null,
      title: s.title,
      startTime: s.startTime,
      endTime: s.endTime,
      durationMinutes: s.durationMinutes,
      sessionType: s.sessionType || 'Study',
      status: 'Scheduled',
      aiSuggested: true,
      notes: s.notes || '',
    }));

    const inserted = await TimetableSession.insertMany(docsToInsert);

    const populated = await TimetableSession.find({ _id: { $in: inserted.map((d) => d._id) } })
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name difficulty')
      .populate('taskId', 'title dueDate priority')
      .sort({ startTime: 1 });

    res.status(201).json({
      success: true,
      message: `Successfully generated ${inserted.length} study sessions.`,
      count: inserted.length,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reschedule missed sessions into upcoming available slots
// @route   POST /api/timetable/reschedule
// @access  Private
export const rescheduleMissed = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    // Find sessions that were scheduled in the past but neither completed nor marked skipped
    const pastPendingSessions = await TimetableSession.find({
      userId,
      startTime: { $lt: now },
      status: 'Scheduled',
    });

    if (pastPendingSessions.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No missed sessions require rescheduling.',
        data: [],
      });
    }

    const [user, upcomingSessions] = await Promise.all([
      User.findById(userId),
      TimetableSession.find({ userId, startTime: { $gte: now }, status: 'Scheduled' }),
    ]);

    // Compute rescheduled slots
    const newSessions = rescheduleMissedSessions(pastPendingSessions, upcomingSessions, user?.preferences);

    // Mark past sessions as Missed
    await TimetableSession.updateMany(
      { _id: { $in: pastPendingSessions.map((s) => s._id) } },
      { status: 'Missed' }
    );

    // Save newly rescheduled sessions
    const docs = newSessions.map((s) => ({ ...s, userId }));
    const inserted = await TimetableSession.insertMany(docs);

    const populated = await TimetableSession.find({ _id: { $in: inserted.map((d) => d._id) } })
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name difficulty')
      .populate('taskId', 'title dueDate priority');

    res.status(200).json({
      success: true,
      message: `Rescheduled ${inserted.length} missed sessions into open slots.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create manual timetable session
// @route   POST /api/timetable
// @access  Private
export const createSession = async (req, res, next) => {
  try {
    const { subjectId, topicId, taskId, title, startTime, endTime, durationMinutes, sessionType, notes } = req.body;

    if (!title || !startTime || !endTime) {
      return res.status(400).json({ success: false, message: 'Title, start time, and end time are required.' });
    }

    const calculatedDuration = durationMinutes || Math.round((new Date(endTime) - new Date(startTime)) / 60000);

    const session = await TimetableSession.create({
      userId: req.user._id,
      subjectId: subjectId || null,
      topicId: topicId || null,
      taskId: taskId || null,
      title,
      startTime,
      endTime,
      durationMinutes: calculatedDuration,
      sessionType: sessionType || 'Study',
      notes: notes || '',
    });

    const populated = await TimetableSession.findById(session._id)
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name difficulty')
      .populate('taskId', 'title dueDate priority');

    res.status(201).json({
      success: true,
      message: 'Study session scheduled.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a timetable session
// @route   PUT /api/timetable/:id
// @access  Private
export const updateSession = async (req, res, next) => {
  try {
    const session = await TimetableSession.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    )
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name difficulty')
      .populate('taskId', 'title dueDate priority');

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a timetable session
// @route   DELETE /api/timetable/:id
// @access  Private
export const deleteSession = async (req, res, next) => {
  try {
    const session = await TimetableSession.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Session deleted.',
    });
  } catch (error) {
    next(error);
  }
};

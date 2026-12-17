import CalendarEvent from '../models/CalendarEvent.js';
import TimetableSession from '../models/TimetableSession.js';
import Task from '../models/Task.js';

// @desc    Get all calendar events and integrated sessions
// @route   GET /api/calendar?startDate=...&endDate=...
// @access  Private
export const getCalendarEvents = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate, eventType } = req.query;

    const query = { userId };
    if (eventType) query.eventType = eventType;
    if (startDate || endDate) {
      query.startTime = {};
      if (startDate) query.startTime.$gte = new Date(startDate);
      if (endDate) query.startTime.$lte = new Date(endDate);
    }

    const [events, timetableSessions, tasks] = await Promise.all([
      CalendarEvent.find(query).populate('subjectId', 'name color code').sort({ startTime: 1 }),
      TimetableSession.find({ userId }).populate('subjectId', 'name color code').sort({ startTime: 1 }),
      Task.find({ userId, status: { $ne: 'Completed' } }).populate('subjectId', 'name color code'),
    ]);

    // Format timetable sessions as calendar events
    const sessionEvents = timetableSessions.map((s) => ({
      _id: s._id,
      title: s.title,
      description: s.notes || `${s.sessionType} session`,
      eventType: s.sessionType === 'Revision' ? 'Revision' : 'StudySession',
      startTime: s.startTime,
      endTime: s.endTime,
      subjectId: s.subjectId,
      isTimetableSession: true,
      status: s.status,
    }));

    // Format tasks as calendar events (at due date)
    const taskEvents = tasks.map((t) => {
      const due = new Date(t.dueDate);
      const start = new Date(due.getTime() - (t.estimatedDurationMinutes || 60) * 60000);
      return {
        _id: t._id,
        title: `Due: ${t.title}`,
        description: t.description || `Assignment due (${t.priority} priority)`,
        eventType: 'Assignment',
        startTime: start,
        endTime: due,
        subjectId: t.subjectId,
        isTask: true,
        priority: t.priority,
      };
    });

    // Upcoming Exams for countdown widget
    const now = new Date();
    const upcomingExams = events
      .filter((e) => (e.isExam || e.eventType === 'Exam') && new Date(e.startTime) >= now)
      .map((exam) => {
        const diffMs = new Date(exam.startTime) - now;
        const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        return {
          ...exam.toObject(),
          daysLeft,
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);

    res.status(200).json({
      success: true,
      data: {
        customEvents: events,
        allEvents: [...events, ...sessionEvents, ...taskEvents],
        upcomingExams,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a calendar event
// @route   POST /api/calendar
// @access  Private
export const createCalendarEvent = async (req, res, next) => {
  try {
    const { title, description, eventType, startTime, endTime, subjectId, isExam, examChecklist } = req.body;

    if (!title || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Title, start time, and end time are required.',
      });
    }

    const event = await CalendarEvent.create({
      userId: req.user._id,
      title,
      description: description || '',
      eventType: eventType || (isExam ? 'Exam' : 'Custom'),
      startTime,
      endTime,
      subjectId: subjectId || null,
      isExam: Boolean(isExam || eventType === 'Exam'),
      examChecklist: examChecklist || [],
    });

    const populated = await CalendarEvent.findById(event._id).populate('subjectId', 'name color code');

    res.status(201).json({
      success: true,
      message: 'Event scheduled on calendar.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a calendar event
// @route   PUT /api/calendar/:id
// @access  Private
export const updateCalendarEvent = async (req, res, next) => {
  try {
    const event = await CalendarEvent.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    ).populate('subjectId', 'name color code');

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a calendar event
// @route   DELETE /api/calendar/:id
// @access  Private
export const deleteCalendarEvent = async (req, res, next) => {
  try {
    const event = await CalendarEvent.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Event deleted.',
    });
  } catch (error) {
    next(error);
  }
};

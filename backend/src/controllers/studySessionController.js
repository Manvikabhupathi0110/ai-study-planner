import StudySession from '../models/StudySession.js';
import Topic from '../models/Topic.js';
import StudyGoal from '../models/StudyGoal.js';
import { recordActivity } from '../services/activityService.js';

// @desc    Get study sessions with duration summary
// @route   GET /api/study-sessions?startDate=...&endDate=...
// @access  Private
export const getStudySessions = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate, subjectId } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;
    if (startDate || endDate) {
      query.startTime = {};
      if (startDate) query.startTime.$gte = new Date(startDate);
      if (endDate) query.startTime.$lte = new Date(endDate);
    }

    const sessions = await StudySession.find(query)
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name')
      .sort({ startTime: -1 });

    const totalMinutes = sessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
    const totalHours = Number((totalMinutes / 60).toFixed(1));

    res.status(200).json({
      success: true,
      count: sessions.length,
      totalMinutes,
      totalHours,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Log a completed or active study timer session
// @route   POST /api/study-sessions
// @access  Private
export const createStudySession = async (req, res, next) => {
  try {
    const { subjectId, topicId, startTime, endTime, durationMinutes, notes, status } = req.body;

    const session = await StudySession.create({
      userId: req.user._id,
      subjectId: subjectId || null,
      topicId: topicId || null,
      startTime: startTime || new Date(),
      endTime: endTime || new Date(),
      durationMinutes: durationMinutes || 0,
      notes: notes || '',
      status: status || 'Completed',
    });

    // If a topic was selected and status is completed, increment topic status to In Progress if Not Started
    if (topicId) {
      const topic = await Topic.findOne({ _id: topicId, userId: req.user._id });
      if (topic && topic.status === 'Not Started') {
        topic.status = 'In Progress';
        await topic.save();
      }
    }

    // Automatically update active StudyGoals for DailyHours or WeeklyHours
    if (durationMinutes && durationMinutes > 0) {
      const hoursLogged = durationMinutes / 60;
      await StudyGoal.updateMany(
        {
          userId: req.user._id,
          status: 'Active',
          goalType: { $in: ['DailyHours', 'WeeklyHours'] },
        },
        { $inc: { currentValue: Number(hoursLogged.toFixed(1)) } }
      );
    }

    const populated = await StudySession.findById(session._id)
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name');

    if (session.status === 'Completed') {
      try {
        await recordActivity({
          userId: req.user._id,
          activityType: 'StudySession',
          title: `Study Session (${session.durationMinutes || 0}m)${populated?.subjectId?.name ? ` - ${populated.subjectId.name}` : ''}`,
          metadata: {
            sessionId: session._id,
            durationMinutes: session.durationMinutes,
            subjectId: session.subjectId,
            topicId: session.topicId,
          },
        });
      } catch (actErr) {
        console.warn('[StudySession] Failed to record activity:', actErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Study session recorded successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a study session
// @route   PUT /api/study-sessions/:id
// @access  Private
export const updateStudySession = async (req, res, next) => {
  try {
    const existingSession = await StudySession.findOne({ _id: req.params.id, userId: req.user._id });
    if (!existingSession) {
      return res.status(404).json({ success: false, message: 'Study session not found.' });
    }

    const session = await StudySession.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    )
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name');

    if (req.body.status === 'Completed' && existingSession.status !== 'Completed') {
      try {
        await recordActivity({
          userId: req.user._id,
          activityType: 'StudySession',
          title: `Study Session (${session.durationMinutes || 0}m)${session?.subjectId?.name ? ` - ${session.subjectId.name}` : ''}`,
          metadata: {
            sessionId: session._id,
            durationMinutes: session.durationMinutes,
            subjectId: session.subjectId,
            topicId: session.topicId,
          },
        });
      } catch (actErr) {
        console.warn('[StudySessionUpdate] Failed to record activity:', actErr.message);
      }
    }

    res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a study session
// @route   DELETE /api/study-sessions/:id
// @access  Private
export const deleteStudySession = async (req, res, next) => {
  try {
    const session = await StudySession.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!session) {
      return res.status(404).json({ success: false, message: 'Study session not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Study session deleted.',
    });
  } catch (error) {
    next(error);
  }
};

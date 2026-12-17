import Notification from '../models/Notification.js';
import Task from '../models/Task.js';
import TimetableSession from '../models/TimetableSession.js';
import CalendarEvent from '../models/CalendarEvent.js';

// Helper to generate pending reminders automatically
const autoGenerateNotifications = async (userId) => {
  const now = new Date();

  // 1. Tasks due within 24 hours
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tasksDueSoon = await Task.find({
    userId,
    status: { $ne: 'Completed' },
    dueDate: { $gte: now, $lte: tomorrow },
  });

  for (const task of tasksDueSoon) {
    const key = `task_due_${task._id}_${task.dueDate.toISOString().split('T')[0]}`;
    const exists = await Notification.findOne({ userId, uniqueEventKey: key });
    if (!exists) {
      await Notification.create({
        userId,
        title: `Task Due Soon: ${task.title}`,
        message: `Your task "${task.title}" is due on ${new Date(task.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}!`,
        notificationType: 'Deadline',
        linkUrl: '/tasks',
        uniqueEventKey: key,
      });
    }
  }

  // 2. Upcoming study sessions within 2 hours
  const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const imminentSessions = await TimetableSession.find({
    userId,
    status: 'Scheduled',
    startTime: { $gte: now, $lte: twoHoursFromNow },
  });

  for (const session of imminentSessions) {
    const key = `session_imminent_${session._id}`;
    const exists = await Notification.findOne({ userId, uniqueEventKey: key });
    if (!exists) {
      await Notification.create({
        userId,
        title: `Upcoming Session: ${session.title}`,
        message: `You have a scheduled study session starting at ${new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        notificationType: 'StudySession',
        linkUrl: '/timetable',
        uniqueEventKey: key,
      });
    }
  }

  // 3. Upcoming exams within 7 days
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const upcomingExams = await CalendarEvent.find({
    userId,
    isExam: true,
    startTime: { $gte: now, $lte: sevenDaysFromNow },
  });

  for (const exam of upcomingExams) {
    const key = `exam_countdown_${exam._id}_${now.toISOString().split('T')[0]}`;
    const exists = await Notification.findOne({ userId, uniqueEventKey: key });
    if (!exists) {
      const days = Math.ceil((new Date(exam.startTime) - now) / (1000 * 60 * 60 * 24));
      await Notification.create({
        userId,
        title: `Exam Alert: ${exam.title}`,
        message: `Your exam "${exam.title}" is in ${days} day${days > 1 ? 's' : ''}! Review your checklist in the Calendar.`,
        notificationType: 'Exam',
        linkUrl: '/calendar',
        uniqueEventKey: key,
      });
    }
  }
};

// @desc    Get student notifications with auto-generation
// @route   GET /api/notifications
// @access  Private
export const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Check and trigger timely reminders
    await autoGenerateNotifications(userId);

    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    res.status(200).json({
      success: true,
      unreadCount,
      count: notifications.length,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
export const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
export const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private
export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Notification deleted.',
    });
  } catch (error) {
    next(error);
  }
};

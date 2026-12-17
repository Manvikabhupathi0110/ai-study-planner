import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import StudySession from '../models/StudySession.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';

/**
 * Format a Date object to YYYY-MM-DD
 */
export const getCalendarDateStr = (d = new Date()) => {
  const dateObj = new Date(d);
  return dateObj.toISOString().split('T')[0];
};

/**
 * Calculate consecutive day streaks given an array of sorted unique YYYY-MM-DD strings
 */
export const computeStreaksFromDates = (uniqueDatesSorted) => {
  if (!uniqueDatesSorted || uniqueDatesSorted.length === 0) {
    return { currentStreak: 0, highestStreak: 0, totalActiveDays: 0 };
  }

  const totalActiveDays = uniqueDatesSorted.length;
  const dateSet = new Set(uniqueDatesSorted);

  // 1. Calculate Highest Historical Streak
  let highestStreak = 0;
  let currentRun = 0;
  let prevDate = null;

  for (const dateStr of uniqueDatesSorted) {
    const curDate = new Date(dateStr);
    curDate.setUTCHours(0, 0, 0, 0);

    if (prevDate) {
      const diffMs = curDate.getTime() - prevDate.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        currentRun++;
      } else if (diffDays > 1) {
        currentRun = 1;
      }
    } else {
      currentRun = 1;
    }

    if (currentRun > highestStreak) {
      highestStreak = currentRun;
    }
    prevDate = curDate;
  }

  // 2. Calculate Current Streak
  const todayStr = getCalendarDateStr(new Date());
  const yesterdayObj = new Date();
  yesterdayObj.setUTCDate(yesterdayObj.getUTCDate() - 1);
  const yesterdayStr = getCalendarDateStr(yesterdayObj);

  let currentStreak = 0;
  let checkObj = new Date();
  checkObj.setUTCHours(0, 0, 0, 0);

  // If active today, count backward from today; if not yet active today, check if active yesterday
  if (dateSet.has(todayStr)) {
    // Check starts at today
  } else if (dateSet.has(yesterdayStr)) {
    checkObj.setUTCDate(checkObj.getUTCDate() - 1);
  } else {
    // Both today and yesterday missed -> current streak is 0
    return { currentStreak: 0, highestStreak, totalActiveDays };
  }

  while (dateSet.has(getCalendarDateStr(checkObj))) {
    currentStreak++;
    checkObj.setUTCDate(checkObj.getUTCDate() - 1);
  }

  return {
    currentStreak,
    highestStreak: Math.max(highestStreak, currentStreak),
    totalActiveDays,
  };
};

/**
 * Aggregate all distinct activity dates for user across ActivityLog and existing records
 */
export const getAllActiveDatesForUser = async (userId) => {
  const [logs, sessions, attempts, topics, tasks] = await Promise.all([
    ActivityLog.find({ userId }).select('date').lean(),
    StudySession.find({ userId, status: 'Completed' }).select('startTime').lean(),
    QuizAttempt.find({ userId }).select('attemptedAt').lean(),
    Topic.find({ userId, status: 'Completed', completedAt: { $ne: null } }).select('completedAt').lean(),
    Task.find({ userId, status: 'Completed', completedAt: { $ne: null } }).select('completedAt').lean(),
  ]);

  const datesSet = new Set();

  logs.forEach((l) => l.date && datesSet.add(l.date));
  sessions.forEach((s) => s.startTime && datesSet.add(getCalendarDateStr(s.startTime)));
  attempts.forEach((a) => a.attemptedAt && datesSet.add(getCalendarDateStr(a.attemptedAt)));
  topics.forEach((t) => t.completedAt && datesSet.add(getCalendarDateStr(t.completedAt)));
  tasks.forEach((tk) => tk.completedAt && datesSet.add(getCalendarDateStr(tk.completedAt)));

  return Array.from(datesSet).sort();
};

/**
 * Record a qualifying student learning activity and update streak persistence
 */
export const recordActivity = async ({ userId, activityType, title, metadata = {} }) => {
  if (!userId || !activityType || !title) return null;

  const validTypes = ['TopicCompletion', 'ChapterCompletion', 'QuizAttempt', 'StudySession', 'TaskCompletion'];
  if (!validTypes.includes(activityType)) return null;

  const todayStr = getCalendarDateStr();

  // Create log entry
  const log = await ActivityLog.create({
    userId,
    activityType,
    title,
    date: todayStr,
    timestamp: new Date(),
    metadata,
  });

  // Recompute streaks
  const allDates = await getAllActiveDatesForUser(userId);
  const { currentStreak, highestStreak, totalActiveDays } = computeStreaksFromDates(allDates);

  // Update User record preserving historical peak
  const user = await User.findById(userId);
  if (user) {
    const historicalPeak = Math.max(user.streak?.highest || 0, highestStreak);
    user.streak = {
      current: currentStreak,
      highest: historicalPeak,
      totalActiveDays,
      lastActivityDate: todayStr,
    };
    await user.save();
  }

  return {
    log,
    currentStreak,
    highestStreak: Math.max(user?.streak?.highest || 0, highestStreak),
    totalActiveDays,
  };
};

/**
 * Get comprehensive streak stats and activity heatmap for Progress page
 */
export const getStreakAndActivityStats = async (userId) => {
  const [user, allDates, recentLogs] = await Promise.all([
    User.findById(userId).select('streak').lean(),
    getAllActiveDatesForUser(userId),
    ActivityLog.find({ userId }).sort({ timestamp: -1 }).limit(10).lean(),
  ]);

  const { currentStreak, highestStreak, totalActiveDays } = computeStreaksFromDates(allDates);
  const effectiveHighest = Math.max(user?.streak?.highest || 0, highestStreak);

  // Generate 35-day activity calendar heatmap (last 5 weeks)
  const heatmap = [];
  const now = new Date();
  const dateSet = new Set(allDates);

  for (let i = 34; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const dateStr = getCalendarDateStr(d);
    heatmap.push({
      date: dateStr,
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      isActive: dateSet.has(dateStr),
    });
  }

  return {
    currentStreak,
    highestStreak: effectiveHighest,
    totalActiveDays,
    lastActivityDate: user?.streak?.lastActivityDate || (allDates.length > 0 ? allDates[allDates.length - 1] : null),
    activityHeatmap: heatmap,
    recentActivities: recentLogs,
  };
};

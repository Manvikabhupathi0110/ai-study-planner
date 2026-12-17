import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import StudySession from '../models/StudySession.js';
import QuizAttempt from '../models/QuizAttempt.js';
import TimetableSession from '../models/TimetableSession.js';
import StudyGoal from '../models/StudyGoal.js';
import Recommendation from '../models/Recommendation.js';
import { getStreakAndActivityStats } from '../services/activityService.js';

// @desc    Get comprehensive progress analytics and dashboard metrics
// @route   GET /api/progress
// @access  Private
export const getProgressAnalytics = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Fetch all records for user concurrently
    const [
      subjects,
      chapters,
      topics,
      tasks,
      studySessions,
      quizAttempts,
      timetableSessions,
      goals,
    ] = await Promise.all([
      Subject.find({ userId }),
      Chapter.find({ userId }),
      Topic.find({ userId }),
      Task.find({ userId }),
      StudySession.find({ userId, status: 'Completed' }),
      QuizAttempt.find({ userId }).sort({ attemptedAt: -1 }),
      TimetableSession.find({ userId }),
      StudyGoal.find({ userId, status: 'Active' }),
    ]);

    // 1. Overall Syllabus Completion
    const totalTopics = topics.length;
    const completedTopics = topics.filter((t) => t.status === 'Completed').length;
    const inProgressTopics = topics.filter((t) => t.status === 'In Progress').length;
    const overallSyllabusPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    // 2. Subject-wise Completion
    const subjectProgress = subjects.map((subj) => {
      const subTopics = topics.filter((t) => t.subjectId?.toString() === subj._id.toString());
      const subCompleted = subTopics.filter((t) => t.status === 'Completed').length;
      const subPercentage = subTopics.length > 0 ? Math.round((subCompleted / subTopics.length) * 100) : 0;

      const subMinutes = studySessions
        .filter((s) => s.subjectId?.toString() === subj._id.toString())
        .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

      return {
        id: subj._id,
        name: subj.name,
        code: subj.code,
        color: subj.color,
        priority: subj.priority,
        totalTopics: subTopics.length,
        completedTopics: subCompleted,
        percentage: subPercentage,
        studyHours: Number((subMinutes / 60).toFixed(1)),
        targetHours: subj.targetStudyHours || 30,
      };
    });

    // 3. Study Hours Analytics (Last 7 Days)
    const now = new Date();
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });

      const dayMinutes = studySessions
        .filter((s) => s.startTime && new Date(s.startTime).toISOString().split('T')[0] === dateStr)
        .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

      last7Days.push({
        date: dateStr,
        day: dayName,
        hours: Number((dayMinutes / 60).toFixed(1)),
        minutes: dayMinutes,
      });
    }

    const totalStudyMinutes = studySessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
    const totalStudyHours = Number((totalStudyMinutes / 60).toFixed(1));

    // 4. Study Streak & Activity Heatmap Calculation
    const streakStats = await getStreakAndActivityStats(userId);

    // 5. Weak Topics Detection
    // SRS Rule: "Do not classify a topic as weak solely because it has not been studied."
    // Criteria: studied / attempted topics with quiz accuracy < 60% or reported as Hard with low score
    const topicPerformanceMap = {};
    quizAttempts.forEach((attempt) => {
      attempt.topicPerformance?.forEach((tp) => {
        if (!topicPerformanceMap[tp.topicName]) {
          topicPerformanceMap[tp.topicName] = { total: 0, correct: 0 };
        }
        topicPerformanceMap[tp.topicName].total += tp.total || 0;
        topicPerformanceMap[tp.topicName].correct += tp.correct || 0;
      });
    });

    const weakTopics = [];
    Object.entries(topicPerformanceMap).forEach(([name, stats]) => {
      if (stats.total >= 2) {
        const accuracy = Math.round((stats.correct / stats.total) * 100);
        if (accuracy < 60) {
          const matchingTopic = topics.find((t) => t.name.toLowerCase() === name.toLowerCase());
          const subject = matchingTopic ? subjects.find((s) => s._id.toString() === matchingTopic.subjectId?.toString()) : null;

          weakTopics.push({
            topicName: name,
            accuracy,
            attempts: stats.total,
            subjectName: subject?.name || 'General',
            topicId: matchingTopic?._id || null,
          });
        }
      }
    });

    // 6. Tasks Summary
    const pendingTasks = tasks.filter((t) => t.status !== 'Completed');
    const completedTasks = tasks.filter((t) => t.status === 'Completed');
    const overdueTasks = pendingTasks.filter((t) => new Date(t.dueDate) < now);

    // 7. Today's Plan
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const todaySessions = timetableSessions.filter((s) => {
      const sDate = new Date(s.startTime);
      return sDate >= todayStart && sDate <= todayEnd;
    });

    // 8. Quiz Analytics
    const totalQuizzesAttempted = quizAttempts.length;
    const averageQuizScore = totalQuizzesAttempted > 0
      ? Math.round(quizAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / totalQuizzesAttempted)
      : 0;

    // 9. Chapter Understanding Analytics
    const assessedChapters = chapters.filter((c) => typeof c.understandingScore === 'number');
    const weakChapters = assessedChapters
      .filter((c) => c.understandingTier === 'Needs Improvement' || c.understandingTier === 'Basic Understanding' || c.understandingScore < 60)
      .map((c) => {
        const subj = subjects.find((s) => s._id.toString() === c.subjectId?.toString());
        return {
          _id: c._id,
          name: c.name,
          subjectId: c.subjectId,
          subjectName: subj?.name || 'General',
          understandingScore: c.understandingScore,
          understandingTier: c.understandingTier || 'Needs Improvement',
          completionPercentage: c.completionPercentage || 0,
        };
      });

    const averageChapterUnderstanding = assessedChapters.length > 0
      ? Math.round(assessedChapters.reduce((sum, c) => sum + c.understandingScore, 0) / assessedChapters.length)
      : null;

    res.status(200).json({
      success: true,
      data: {
        overall: {
          totalTopics,
          completedTopics,
          inProgressTopics,
          unstartedTopics: totalTopics - (completedTopics + inProgressTopics),
          overallSyllabusPercentage,
          totalStudyHours,
          studyStreakDays: streakStats.currentStreak,
          highestStreak: streakStats.highestStreak,
          totalActiveDays: streakStats.totalActiveDays,
          totalQuizzesAttempted,
          averageQuizScore,
          averageChapterUnderstanding,
        },
        streakStats,
        subjectProgress,
        studyHoursTrend: last7Days,
        weakTopics,
        chapterUnderstanding: {
          totalChapters: chapters.length,
          assessedChapters: assessedChapters.length,
          averageScore: averageChapterUnderstanding,
          weakChapters,
        },
        tasksSummary: {
          total: tasks.length,
          pending: pendingTasks.length,
          completed: completedTasks.length,
          overdue: overdueTasks.length,
        },
        todaySessions,
        activeGoalsCount: goals.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

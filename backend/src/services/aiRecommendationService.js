import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import QuizAttempt from '../models/QuizAttempt.js';
import StudySession from '../models/StudySession.js';
import StudyGoal from '../models/StudyGoal.js';
import Recommendation from '../models/Recommendation.js';
import User from '../models/User.js';
import { ENGINEERING_CATEGORIES } from '../constants/engineeringCategories.js';

export const findCategoryForInterest = (interestName) => {
  for (const cat of ENGINEERING_CATEGORIES) {
    if (cat.interests.some((i) => i.toLowerCase() === interestName.toLowerCase())) {
      return cat.name;
    }
  }
  return 'Emerging & Interdisciplinary';
};

export const generatePersonalizedRecommendations = async (userId) => {
  const [user, subjects, topics, tasks, quizAttempts, studySessions, activeGoals] = await Promise.all([
    User.findById(userId).select('interests name'),
    Subject.find({ userId }),
    Topic.find({ userId }),
    Task.find({ userId, status: { $ne: 'Completed' } }).populate('subjectId', 'name'),
    QuizAttempt.find({ userId }).sort({ attemptedAt: -1 }).limit(10),
    StudySession.find({ userId, status: 'Completed' }).sort({ startTime: -1 }),
    StudyGoal.find({ userId, status: 'Active' }),
  ]);

  const newRecommendations = [];

  // 1. Weak Topics from actual Quiz Attempts (< 60% accuracy)
  const topicAccuracyMap = {};
  quizAttempts.forEach((attempt) => {
    attempt.topicPerformance?.forEach((tp) => {
      if (!topicAccuracyMap[tp.topicName]) {
        topicAccuracyMap[tp.topicName] = { total: 0, correct: 0 };
      }
      topicAccuracyMap[tp.topicName].total += tp.total || 0;
      topicAccuracyMap[tp.topicName].correct += tp.correct || 0;
    });
  });

  Object.entries(topicAccuracyMap).forEach(([topicName, stats]) => {
    if (stats.total >= 2) {
      const accuracy = (stats.correct / stats.total) * 100;
      if (accuracy < 60) {
        const matchingTopic = topics.find((t) => t.name.toLowerCase() === topicName.toLowerCase());
        newRecommendations.push({
          userId,
          title: `Reinforce Weak Topic: ${topicName}`,
          description: `You scored ${Math.round(accuracy)}% on recent quiz questions for "${topicName}". Reviewing core concepts now will solidify your understanding.`,
          reason: `Based on your recent quiz performance (${stats.correct}/${stats.total} correct), this topic needs targeted reinforcement.`,
          actionType: 'PracticeQuiz',
          relatedSubjectId: matchingTopic?.subjectId || null,
          relatedTopicId: matchingTopic?._id || null,
          status: 'Active',
        });
      }
    }
  });

  // 2. Urgent upcoming tasks (< 48 hours to deadline)
  const now = new Date();
  const urgentTasks = tasks.filter((t) => {
    const due = new Date(t.dueDate);
    const diffHours = (due - now) / (1000 * 60 * 60);
    return diffHours >= 0 && diffHours <= 48;
  });

  urgentTasks.forEach((ut) => {
    newRecommendations.push({
      userId,
      title: `Upcoming Deadline: ${ut.title}`,
      description: `Task "${ut.title}" is due in less than 48 hours. Block out time today to complete it.`,
      reason: `Due date is ${new Date(ut.dueDate).toLocaleDateString()} and status is currently ${ut.status}.`,
      actionType: 'CompleteTask',
      relatedSubjectId: ut.subjectId?._id || null,
      relatedTaskId: ut._id,
      status: 'Active',
    });
  });

  // 3. Spaced Repetition for Completed Topics unreviewed for > 7 days
  const completedTopics = topics.filter((t) => t.status === 'Completed' && t.completedAt);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const staleCompletedTopic = completedTopics.find((t) => new Date(t.completedAt) < sevenDaysAgo);
  if (staleCompletedTopic) {
    newRecommendations.push({
      userId,
      title: `Spaced Revision: ${staleCompletedTopic.name}`,
      description: `You completed "${staleCompletedTopic.name}" over a week ago. A quick 15-minute review or flashcard session will prevent memory decay.`,
      reason: `Completed on ${new Date(staleCompletedTopic.completedAt).toLocaleDateString()} without recorded revision in the last 7 days.`,
      actionType: 'ReviseTopic',
      relatedSubjectId: staleCompletedTopic.subjectId,
      relatedTopicId: staleCompletedTopic._id,
      status: 'Active',
    });
  }

  // 4. Study Hours Goal Deficit
  const weeklyHoursGoal = activeGoals.find((g) => g.goalType === 'WeeklyHours');
  if (weeklyHoursGoal && weeklyHoursGoal.currentValue < weeklyHoursGoal.targetValue * 0.4) {
    newRecommendations.push({
      userId,
      title: 'Accelerate Weekly Study Goal',
      description: `You have logged ${weeklyHoursGoal.currentValue} hours towards your ${weeklyHoursGoal.targetValue} hour weekly target.`,
      reason: `Weekly goal progress is currently behind target pace with ${weeklyHoursGoal.targetValue - weeklyHoursGoal.currentValue} hours remaining.`,
      actionType: 'ScheduleSession',
      status: 'Active',
    });
  }

  // 5. Interest-Based Recommendations from Student's Profile
  const studentInterests = user?.interests && user.interests.length > 0
    ? user.interests
    : ['Data Structures & Algorithms', 'Machine Learning & Deep Learning'];

  const isDefaultInterests = !(user?.interests && user.interests.length > 0);

  for (const interest of studentInterests.slice(0, 5)) {
    const category = findCategoryForInterest(interest);
    const title = `Mastery Track: ${interest}`;

    newRecommendations.push({
      userId,
      title,
      description: `Comprehensive learning roadmap covering theoretical foundations, design paradigms, and hands-on laboratory exercises for ${interest}.`,
      reason: isDefaultInterests
        ? `Explore top recommended engineering tracks. Configure your profile interests to personalize.`
        : `Curated for your profile interest in ${interest}.`,
      actionType: 'ScheduleSession',
      interestCategory: category,
      difficulty: 'Intermediate',
      estimatedDuration: '4-6 Weeks',
      skillsGained: [
        `${interest} Foundations`,
        'System Modeling & Design',
        'Practical Application & Analysis',
        'Exam & Interview Readiness',
      ],
      learningPathOverview: [
        {
          stepNumber: 1,
          title: `Foundations of ${interest}`,
          description: 'Core terminology, fundamental theories, and standard governing principles.',
          estimatedHours: 8,
        },
        {
          stepNumber: 2,
          title: 'Mathematical Models & Derivations',
          description: 'Quantitative formulations, architectural flow, and performance trade-offs.',
          estimatedHours: 12,
        },
        {
          stepNumber: 3,
          title: 'Practical Simulation & Lab Implementation',
          description: 'Hands-on project work, design verification, and algorithmic exercises.',
          estimatedHours: 14,
        },
        {
          stepNumber: 4,
          title: 'Synthesis & Real-World Application',
          description: 'Capstone design problem, past exam question reviews, and advanced case studies.',
          estimatedHours: 8,
        },
      ],
      isInterestBased: true,
      status: 'Active',
    });
  }

  // Save unique recommendations to DB without creating duplicates
  for (const rec of newRecommendations) {
    const existing = await Recommendation.findOne({
      userId,
      title: rec.title,
    });

    if (!existing) {
      await Recommendation.create(rec);
    }
  }

  return await Recommendation.find({
    userId,
    status: { $in: ['Active', 'Saved', 'Interested'] },
  })
    .sort({ isInterestBased: -1, createdAt: -1 })
    .limit(12);
};

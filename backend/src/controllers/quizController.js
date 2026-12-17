import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import StudyGoal from '../models/StudyGoal.js';
import StudyMaterial from '../models/StudyMaterial.js';
import { generateQuizQuestions, calculatePerformanceTier } from '../services/aiQuizService.js';
import { recordActivity } from '../services/activityService.js';

// @desc    Get all quizzes for student
// @route   GET /api/quizzes?subjectId=...&chapterId=...
// @access  Private
export const getQuizzes = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId, chapterId, isChapterQuiz } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;
    if (chapterId) query.chapterId = chapterId;
    if (typeof isChapterQuiz !== 'undefined') query.isChapterQuiz = isChapterQuiz === 'true';

    const quizzes = await Quiz.find(query)
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name completionPercentage understandingScore understandingTier')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single quiz definition
// @route   GET /api/quizzes/:id
// @access  Private
export const getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name completionPercentage understandingScore understandingTier');

    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    res.status(200).json({
      success: true,
      data: quiz,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate a new AI quiz (general or chapter-specific)
// @route   POST /api/quizzes/generate
// @access  Private
export const generateQuiz = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      subjectId,
      chapterId,
      topicIds,
      difficulty,
      questionCount,
      questionType,
      materialId,
      isChapterQuiz = false,
    } = req.body;

    let subjectName = '';
    let chapterName = '';
    let topicNames = [];
    let sourceText = null;

    if (subjectId) {
      const subject = await Subject.findOne({ _id: subjectId, userId });
      if (subject) subjectName = subject.name;
    }

    if (chapterId) {
      const chapter = await Chapter.findOne({ _id: chapterId, userId });
      if (chapter) chapterName = chapter.name;
    }

    if (topicIds && topicIds.length > 0) {
      const topics = await Topic.find({ _id: { $in: topicIds }, userId });
      topicNames = topics.map((t) => t.name);
    } else if (chapterId) {
      // If chapter specified but no topicIds passed, fetch all topics of that chapter
      const chapterTopics = await Topic.find({ chapterId, userId });
      topicNames = chapterTopics.map((t) => t.name);
    }

    if (materialId) {
      const material = await StudyMaterial.findOne({ _id: materialId, userId });
      if (material) {
        sourceText = material.extractedText;
      }
    }

    const { title, questions } = await generateQuizQuestions({
      subjectName,
      chapterName,
      topicsList: topicNames,
      difficulty: difficulty || 'Medium',
      questionCount: questionCount || 5,
      questionType: questionType || 'Multiple Choice',
      sourceText,
      userId,
    });

    const quiz = await Quiz.create({
      userId,
      subjectId: subjectId || null,
      chapterId: chapterId || null,
      isChapterQuiz: Boolean(isChapterQuiz || chapterId),
      topicIds: topicIds || [],
      sourceMaterialId: materialId || null,
      title,
      difficulty: difficulty || 'Medium',
      questionCount: questions.length,
      questions,
    });

    const populated = await Quiz.findById(quiz._id)
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name completionPercentage understandingScore understandingTier');

    res.status(201).json({
      success: true,
      message: 'AI Quiz generated successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate a dedicated Chapter Quiz
// @route   POST /api/quizzes/generate-chapter-quiz
// @access  Private
export const generateChapterQuiz = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { chapterId, questionCount = 5, difficulty = 'Medium', questionType = 'Multiple Choice' } = req.body;

    if (!chapterId) {
      return res.status(400).json({ success: false, message: 'Chapter ID is required.' });
    }

    const chapter = await Chapter.findOne({ _id: chapterId, userId }).populate('subjectId', 'name');
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    const topics = await Topic.find({ chapterId: chapter._id, userId });
    const topicNames = topics.map((t) => t.name);

    const { title, questions } = await generateQuizQuestions({
      subjectName: chapter.subjectId?.name || '',
      chapterName: chapter.name,
      topicsList: topicNames,
      difficulty: difficulty || 'Medium',
      questionCount: questionCount || 5,
      questionType: questionType || 'Multiple Choice',
      userId,
    });

    const quiz = await Quiz.create({
      userId,
      subjectId: chapter.subjectId?._id || null,
      chapterId: chapter._id,
      isChapterQuiz: true,
      topicIds: topics.map((t) => t._id),
      title: title || `${chapter.name}: Chapter Understanding Quiz`,
      difficulty: difficulty || 'Medium',
      questionCount: questions.length,
      questions,
    });

    const populated = await Quiz.findById(quiz._id)
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name completionPercentage understandingScore understandingTier');

    res.status(201).json({
      success: true,
      message: `Chapter Quiz generated with ${questions.length} questions covering ${topics.length} topics.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit quiz attempt and calculate immediate results & understanding tier
// @route   POST /api/quizzes/:id/attempt
// @access  Private
export const submitQuizAttempt = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const quizId = req.params.id;
    const { answers, timeSpentSeconds = 0 } = req.body;

    const quiz = await Quiz.findOne({ _id: quizId, userId });
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    let score = 0;
    const evaluatedAnswers = [];
    const topicPerformanceMap = {};

    quiz.questions.forEach((q, idx) => {
      const item = answers?.find((a) => a.questionIndex === idx) || {};
      const submittedAnswer = (item.userAnswer ?? item.selectedOption ?? item.answer ?? '').toString();
      const isCorrect = submittedAnswer.trim().toLowerCase() === (q.correctAnswer || '').trim().toLowerCase();

      if (isCorrect) score += 1;

      const tName = q.topicName || 'General';
      if (!topicPerformanceMap[tName]) {
        topicPerformanceMap[tName] = { total: 0, correct: 0 };
      }
      topicPerformanceMap[tName].total += 1;
      if (isCorrect) topicPerformanceMap[tName].correct += 1;

      evaluatedAnswers.push({
        questionIndex: idx,
        userAnswer: submittedAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
        topicName: tName,
      });
    });

    const totalMarks = quiz.questions.length;
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const tierData = calculatePerformanceTier(percentage);

    const topicPerformance = Object.entries(topicPerformanceMap).map(([topicName, stats]) => ({
      topicName,
      total: stats.total,
      correct: stats.correct,
      accuracy: Math.round((stats.correct / stats.total) * 100),
    }));

    const attempt = await QuizAttempt.create({
      userId,
      quizId,
      subjectId: quiz.subjectId,
      chapterId: quiz.chapterId || null,
      answers: evaluatedAnswers,
      score,
      totalMarks,
      percentage,
      understandingScore: percentage,
      understandingTier: tierData.tier,
      topicPerformance,
      timeSpentSeconds,
    });

    // If quiz is attached to a chapter, update Chapter understanding metrics
    if (quiz.chapterId) {
      await Chapter.findOneAndUpdate(
        { _id: quiz.chapterId, userId },
        {
          understandingScore: percentage,
          understandingTier: tierData.tier,
          lastQuizAttemptId: attempt._id,
        }
      );
    }

    // Auto-update active Quiz Goals
    await StudyGoal.updateMany(
      { userId, status: 'Active', goalType: 'QuizScore' },
      { $inc: { currentValue: 1 } }
    );

    // Record qualifying learning activity for streak
    try {
      await recordActivity({
        userId,
        activityType: 'QuizAttempt',
        title: `Quiz: ${quiz.title}`,
        metadata: {
          quizId: quiz._id,
          score: attempt.score,
          totalMarks: attempt.totalMarks,
          percentage: attempt.percentage,
          understandingTier: tierData.tier,
        },
      });
    } catch (actErr) {
      console.warn('[QuizAttempt] Failed to record activity:', actErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Quiz evaluated successfully.',
      data: {
        ...attempt.toObject(),
        performanceDetails: tierData,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student's quiz attempts history
// @route   GET /api/quizzes/attempts
// @access  Private
export const getQuizAttempts = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { quizId, chapterId, limit = 30 } = req.query;

    const query = { userId };
    if (quizId) query.quizId = quizId;
    if (chapterId) query.chapterId = chapterId;

    const attempts = await QuizAttempt.find(query)
      .populate('quizId', 'title difficulty questionCount isChapterQuiz')
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name')
      .sort({ attemptedAt: -1 })
      .limit(parseInt(limit, 10));

    res.status(200).json({
      success: true,
      count: attempts.length,
      data: attempts,
    });
  } catch (error) {
    next(error);
  }
};

import Recommendation from '../models/Recommendation.js';
import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import { generatePersonalizedRecommendations } from '../services/aiRecommendationService.js';

// @desc    Get active personalized recommendations based on real student data
// @route   GET /api/recommendations?category=...&status=...&isInterestBased=...
// @access  Private
export const getRecommendations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { category, status, isInterestBased } = req.query;

    // Run recommendation synthesizer
    await generatePersonalizedRecommendations(userId);

    const query = { userId };
    if (category) query.interestCategory = category;
    if (status) {
      query.status = status;
    } else {
      query.status = { $in: ['Active', 'Saved', 'Interested'] };
    }
    if (typeof isInterestBased !== 'undefined') {
      query.isInterestBased = isInterestBased === 'true';
    }

    const recommendations = await Recommendation.find(query)
      .sort({ isInterestBased: -1, createdAt: -1 })
      .limit(16);

    res.status(200).json({
      success: true,
      count: recommendations.length,
      data: recommendations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update recommendation status (Saved, Interested, Completed, Dismissed, Active)
// @route   PATCH /api/recommendations/:id/status
// @access  Private
export const updateRecommendationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Active', 'Saved', 'Interested', 'Completed', 'Dismissed', 'Actioned'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const recommendation = await Recommendation.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { status },
      { new: true }
    );

    if (!recommendation) {
      return res.status(404).json({ success: false, message: 'Recommendation not found.' });
    }

    res.status(200).json({
      success: true,
      message: `Recommendation marked as ${status}.`,
      data: recommendation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Dismiss a recommendation
// @route   PATCH /api/recommendations/:id/dismiss
// @access  Private
export const dismissRecommendation = async (req, res, next) => {
  try {
    const recommendation = await Recommendation.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { status: 'Dismissed' },
      { new: true }
    );

    if (!recommendation) {
      return res.status(404).json({ success: false, message: 'Recommendation not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Recommendation dismissed.',
      data: recommendation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark recommendation as actioned
// @route   PATCH /api/recommendations/:id/action
// @access  Private
export const actionRecommendation = async (req, res, next) => {
  try {
    const recommendation = await Recommendation.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { status: 'Actioned' },
      { new: true }
    );

    if (!recommendation) {
      return res.status(404).json({ success: false, message: 'Recommendation not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Recommendation marked as actioned.',
      data: recommendation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh personalized recommendations
// @route   POST /api/recommendations/refresh
// @access  Private
export const refreshRecommendations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const recommendations = await generatePersonalizedRecommendations(userId);

    res.status(200).json({
      success: true,
      message: 'Recommendations refreshed successfully.',
      count: recommendations.length,
      data: recommendations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Convert an interest recommendation into an enrolled Subject with syllabus structure
// @route   POST /api/recommendations/:id/create-subject
// @access  Private
export const createSubjectFromRecommendation = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const recommendation = await Recommendation.findOne({ _id: req.params.id, userId });

    if (!recommendation) {
      return res.status(404).json({ success: false, message: 'Recommendation not found.' });
    }

    const cleanTitle = recommendation.title.replace(/^Mastery Track:\s*/i, '').trim();

    // Generate course code (e.g. CS-ML101)
    const initials = cleanTitle
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 4);
    const code = `${initials}101`;

    // Subject palette
    const colors = ['#2563EB', '#0D9488', '#7C3AED', '#EA580C', '#059669', '#D97706'];
    const chosenColor = colors[Math.floor(Math.random() * colors.length)];

    const subject = await Subject.create({
      userId,
      name: cleanTitle,
      code,
      color: chosenColor,
      priority: 'High',
      targetStudyHours: 40,
      description: recommendation.description,
    });

    // Populate chapters and topics from learning path
    if (Array.isArray(recommendation.learningPathOverview) && recommendation.learningPathOverview.length > 0) {
      for (const step of recommendation.learningPathOverview) {
        const chapter = await Chapter.create({
          userId,
          subjectId: subject._id,
          name: step.title || `Module ${step.stepNumber}`,
          description: step.description || '',
          order: step.stepNumber || 1,
        });

        const topicDifficulty =
          recommendation.difficulty === 'Beginner'
            ? 'Easy'
            : recommendation.difficulty === 'Advanced'
            ? 'Hard'
            : 'Medium';

        await Topic.create({
          userId,
          subjectId: subject._id,
          chapterId: chapter._id,
          name: `${step.title}: Core Concepts`,
          description: step.description || '',
          difficulty: topicDifficulty,
          estimatedDurationMinutes: (step.estimatedHours || 2) * 60,
          status: 'Not Started',
          order: 1,
        });
      }
    } else {
      // Default initial module
      const defaultChapter = await Chapter.create({
        userId,
        subjectId: subject._id,
        name: `${cleanTitle} Core Fundamentals`,
        description: `Introductory concepts and principles for ${cleanTitle}`,
        order: 1,
      });

      await Topic.create({
        userId,
        subjectId: subject._id,
        chapterId: defaultChapter._id,
        name: `Introduction to ${cleanTitle}`,
        difficulty: 'Medium',
        estimatedDurationMinutes: 60,
        status: 'Not Started',
        order: 1,
      });
    }

    // Update recommendation status to Actioned
    recommendation.status = 'Actioned';
    recommendation.relatedSubjectId = subject._id;
    await recommendation.save();

    res.status(201).json({
      success: true,
      message: `Enrolled "${cleanTitle}" as a new study subject with generated curriculum.`,
      data: {
        subject,
        recommendation,
      },
    });
  } catch (error) {
    next(error);
  }
};

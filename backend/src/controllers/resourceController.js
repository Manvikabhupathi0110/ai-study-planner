import LearningResource from '../models/LearningResource.js';
import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import { generateTopicResources } from '../services/aiResourceService.js';

// @desc    Get resources with optional filters
// @route   GET /api/resources?topicId=...&chapterId=...&subjectId=...
// @access  Private
export const getResources = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { topicId, chapterId, subjectId, isBookmarked, isCompleted, type } = req.query;

    const query = { userId };
    if (topicId) query.topicId = topicId;
    if (chapterId) query.chapterId = chapterId;
    if (subjectId) query.subjectId = subjectId;
    if (typeof isBookmarked !== 'undefined') query.isBookmarked = isBookmarked === 'true';
    if (typeof isCompleted !== 'undefined') query.isCompleted = isCompleted === 'true';
    if (type) query.type = type;

    const resources = await LearningResource.find(query)
      .populate('topicId', 'name difficulty')
      .populate('chapterId', 'name')
      .populate('subjectId', 'name color')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: resources.length,
      data: resources,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI educational resources for a topic
// @route   POST /api/resources/generate
// @access  Private
export const generateResourcesForTopic = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { topicId } = req.body;

    if (!topicId) {
      return res.status(400).json({ success: false, message: 'Topic ID is required.' });
    }

    const topic = await Topic.findOne({ _id: topicId, userId })
      .populate('subjectId', 'name')
      .populate('chapterId', 'name');

    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    const generated = await generateTopicResources({
      topicName: topic.name,
      subjectName: topic.subjectId?.name || '',
      chapterName: topic.chapterId?.name || '',
      userId,
    });

    // Save generated resources into MongoDB
    const docsToInsert = generated.map((r) => ({
      userId,
      subjectId: topic.subjectId._id,
      chapterId: topic.chapterId._id,
      topicId: topic._id,
      title: r.title,
      platform: r.platform,
      type: r.type,
      url: r.url,
      description: r.description,
      estimatedDurationMinutes: r.estimatedDurationMinutes,
      difficulty: r.difficulty,
    }));

    const inserted = await LearningResource.insertMany(docsToInsert);

    res.status(201).json({
      success: true,
      message: `Generated and saved ${inserted.length} verified learning resources.`,
      data: inserted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle bookmark status
// @route   PATCH /api/resources/:id/bookmark
// @access  Private
export const toggleBookmark = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const resource = await LearningResource.findOne({ _id: req.params.id, userId });

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    resource.isBookmarked = !resource.isBookmarked;
    await resource.save();

    res.status(200).json({
      success: true,
      message: resource.isBookmarked ? 'Resource bookmarked.' : 'Bookmark removed.',
      data: resource,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle completed status
// @route   PATCH /api/resources/:id/complete
// @access  Private
export const toggleCompleted = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const resource = await LearningResource.findOne({ _id: req.params.id, userId });

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    resource.isCompleted = !resource.isCompleted;
    await resource.save();

    res.status(200).json({
      success: true,
      message: resource.isCompleted ? 'Marked as completed.' : 'Marked as not completed.',
      data: resource,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create manual resource
// @route   POST /api/resources
// @access  Private
export const createResource = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { topicId, title, platform, type, url, description, estimatedDurationMinutes, difficulty } = req.body;

    if (!topicId || !title || !url) {
      return res.status(400).json({ success: false, message: 'Topic ID, title, and URL are required.' });
    }

    const topic = await Topic.findOne({ _id: topicId, userId });
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    const resource = await LearningResource.create({
      userId,
      subjectId: topic.subjectId,
      chapterId: topic.chapterId,
      topicId: topic._id,
      title,
      platform: platform || 'Documentation',
      type: type || 'Article',
      url,
      description: description || '',
      estimatedDurationMinutes: estimatedDurationMinutes || 15,
      difficulty: difficulty || 'Intermediate',
    });

    res.status(201).json({
      success: true,
      data: resource,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete resource
// @route   DELETE /api/resources/:id
// @access  Private
export const deleteResource = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const resource = await LearningResource.findOneAndDelete({ _id: req.params.id, userId });

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Learning resource deleted.',
    });
  } catch (error) {
    next(error);
  }
};

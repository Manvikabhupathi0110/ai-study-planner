import Topic from '../models/Topic.js';
import Chapter from '../models/Chapter.js';
import { recordActivity } from '../services/activityService.js';

// Helper to recalculate chapter completion percentage and status
export const syncChapterCompletion = async (userId, chapterId) => {
  if (!chapterId) return;
  try {
    const chapterTopics = await Topic.find({ userId, chapterId });
    const totalTopics = chapterTopics.length;
    const completedTopics = chapterTopics.filter((t) => t.status === 'Completed').length;
    const completionPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    let status = 'Not Started';
    if (completionPercentage === 100) status = 'Completed';
    else if (completionPercentage > 0) status = 'In Progress';

    const prevChapter = await Chapter.findOne({ _id: chapterId, userId });
    await Chapter.findOneAndUpdate(
      { _id: chapterId, userId },
      { completionPercentage, status }
    );

    if (status === 'Completed' && prevChapter && prevChapter.status !== 'Completed') {
      try {
        await recordActivity({
          userId,
          activityType: 'ChapterCompletion',
          title: `Completed Chapter: ${prevChapter.name}`,
          metadata: { chapterId, totalTopics },
        });
      } catch (actErr) {
        console.warn('[SyncChapter] Failed to record chapter activity:', actErr.message);
      }
    }
  } catch (err) {
    console.warn('[SyncChapter] Failed to update chapter completion:', err.message);
  }
};

// @desc    Get topics with filters
// @route   GET /api/topics?subjectId=...&chapterId=...
// @access  Private
export const getTopics = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId, chapterId, status, difficulty } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;
    if (chapterId) query.chapterId = chapterId;
    if (status) query.status = status;
    if (difficulty) query.difficulty = difficulty;

    const topics = await Topic.find(query)
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name order completionPercentage understandingScore understandingTier')
      .sort({ order: 1, createdAt: 1 });

    res.status(200).json({
      success: true,
      count: topics.length,
      data: topics,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new topic
// @route   POST /api/topics
// @access  Private
export const createTopic = async (req, res, next) => {
  try {
    const {
      subjectId,
      chapterId,
      name,
      description,
      difficulty,
      estimatedDurationMinutes,
      status,
      subtopics = [],
      order,
    } = req.body;

    if (!subjectId || !chapterId || !name) {
      return res.status(400).json({
        success: false,
        message: 'Subject ID, chapter ID, and topic name are required.',
      });
    }

    const defaultOrder =
      typeof order !== 'undefined'
        ? order
        : ((await Topic.countDocuments({ userId: req.user._id, chapterId })) + 1);

    const topic = await Topic.create({
      userId: req.user._id,
      subjectId,
      chapterId,
      name,
      description: description || '',
      difficulty: difficulty || 'Medium',
      estimatedDurationMinutes: estimatedDurationMinutes || 45,
      status: status || 'Not Started',
      completedAt: status === 'Completed' ? new Date() : null,
      subtopics: Array.isArray(subtopics) ? subtopics : [],
      order: defaultOrder,
    });

    // Synchronize parent chapter completion
    await syncChapterCompletion(req.user._id, chapterId);

    if (topic.status === 'Completed') {
      try {
        await recordActivity({
          userId: req.user._id,
          activityType: 'TopicCompletion',
          title: `Completed Topic: ${topic.name}`,
          metadata: { topicId: topic._id, chapterId: topic.chapterId, subjectId: topic.subjectId },
        });
      } catch (actErr) {
        console.warn('[TopicCreate] Failed to record activity:', actErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Topic created successfully.',
      data: topic,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a topic
// @route   PUT /api/topics/:id
// @access  Private
export const updateTopic = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const updateData = { ...req.body };

    const existingTopic = await Topic.findOne({ _id: req.params.id, userId });
    if (!existingTopic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    // Set completedAt when status changes to Completed
    if (updateData.status === 'Completed') {
      updateData.completedAt = new Date();
    } else if (updateData.status && updateData.status !== 'Completed') {
      updateData.completedAt = null;
    }

    const topic = await Topic.findOneAndUpdate(
      { _id: req.params.id, userId },
      updateData,
      { new: true, runValidators: true }
    );

    // Synchronize parent chapter completion
    await syncChapterCompletion(userId, topic.chapterId);

    // If topic status changed to Completed, record activity
    if (updateData.status === 'Completed' && existingTopic.status !== 'Completed') {
      try {
        await recordActivity({
          userId,
          activityType: 'TopicCompletion',
          title: `Completed Topic: ${topic.name}`,
          metadata: { topicId: topic._id, chapterId: topic.chapterId, subjectId: topic.subjectId },
        });
      } catch (actErr) {
        console.warn('[TopicUpdate] Failed to record activity:', actErr.message);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Topic updated successfully.',
      data: topic,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder topics
// @route   PUT /api/topics/reorder
// @access  Private
export const reorderTopics = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const items = req.body.orderedTopics || req.body.topicIds || [];

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'orderedTopics or topicIds array is required.' });
    }

    const updates = items.map((item, idx) => {
      const topicId = typeof item === 'object' && item !== null ? (item.id || item._id) : item;
      const order = typeof item === 'object' && item !== null && typeof item.order === 'number' ? item.order : idx + 1;
      return Topic.updateOne(
        { _id: topicId, userId },
        { order }
      );
    });

    await Promise.all(updates);

    res.status(200).json({
      success: true,
      count: items.length,
      message: 'Topics reordered successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a topic
// @route   DELETE /api/topics/:id
// @access  Private
export const deleteTopic = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const topic = await Topic.findOneAndDelete({ _id: req.params.id, userId });

    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    // Synchronize parent chapter completion
    await syncChapterCompletion(userId, topic.chapterId);

    res.status(200).json({
      success: true,
      message: 'Topic deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import Subject from '../models/Subject.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { generateChapterTopics } from '../services/aiTopicService.js';

// @desc    Get chapters by subject
// @route   GET /api/chapters?subjectId=...
// @access  Private
export const getChapters = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;

    const chapters = await Chapter.find(query).sort({ order: 1, createdAt: 1 });

    // Calculate topics count and sync completion percentage per chapter
    const chaptersWithTopics = await Promise.all(
      chapters.map(async (ch) => {
        const topics = await Topic.find({ userId, chapterId: ch._id });
        const totalTopics = topics.length;
        const completedTopics = topics.filter((t) => t.status === 'Completed').length;
        const progressPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

        // Sync completion percentage to chapter doc if needed
        if (ch.completionPercentage !== progressPercentage) {
          ch.completionPercentage = progressPercentage;
          if (progressPercentage === 100) ch.status = 'Completed';
          else if (progressPercentage > 0) ch.status = 'In Progress';
          else ch.status = 'Not Started';
          await ch.save();
        }

        return {
          ...ch.toObject(),
          totalTopics,
          completedTopics,
          progressPercentage,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: chaptersWithTopics.length,
      data: chaptersWithTopics,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new chapter
// @route   POST /api/chapters
// @access  Private
export const createChapter = async (req, res, next) => {
  try {
    const { subjectId, name, description, order, autoGenerateTopics = false } = req.body;

    if (!subjectId || !name) {
      return res.status(400).json({ success: false, message: 'Subject ID and chapter title are required.' });
    }

    const chapter = await Chapter.create({
      userId: req.user._id,
      subjectId,
      name,
      description: description || '',
      order: order || 1,
    });

    let generatedTopics = [];
    if (autoGenerateTopics) {
      try {
        const subject = await Subject.findOne({ _id: subjectId, userId: req.user._id });
        const topicsData = await generateChapterTopics({
          subjectName: subject?.name || '',
          chapterName: name,
          chapterDescription: description || '',
          syllabusContext: subject?.syllabus || '',
          userId: req.user._id,
        });

        const topicsToInsert = topicsData.map((t, idx) => ({
          userId: req.user._id,
          subjectId,
          chapterId: chapter._id,
          name: t.name,
          description: t.description,
          difficulty: t.difficulty,
          estimatedDurationMinutes: t.estimatedDurationMinutes,
          subtopics: t.subtopics,
          order: idx + 1,
          status: 'Not Started',
        }));

        generatedTopics = await Topic.insertMany(topicsToInsert);
      } catch (err) {
        console.warn('Auto topic generation failed during chapter create:', err.message);
      }
    }

    res.status(201).json({
      success: true,
      message: generatedTopics.length > 0
        ? `Chapter created with ${generatedTopics.length} AI-generated topics.`
        : 'Chapter created successfully.',
      data: {
        ...chapter.toObject(),
        topics: generatedTopics,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate structured topics and subtopics for an existing chapter
// @route   POST /api/chapters/:id/generate-topics
// @access  Private
export const generateTopicsForChapter = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const chapter = await Chapter.findOne({ _id: req.params.id, userId }).populate('subjectId', 'name syllabus');

    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    const generated = await generateChapterTopics({
      subjectName: chapter.subjectId?.name || '',
      chapterName: chapter.name,
      chapterDescription: chapter.description || '',
      syllabusContext: chapter.subjectId?.syllabus || '',
      userId,
    });

    const highestOrderTopic = await Topic.findOne({ userId, chapterId: chapter._id }).sort({ order: -1 });
    let startOrder = (highestOrderTopic?.order || 0) + 1;

    const topicsToInsert = generated.map((t, idx) => ({
      userId,
      subjectId: chapter.subjectId._id,
      chapterId: chapter._id,
      name: t.name,
      description: t.description,
      difficulty: t.difficulty,
      estimatedDurationMinutes: t.estimatedDurationMinutes,
      subtopics: t.subtopics,
      order: startOrder + idx,
      status: 'Not Started',
    }));

    const inserted = await Topic.insertMany(topicsToInsert);

    // Recalculate chapter completion
    const allTopics = await Topic.find({ userId, chapterId: chapter._id });
    const completed = allTopics.filter((t) => t.status === 'Completed').length;
    chapter.completionPercentage = allTopics.length > 0 ? Math.round((completed / allTopics.length) * 100) : 0;
    if (chapter.completionPercentage === 100) chapter.status = 'Completed';
    else if (chapter.completionPercentage > 0) chapter.status = 'In Progress';
    await chapter.save();

    res.status(201).json({
      success: true,
      message: `Generated and added ${inserted.length} structured topics to ${chapter.name}.`,
      data: inserted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get chapter quiz history and understanding metrics
// @route   GET /api/chapters/:id/quiz-history
// @access  Private
export const getChapterQuizHistory = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const chapterId = req.params.id;

    const chapter = await Chapter.findOne({ _id: chapterId, userId });
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    const attempts = await QuizAttempt.find({ userId, chapterId })
      .populate('quizId', 'title difficulty questionCount isChapterQuiz')
      .sort({ attemptedAt: -1 });

    res.status(200).json({
      success: true,
      count: attempts.length,
      chapterTitle: chapter.name,
      completionPercentage: chapter.completionPercentage || 0,
      understandingScore: chapter.understandingScore,
      understandingTier: chapter.understandingTier,
      data: attempts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single chapter by ID
// @route   GET /api/chapters/:id
// @access  Private
export const getChapterById = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const chapter = await Chapter.findOne({ _id: req.params.id, userId });

    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    const topics = await Topic.find({ userId, chapterId: chapter._id });
    const totalTopics = topics.length;
    const completedTopics = topics.filter((t) => t.status === 'Completed').length;
    const progressPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    if (chapter.completionPercentage !== progressPercentage) {
      chapter.completionPercentage = progressPercentage;
      if (progressPercentage === 100) chapter.status = 'Completed';
      else if (progressPercentage > 0) chapter.status = 'In Progress';
      else chapter.status = 'Not Started';
      await chapter.save();
    }

    res.status(200).json({
      success: true,
      data: {
        ...chapter.toObject(),
        totalTopics,
        completedTopics,
        completionPercentage: chapter.completionPercentage,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a chapter
// @route   PUT /api/chapters/:id
// @access  Private
export const updateChapter = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const chapter = await Chapter.findOneAndUpdate(
      { _id: req.params.id, userId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Chapter updated successfully.',
      data: chapter,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a chapter and its topics
// @route   DELETE /api/chapters/:id
// @access  Private
export const deleteChapter = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const chapter = await Chapter.findOneAndDelete({ _id: req.params.id, userId });

    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    // Cascade delete topics
    await Topic.deleteMany({ userId, chapterId: chapter._id });

    res.status(200).json({
      success: true,
      message: 'Chapter and associated topics deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

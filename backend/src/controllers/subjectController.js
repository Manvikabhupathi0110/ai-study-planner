import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import StudySession from '../models/StudySession.js';
import { orchestrateFullSubjectEcosystem } from '../services/aiCurriculumOrchestrator.js';

// @desc    Get all subjects for the authenticated student with progress metrics
// @route   GET /api/subjects
// @access  Private
export const getSubjects = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const subjects = await Subject.find({ userId }).sort({ priority: -1, createdAt: 1 });

    // Calculate dynamic progress for each subject
    const subjectsWithMetrics = await Promise.all(
      subjects.map(async (subject) => {
        const [chaptersCount, topics, studySessions] = await Promise.all([
          Chapter.countDocuments({ userId, subjectId: subject._id }),
          Topic.find({ userId, subjectId: subject._id }),
          StudySession.find({ userId, subjectId: subject._id, status: 'Completed' }),
        ]);

        const totalTopics = topics.length;
        const completedTopics = topics.filter((t) => t.status === 'Completed').length;
        const progressPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
        const actualStudyMinutes = studySessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
        const actualStudyHours = Number((actualStudyMinutes / 60).toFixed(1));

        return {
          ...subject.toObject(),
          chaptersCount,
          totalTopics,
          completedTopics,
          progressPercentage,
          actualStudyHours,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: subjectsWithMetrics.length,
      data: subjectsWithMetrics,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single subject with chapters and topics
// @route   GET /api/subjects/:id
// @access  Private
export const getSubjectById = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const subject = await Subject.findOne({ _id: req.params.id, userId });

    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    const chapters = await Chapter.find({ userId, subjectId: subject._id }).sort({ order: 1 });
    const topics = await Topic.find({ userId, subjectId: subject._id }).sort({ createdAt: 1 });

    const totalTopics = topics.length;
    const completedTopics = topics.filter((t) => t.status === 'Completed').length;
    const progressPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        ...subject.toObject(),
        chapters,
        topics,
        totalTopics,
        completedTopics,
        progressPercentage,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new subject
// @route   POST /api/subjects
// @access  Private
export const createSubject = async (req, res, next) => {
  try {
    const {
      name,
      code,
      description,
      semester,
      priority,
      color,
      targetStudyHours,
      autoGenerateFullPlan = false,
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Subject name is required.' });
    }

    const subject = await Subject.create({
      userId: req.user._id,
      name,
      code: code || '',
      description: description || '',
      semester: semester || req.user.semester || 'Semester 1',
      priority: priority || 'Medium',
      color: color || '#4F46E5',
      targetStudyHours: targetStudyHours || 30,
    });

    let orchestrationResult = null;
    if (autoGenerateFullPlan) {
      try {
        orchestrationResult = await orchestrateFullSubjectEcosystem({
          subject,
          userId: req.user._id,
          preferences: req.user.preferences || {},
        });
      } catch (orchError) {
        console.error('[SubjectController] Auto-generation orchestration error:', orchError);
      }
    }

    res.status(201).json({
      success: true,
      message: orchestrationResult
        ? `Subject created with ${orchestrationResult.chaptersCount} chapters, ${orchestrationResult.topicsCount} topics, ${orchestrationResult.resourcesCount} learning resources, ${orchestrationResult.quizzesCount} quizzes, and ${orchestrationResult.sessionsCount} timetable sessions.`
        : 'Subject created successfully.',
      data: {
        ...subject.toObject(),
        orchestration: orchestrationResult,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a subject
// @route   PUT /api/subjects/:id
// @access  Private
export const updateSubject = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, userId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Subject updated successfully.',
      data: subject,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a subject and cascade delete chapters and topics
// @route   DELETE /api/subjects/:id
// @access  Private
export const deleteSubject = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const subject = await Subject.findOneAndDelete({ _id: req.params.id, userId });

    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    // Cascade delete chapters and topics
    await Promise.all([
      Chapter.deleteMany({ userId, subjectId: subject._id }),
      Topic.deleteMany({ userId, subjectId: subject._id }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Subject and associated chapters/topics deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get complete enrolled Subject -> Chapter -> Topic hierarchy tree
// @route   GET /api/subjects/hierarchy
// @access  Private
export const getSubjectHierarchy = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [subjects, chapters, topics] = await Promise.all([
      Subject.find({ userId }).select('name code color priority').sort({ name: 1 }),
      Chapter.find({ userId }).select('name order subjectId completionPercentage understandingTier').sort({ order: 1 }),
      Topic.find({ userId }).select('name order chapterId subjectId difficulty status subtopics').sort({ order: 1 }),
    ]);

    const hierarchy = subjects.map((sub) => {
      const subChapters = chapters.filter((ch) => ch.subjectId.toString() === sub._id.toString());
      const chaptersWithTopics = subChapters.map((ch) => {
        const chTopics = topics.filter((top) => top.chapterId.toString() === ch._id.toString());
        return {
          _id: ch._id,
          id: ch._id,
          name: ch.name,
          order: ch.order,
          completionPercentage: ch.completionPercentage || 0,
          understandingTier: ch.understandingTier || null,
          topics: chTopics.map((t) => ({
            _id: t._id,
            id: t._id,
            name: t.name,
            difficulty: t.difficulty,
            status: t.status,
            subtopics: t.subtopics || [],
          })),
        };
      });

      return {
        _id: sub._id,
        id: sub._id,
        name: sub.name,
        code: sub.code,
        color: sub.color,
        chapters: chaptersWithTopics,
      };
    });

    res.status(200).json({
      success: true,
      data: hierarchy,
    });
  } catch (error) {
    next(error);
  }
};

import RevisionNote from '../models/RevisionNote.js';
import Flashcard from '../models/Flashcard.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import { generateRevisionNotesAndCards } from '../services/aiRevisionService.js';

// @desc    Get revision notes with filters and search
// @route   GET /api/revision-notes?subjectId=...&search=...
// @access  Private
export const getNotes = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId, topicId, search } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;
    if (topicId) query.topicId = topicId;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    const notes = await RevisionNote.find(query)
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: notes.length,
      data: notes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create manual revision note
// @route   POST /api/revision-notes
// @access  Private
export const createNote = async (req, res, next) => {
  try {
    const { title, content, subjectId, chapterId, topicId, tags } = req.body;

    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required.' });
    }

    const note = await RevisionNote.create({
      userId: req.user._id,
      title,
      content,
      subjectId: subjectId || null,
      chapterId: chapterId || null,
      topicId: topicId || null,
      sourceType: 'Manual',
      tags: tags || [],
    });

    res.status(201).json({
      success: true,
      message: 'Revision note created.',
      data: note,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI Revision Notes and Flashcards
// @route   POST /api/revision-notes/generate
// @access  Private
export const generateRevisionNotes = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { title, content, subjectId, topicId, createCards = true } = req.body;

    let subName = '';
    if (subjectId) {
      const sub = await Subject.findOne({ _id: subjectId, userId });
      if (sub) subName = sub.name;
    }

    const result = await generateRevisionNotesAndCards({
      title: title || 'Key Concepts',
      subjectName: subName,
      content,
      generateFlashcards: createCards,
    });

    const note = await RevisionNote.create({
      userId,
      title: result.title,
      content: result.revisionNote,
      subjectId: subjectId || null,
      topicId: topicId || null,
      sourceType: 'AI-Generated',
    });

    let createdCards = [];
    if (createCards && result.flashcards.length > 0) {
      const cardsData = result.flashcards.map((f) => ({
        userId,
        subjectId: subjectId || null,
        topicId: topicId || null,
        deckTitle: result.title,
        front: f.front,
        back: f.back,
        masteryStatus: 'Learning',
      }));
      createdCards = await Flashcard.insertMany(cardsData);
    }

    res.status(201).json({
      success: true,
      message: `Revision notes generated along with ${createdCards.length} flashcards.`,
      data: {
        note,
        flashcards: createdCards,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark note as revised and compute next spaced repetition interval
// @route   PATCH /api/revision-notes/:id/revised
// @access  Private
export const markAsRevised = async (req, res, next) => {
  try {
    const note = await RevisionNote.findOne({ _id: req.params.id, userId: req.user._id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }

    const currentCount = (note.revisionCount || 0) + 1;
    // Spaced repetition intervals: 1 day, 3 days, 7 days, 14 days, 30 days
    const intervals = [1, 3, 7, 14, 30];
    const daysToAdd = intervals[Math.min(currentCount - 1, intervals.length - 1)];

    const now = new Date();
    const nextReview = new Date(now.getTime() + daysToAdd * 24 * 60 * 60 * 1000);

    note.revisionCount = currentCount;
    note.lastRevisedAt = now;
    note.nextReviewDate = nextReview;
    await note.save();

    res.status(200).json({
      success: true,
      message: `Marked as revised! Next recommended review is in ${daysToAdd} days.`,
      data: note,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a revision note
// @route   PUT /api/revision-notes/:id
// @access  Private
export const updateNote = async (req, res, next) => {
  try {
    const note = await RevisionNote.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }

    res.status(200).json({
      success: true,
      data: note,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a revision note
// @route   DELETE /api/revision-notes/:id
// @access  Private
export const deleteNote = async (req, res, next) => {
  try {
    const note = await RevisionNote.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Revision note deleted.',
    });
  } catch (error) {
    next(error);
  }
};

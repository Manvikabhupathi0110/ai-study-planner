import Flashcard from '../models/Flashcard.js';
import Topic from '../models/Topic.js';
import Chapter from '../models/Chapter.js';
import Subject from '../models/Subject.js';
import { generateRevisionNotesAndCards } from '../services/aiRevisionService.js';

// @desc    Get flashcards by deck, topic, chapter, or subject
// @route   GET /api/flashcards?deckTitle=...&subjectId=...&chapterId=...&topicId=...
// @access  Private
export const getFlashcards = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { deckTitle, subjectId, chapterId, topicId, status } = req.query;

    const query = { userId };
    if (deckTitle) query.deckTitle = deckTitle;
    if (subjectId) query.subjectId = subjectId;
    if (chapterId) query.chapterId = chapterId;
    if (topicId) query.topicId = topicId;
    if (status) query.masteryStatus = status;

    const cards = await Flashcard.find(query)
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name')
      .populate('topicId', 'name difficulty')
      .sort({ createdAt: -1 });

    const decks = await Flashcard.distinct('deckTitle', { userId });

    res.status(200).json({
      success: true,
      count: cards.length,
      decks,
      data: cards,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get topic-wise flashcard summaries (Step 1 Topic Listing)
// @route   GET /api/flashcards/topics-summary?subjectId=...
// @access  Private
export const getTopicFlashcardsSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId } = req.query;

    const topicQuery = { userId };
    if (subjectId) topicQuery.subjectId = subjectId;

    const topics = await Topic.find(topicQuery)
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name order')
      .sort({ createdAt: 1 });

    // Aggregate cards per topic for this user
    const topicSummaries = await Promise.all(
      topics.map(async (top) => {
        const cards = await Flashcard.find({ userId, topicId: top._id });
        const totalCards = cards.length;
        const masteredCount = cards.filter((c) => c.masteryStatus === 'Mastered').length;
        const learningCount = cards.filter((c) => c.masteryStatus === 'Learning').length;
        const reviewingCount = cards.filter((c) => c.masteryStatus === 'Reviewing').length;
        const masteryPercentage = totalCards > 0 ? Math.round((masteredCount / totalCards) * 100) : 0;

        let latestReview = null;
        cards.forEach((c) => {
          if (c.lastReviewedAt && (!latestReview || new Date(c.lastReviewedAt) > new Date(latestReview))) {
            latestReview = c.lastReviewedAt;
          }
        });

        return {
          _id: top._id,
          topicId: top._id,
          topicName: top.name,
          difficulty: top.difficulty,
          status: top.status,
          chapter: top.chapterId ? { id: top.chapterId._id, name: top.chapterId.name } : null,
          subject: top.subjectId ? { id: top.subjectId._id, name: top.subjectId.name, color: top.subjectId.color } : null,
          totalCards,
          masteredCount,
          learningCount,
          reviewingCount,
          masteryPercentage,
          lastReviewedAt: latestReview,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: topicSummaries.length,
      data: topicSummaries,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI flashcards for a specific topic
// @route   POST /api/flashcards/generate-topic-deck
// @access  Private
export const generateTopicFlashcards = async (req, res, next) => {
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

    const generated = await generateRevisionNotesAndCards({
      title: topic.name,
      subjectName: topic.subjectId?.name || '',
      content: `${topic.name}. ${topic.description || ''}`,
      generateFlashcards: true,
      userId,
    });

    if (!generated.flashcards || generated.flashcards.length === 0) {
      return res.status(500).json({ success: false, message: 'Failed to generate flashcards.' });
    }

    const docsToInsert = generated.flashcards.map((c) => ({
      userId,
      subjectId: topic.subjectId?._id || null,
      chapterId: topic.chapterId?._id || null,
      topicId: topic._id,
      deckTitle: topic.name,
      front: c.front,
      back: c.back,
      masteryStatus: 'Learning',
    }));

    const inserted = await Flashcard.insertMany(docsToInsert);

    res.status(201).json({
      success: true,
      message: `Generated and added ${inserted.length} flashcards for ${topic.name}.`,
      data: inserted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new flashcard
// @route   POST /api/flashcards
// @access  Private
export const createFlashcard = async (req, res, next) => {
  try {
    const { front, back, deckTitle, subjectId, chapterId, topicId } = req.body;

    if (!front || !back) {
      return res.status(400).json({ success: false, message: 'Front and back card content are required.' });
    }

    let finalSubjectId = subjectId || null;
    let finalChapterId = chapterId || null;

    if (topicId && (!finalSubjectId || !finalChapterId)) {
      const top = await Topic.findOne({ _id: topicId, userId: req.user._id });
      if (top) {
        if (!finalSubjectId) finalSubjectId = top.subjectId;
        if (!finalChapterId) finalChapterId = top.chapterId;
      }
    }

    const card = await Flashcard.create({
      userId: req.user._id,
      front,
      back,
      deckTitle: deckTitle || 'General Flashcards',
      subjectId: finalSubjectId,
      chapterId: finalChapterId,
      topicId: topicId || null,
    });

    res.status(201).json({
      success: true,
      data: card,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update flashcard mastery status
// @route   PATCH /api/flashcards/:id/mastery
// @access  Private
export const updateMastery = async (req, res, next) => {
  try {
    const { masteryStatus } = req.body;

    const card = await Flashcard.findOne({ _id: req.params.id, userId: req.user._id });
    if (!card) {
      return res.status(404).json({ success: false, message: 'Flashcard not found.' });
    }

    if (masteryStatus) card.masteryStatus = masteryStatus;
    card.reviewCount = (card.reviewCount || 0) + 1;
    card.lastReviewedAt = new Date();
    await card.save();

    res.status(200).json({
      success: true,
      data: card,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete flashcard
// @route   DELETE /api/flashcards/:id
// @access  Private
export const deleteFlashcard = async (req, res, next) => {
  try {
    const card = await Flashcard.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!card) {
      return res.status(404).json({ success: false, message: 'Flashcard not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Flashcard deleted.',
    });
  } catch (error) {
    next(error);
  }
};

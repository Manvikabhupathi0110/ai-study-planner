import mongoose from 'mongoose';

const flashcardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
      index: true,
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      default: null,
      index: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      default: null,
      index: true,
    },
    deckTitle: {
      type: String,
      required: true,
      default: 'General Flashcards',
      trim: true,
    },
    front: {
      type: String,
      required: [true, 'Front (Question/Concept) is required'],
      trim: true,
    },
    back: {
      type: String,
      required: [true, 'Back (Answer/Definition) is required'],
      trim: true,
    },
    masteryStatus: {
      type: String,
      enum: ['Learning', 'Reviewing', 'Mastered'],
      default: 'Learning',
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

flashcardSchema.index({ userId: 1, deckTitle: 1 });

const Flashcard = mongoose.model('Flashcard', flashcardSchema);

export default Flashcard;

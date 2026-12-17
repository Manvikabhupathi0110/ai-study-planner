import mongoose from 'mongoose';

const revisionNoteSchema = new mongoose.Schema(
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
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    sourceType: {
      type: String,
      enum: ['Manual', 'AI-Generated', 'Summary', 'PDF', 'Transcript'],
      default: 'Manual',
    },
    lastRevisedAt: {
      type: Date,
      default: null,
    },
    revisionCount: {
      type: Number,
      default: 0,
    },
    nextReviewDate: {
      type: Date,
      default: null,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

revisionNoteSchema.index({ userId: 1, lastRevisedAt: 1 });

const RevisionNote = mongoose.model('RevisionNote', revisionNoteSchema);

export default RevisionNote;

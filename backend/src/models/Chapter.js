import mongoose from 'mongoose';

const chapterSchema = new mongoose.Schema(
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
      required: [true, 'Subject reference is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Chapter title is required'],
      trim: true,
      maxlength: [150, 'Chapter title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    order: {
      type: Number,
      default: 1,
    },
    status: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Completed'],
      default: 'Not Started',
    },
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    understandingScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    understandingTier: {
      type: String,
      enum: ['Needs Improvement', 'Basic Understanding', 'Good Understanding', 'Excellent Understanding', null],
      default: null,
    },
    lastQuizAttemptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizAttempt',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

chapterSchema.index({ userId: 1, subjectId: 1, order: 1 });

const Chapter = mongoose.model('Chapter', chapterSchema);

export default Chapter;

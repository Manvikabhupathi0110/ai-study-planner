import mongoose from 'mongoose';

const summarySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    materialId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyMaterial',
      default: null,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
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
    summaryType: {
      type: String,
      enum: ['Quick', 'Detailed', 'Exam-Oriented', 'Key-Terms'],
      default: 'Quick',
    },
    content: {
      type: String,
      required: true,
    },
    keyPoints: {
      type: [String],
      default: [],
    },
    keyTerms: [
      {
        term: String,
        definition: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

summarySchema.index({ userId: 1, createdAt: -1 });

const Summary = mongoose.model('Summary', summarySchema);

export default Summary;

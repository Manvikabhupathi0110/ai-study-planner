import mongoose from 'mongoose';

const transcriptSchema = new mongoose.Schema(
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
    materialId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyMaterial',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    audioFileName: {
      type: String,
      default: '',
    },
    sourceType: {
      type: String,
      enum: ['File', 'URL'],
      default: 'File',
    },
    sourceUrl: {
      type: String,
      default: '',
    },
    platform: {
      type: String,
      default: 'File',
    },
    thumbnailUrl: {
      type: String,
      default: '',
    },
    videoId: {
      type: String,
      default: '',
    },
    transcriptText: {
      type: String,
      default: '',
    },
    timestampedSegments: [
      {
        start: { type: Number },
        end: { type: Number },
        text: { type: String },
        startFormatted: { type: String },
      },
    ],
    summary: {
      type: String,
      default: '',
    },
    keyPoints: {
      type: [String],
      default: [],
    },
    revisionNotes: {
      type: String,
      default: '',
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    processingStatus: {
      type: String,
      enum: ['Processing', 'Completed', 'Failed'],
      default: 'Processing',
      index: true,
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

transcriptSchema.index({ userId: 1, createdAt: -1 });

const Transcript = mongoose.model('Transcript', transcriptSchema);

export default Transcript;

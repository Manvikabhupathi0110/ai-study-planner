import mongoose from 'mongoose';

const learningResourceSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      required: true,
      index: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Resource title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    platform: {
      type: String,
      required: true,
      default: 'Official Documentation',
      trim: true,
    },
    type: {
      type: String,
      enum: ['Video', 'Article', 'Documentation', 'Tutorial', 'Practice'],
      default: 'Article',
    },
    url: {
      type: String,
      required: [true, 'Resource URL is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    estimatedDurationMinutes: {
      type: Number,
      default: 15,
      min: 1,
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate',
    },
    isBookmarked: {
      type: Boolean,
      default: false,
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

learningResourceSchema.index({ userId: 1, topicId: 1, createdAt: -1 });

const LearningResource = mongoose.model('LearningResource', learningResourceSchema);

export default LearningResource;

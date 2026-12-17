import mongoose from 'mongoose';

const recommendationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    actionType: {
      type: String,
      enum: ['ReviseTopic', 'PracticeQuiz', 'CompleteTask', 'ScheduleSession', 'ReviewSummary', 'ExploreTopic', 'EnrollSubject'],
      default: 'ExploreTopic',
    },
    interestCategory: {
      type: String,
      trim: true,
      default: '',
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    estimatedDuration: {
      type: String,
      default: '2-3 hours',
    },
    skillsGained: {
      type: [String],
      default: [],
    },
    learningPathOverview: [
      {
        step: { type: Number },
        title: { type: String },
        description: { type: String },
      },
    ],
    isInterestBased: {
      type: Boolean,
      default: false,
    },
    relatedSubjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
    },
    relatedTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      default: null,
    },
    relatedTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Saved', 'Interested', 'Completed', 'Dismissed', 'Actioned'],
      default: 'Active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

recommendationSchema.index({ userId: 1, status: 1 });

const Recommendation = mongoose.model('Recommendation', recommendationSchema);

export default Recommendation;

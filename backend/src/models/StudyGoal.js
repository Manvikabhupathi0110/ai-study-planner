import mongoose from 'mongoose';

const studyGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
    },
    goalType: {
      type: String,
      enum: ['DailyHours', 'WeeklyHours', 'TopicsCompleted', 'QuizScore', 'TasksCompleted', 'RevisionSessions'],
      default: 'DailyHours',
    },
    targetValue: {
      type: Number,
      required: true,
      min: 1,
    },
    currentValue: {
      type: Number,
      default: 0,
    },
    unit: {
      type: String,
      default: 'hours',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Completed', 'Missed'],
      default: 'Active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

studyGoalSchema.index({ userId: 1, status: 1 });

const StudyGoal = mongoose.model('StudyGoal', studyGoalSchema);

export default StudyGoal;

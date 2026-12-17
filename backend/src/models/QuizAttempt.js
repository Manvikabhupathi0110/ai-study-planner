import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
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
    answers: [
      {
        questionIndex: Number,
        userAnswer: String,
        correctAnswer: String,
        isCorrect: Boolean,
        explanation: String,
        topicName: String,
      },
    ],
    score: {
      type: Number,
      required: true,
      default: 0,
    },
    totalMarks: {
      type: Number,
      required: true,
      default: 0,
    },
    percentage: {
      type: Number,
      required: true,
      default: 0,
    },
    understandingScore: {
      type: Number,
      default: 0,
    },
    understandingTier: {
      type: String,
      enum: ['Needs Improvement', 'Basic Understanding', 'Good Understanding', 'Excellent Understanding'],
      default: 'Needs Improvement',
    },
    topicPerformance: [
      {
        topicName: String,
        total: Number,
        correct: Number,
        accuracy: Number,
      },
    ],
    timeSpentSeconds: {
      type: Number,
      default: 0,
    },
    attemptedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

quizAttemptSchema.index({ userId: 1, attemptedAt: -1 });

const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);

export default QuizAttempt;

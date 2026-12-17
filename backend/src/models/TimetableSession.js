import mongoose from 'mongoose';

const timetableSessionSchema = new mongoose.Schema(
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
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Session title is required'],
      trim: true,
    },
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
      index: true,
    },
    endTime: {
      type: Date,
      required: [true, 'End time is required'],
      index: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
    },
    sessionType: {
      type: String,
      enum: ['Study', 'Revision', 'Quiz', 'Task', 'Break'],
      default: 'Study',
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Skipped', 'Missed'],
      default: 'Scheduled',
      index: true,
    },
    rescheduledFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TimetableSession',
      default: null,
    },
    aiSuggested: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

timetableSessionSchema.index({ userId: 1, startTime: 1, endTime: 1 });

const TimetableSession = mongoose.model('TimetableSession', timetableSessionSchema);

export default TimetableSession;

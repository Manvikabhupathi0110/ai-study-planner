import mongoose from 'mongoose';

const aiUsageLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    feature: {
      type: String,
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ['groq', 'gemini', 'fallback_engine', 'unknown'],
      required: true,
      index: true,
    },
    model: {
      type: String,
      required: true,
    },
    promptTokens: {
      type: Number,
      default: 0,
    },
    completionTokens: {
      type: Number,
      default: 0,
    },
    totalTokens: {
      type: Number,
      default: 0,
    },
    responseTimeMs: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['success', 'fallback', 'failed'],
      default: 'success',
      index: true,
    },
    fallbackUsed: {
      type: Boolean,
      default: false,
    },
    fallbackReason: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('AIUsageLog', aiUsageLogSchema);

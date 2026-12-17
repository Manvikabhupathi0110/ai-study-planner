import mongoose from 'mongoose';

const mindMapSchema = new mongoose.Schema(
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
      index: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    sourceType: {
      type: String,
      enum: ['Subject', 'Topic', 'Summary', 'PDF', 'Transcript', 'Manual'],
      default: 'Topic',
    },
    layoutType: {
      type: String,
      enum: ['tree', 'flowchart', 'concept', 'table', 'timeline', 'network'],
      default: 'tree',
    },
    layoutData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    nodes: [
      {
        id: { type: String, required: true },
        label: { type: String, required: true },
        level: { type: Number, default: 0 },
        color: { type: String, default: '#3B82F6' },
        parentId: { type: String, default: null },
      },
    ],
    edges: [
      {
        from: { type: String, required: true },
        to: { type: String, required: true },
        label: { type: String, default: '' },
      },
    ],
    nodeDetails: [
      {
        nodeId: { type: String, required: true },
        summary: { type: String, default: '' },
        details: { type: String, default: '' },
        keyTakeaways: [{ type: String }],
      },
    ],
  },
  {
    timestamps: true,
  }
);

mindMapSchema.index({ userId: 1, createdAt: -1 });

const MindMap = mongoose.model('MindMap', mindMapSchema);

export default MindMap;

import MindMap from '../models/MindMap.js';
import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import { generateMindMapData } from '../services/aiMindMapService.js';

// @desc    Get mind maps
// @route   GET /api/mindmaps?subjectId=...&topicId=...&chapterId=...
// @access  Private
export const getMindMaps = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId, topicId, chapterId } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;
    if (topicId) query.topicId = topicId;
    if (chapterId) query.chapterId = chapterId;

    const mindMaps = await MindMap.find(query)
      .populate('subjectId', 'name color')
      .populate('chapterId', 'name')
      .populate('topicId', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: mindMaps.length,
      data: mindMaps,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single mind map
// @route   GET /api/mindmaps/:id
// @access  Private
export const getMindMapById = async (req, res, next) => {
  try {
    const mindMap = await MindMap.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('subjectId', 'name color')
      .populate('chapterId', 'name')
      .populate('topicId', 'name');

    if (!mindMap) {
      return res.status(404).json({ success: false, message: 'Mind map not found.' });
    }

    res.status(200).json({
      success: true,
      data: mindMap,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI mind map with intelligent layout detection (or requested format)
// @route   POST /api/mindmaps/generate
// @access  Private
export const generateMindMap = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      title,
      topic,
      topicContext,
      subjectId,
      chapterId,
      topicId,
      sourceType = 'Topic',
      requestedLayout = null,
      layoutType = null,
    } = req.body;

    const effectiveTitle = title || topic || 'Concept Map';
    const effectiveTopicContext = topicContext || topic || '';
    const effectiveLayout = requestedLayout || layoutType || null;

    let subName = '';
    if (subjectId) {
      const sub = await Subject.findOne({ _id: subjectId, userId });
      if (sub) subName = sub.name;
    }

    const generated = await generateMindMapData({
      title: effectiveTitle,
      topicContext: effectiveTopicContext,
      subjectName: subName,
      requestedLayout: effectiveLayout,
      userId,
    });

    const mindMap = await MindMap.create({
      userId,
      subjectId: subjectId || null,
      chapterId: chapterId || null,
      topicId: topicId || null,
      title: generated.title || title || 'Concept Map',
      sourceType,
      layoutType: generated.layoutType || 'tree',
      layoutData: generated.layoutData || null,
      nodes: generated.nodes || [],
      edges: generated.edges || [],
      nodeDetails: generated.nodeDetails || [],
    });

    const populated = await MindMap.findById(mindMap._id)
      .populate('subjectId', 'name color')
      .populate('chapterId', 'name')
      .populate('topicId', 'name');

    res.status(201).json({
      success: true,
      message: `Mind map generated using adaptive '${mindMap.layoutType}' layout.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Switch or convert mind map layout format
// @route   PATCH /api/mindmaps/:id/layout
// @access  Private
export const switchMindMapLayout = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { layoutType } = req.body;

    if (!['tree', 'flowchart', 'concept', 'table', 'timeline', 'network'].includes(layoutType)) {
      return res.status(400).json({ success: false, message: 'Invalid layout type requested.' });
    }

    const mindMap = await MindMap.findOne({ _id: req.params.id, userId })
      .populate('subjectId', 'name');

    if (!mindMap) {
      return res.status(404).json({ success: false, message: 'Mind map not found.' });
    }

    // Regenerate data for this specific layout format
    const generated = await generateMindMapData({
      title: mindMap.title,
      topicContext: mindMap.nodes.map((n) => n.label).join(', '),
      subjectName: mindMap.subjectId?.name || '',
      requestedLayout: layoutType,
      userId,
    });

    mindMap.layoutType = layoutType;
    mindMap.layoutData = generated.layoutData;
    mindMap.nodes = generated.nodes;
    mindMap.edges = generated.edges;
    if (generated.nodeDetails && generated.nodeDetails.length > 0) {
      mindMap.nodeDetails = generated.nodeDetails;
    }

    await mindMap.save();

    res.status(200).json({
      success: true,
      message: `Mind map layout switched to ${layoutType}.`,
      data: mindMap,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update mind map nodes/edges
// @route   PUT /api/mindmaps/:id
// @access  Private
export const updateMindMap = async (req, res, next) => {
  try {
    const mindMap = await MindMap.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!mindMap) {
      return res.status(404).json({ success: false, message: 'Mind map not found.' });
    }

    res.status(200).json({
      success: true,
      data: mindMap,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete mind map
// @route   DELETE /api/mindmaps/:id
// @access  Private
export const deleteMindMap = async (req, res, next) => {
  try {
    const mindMap = await MindMap.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!mindMap) {
      return res.status(404).json({ success: false, message: 'Mind map not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Mind map deleted.',
    });
  } catch (error) {
    next(error);
  }
};

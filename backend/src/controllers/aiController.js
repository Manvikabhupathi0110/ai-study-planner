import ChatConversation from '../models/ChatConversation.js';
import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import StudyMaterial from '../models/StudyMaterial.js';
import { askStudyAssistant } from '../services/aiStudyAssistantService.js';

// @desc    Chat with AI Study Assistant
// @route   POST /api/ai/chat
// @access  Private
export const chatWithAssistant = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      message,
      conversationId,
      subjectId,
      chapterId,
      topicId,
      materialId,
      explanationLevel = 'Intermediate',
      responseStyle = 'Detailed Explanation',
    } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }

    let conversation;
    if (conversationId) {
      conversation = await ChatConversation.findOne({ _id: conversationId, userId });
    }

    let subjectName = null;
    let chapterName = null;
    let topicName = null;
    let materialContext = null;

    if (subjectId) {
      const subject = await Subject.findOne({ _id: subjectId, userId });
      if (subject) subjectName = subject.name;
    }

    if (chapterId) {
      const chapter = await Chapter.findOne({ _id: chapterId, userId });
      if (chapter) chapterName = chapter.name;
    }

    if (topicId) {
      const topic = await Topic.findOne({ _id: topicId, userId });
      if (topic) topicName = topic.name;
    }

    if (materialId) {
      const material = await StudyMaterial.findOne({ _id: materialId, userId });
      if (material) {
        materialContext = material.extractedText;
      }
    }

    if (!conversation) {
      const titleSnippet = message.slice(0, 45) + (message.length > 45 ? '...' : '');
      conversation = await ChatConversation.create({
        userId,
        title: titleSnippet,
        subjectId: subjectId || null,
        topicId: topicId || null,
        studyMaterialId: materialId || null,
        explanationLevel,
        responseStyle,
        messages: [],
      });
    }

    // Call AI service
    const { reply, citations } = await askStudyAssistant({
      message,
      conversationHistory: conversation.messages,
      subjectName,
      chapterName,
      topicName,
      materialContext,
      explanationLevel,
      responseStyle,
    });

    // Append user and assistant messages
    conversation.messages.push({
      role: 'user',
      content: message,
    });

    conversation.messages.push({
      role: 'assistant',
      content: reply,
      citations: citations || [],
    });

    await conversation.save();

    res.status(200).json({
      success: true,
      data: {
        conversationId: conversation._id,
        reply,
        citations: citations || [],
        messages: conversation.messages,
      },
      conversationId: conversation._id,
      reply,
      citations: citations || [],
      messages: conversation.messages,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student's chat conversations
// @route   GET /api/ai/conversations
// @access  Private
export const getConversations = async (req, res, next) => {
  try {
    const conversations = await ChatConversation.find({ userId: req.user._id })
      .populate('subjectId', 'name color')
      .populate('topicId', 'name')
      .sort({ updatedAt: -1 })
      .select('-messages');

    res.status(200).json({
      success: true,
      count: conversations.length,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single conversation with full message history
// @route   GET /api/ai/conversations/:id
// @access  Private
export const getConversationById = async (req, res, next) => {
  try {
    const conversation = await ChatConversation.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('subjectId', 'name color')
      .populate('topicId', 'name');

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a conversation
// @route   DELETE /api/ai/conversations/:id
// @access  Private
export const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await ChatConversation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Conversation deleted.',
    });
  } catch (error) {
    next(error);
  }
};

import StudyMaterial from '../models/StudyMaterial.js';
import Summary from '../models/Summary.js';
import Subject from '../models/Subject.js';
import { extractTextFromPDF } from '../services/pdfExtractionService.js';
import { summarizeAcademicText } from '../services/aiSummaryService.js';
import fs from 'fs';

// @desc    Upload an academic PDF/document and extract text
// @route   POST /api/materials/upload
// @access  Private
export const uploadMaterial = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF or text file.' });
    }

    const { subjectId, chapterId } = req.body;
    const userId = req.user._id;

    // Create record
    const material = await StudyMaterial.create({
      userId,
      subjectId: subjectId || null,
      chapterId: chapterId || null,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: req.file.path,
      processingStatus: 'Pending',
    });

    // Extract text from file
    try {
      if (req.file.mimetype === 'application/pdf' || req.file.originalname.toLowerCase().endsWith('.pdf')) {
        const result = await extractTextFromPDF(req.file.path);
        material.extractedText = result.text;
        material.processingStatus = 'Processed';
      } else {
        // Plain text file
        material.extractedText = fs.readFileSync(req.file.path, 'utf-8');
        material.processingStatus = 'Processed';
      }
      await material.save();
    } catch (extractError) {
      material.processingStatus = 'Failed';
      material.errorMessage = extractError.message;
      await material.save();
    }

    const populated = await StudyMaterial.findById(material._id).populate('subjectId', 'name color');

    res.status(201).json({
      success: true,
      message: material.processingStatus === 'Processed'
        ? 'Document uploaded and text extracted successfully.'
        : `Upload saved, but text extraction failed: ${material.errorMessage}`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all study materials for student
// @route   GET /api/materials?subjectId=...
// @access  Private
export const getMaterials = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;

    const materials = await StudyMaterial.find(query)
      .populate('subjectId', 'name color code')
      .populate('chapterId', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: materials.length,
      data: materials,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete study material
// @route   DELETE /api/materials/:id
// @access  Private
export const deleteMaterial = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.' });
    }

    // Delete physical file
    if (material.storagePath && fs.existsSync(material.storagePath)) {
      try { fs.unlinkSync(material.storagePath); } catch (e) { /* ignore */ }
    }

    // Delete associated summaries
    await Summary.deleteMany({ materialId: material._id, userId: req.user._id });

    res.status(200).json({
      success: true,
      message: 'Study material deleted.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI summary for a document or topic
// @route   POST /api/materials/summarize
// @access  Private
export const generateSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { materialId, textContent, title, subjectId, topicId, summaryType = 'Quick' } = req.body;

    let textToSummarize = textContent;
    let docTitle = title || 'Academic Summary';
    let subName = '';

    if (materialId) {
      const material = await StudyMaterial.findOne({ _id: materialId, userId });
      if (!material) {
        return res.status(404).json({ success: false, message: 'Study material not found.' });
      }
      textToSummarize = material.extractedText;
      docTitle = material.originalName;
    }

    if (subjectId) {
      const sub = await Subject.findOne({ _id: subjectId, userId });
      if (sub) subName = sub.name;
    }

    if (!textToSummarize || textToSummarize.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No text available to summarize. Please provide text or select a processed PDF.',
      });
    }

    const result = await summarizeAcademicText({
      text: textToSummarize,
      title: docTitle,
      subjectName: subName,
      summaryType,
    });

    const summary = await Summary.create({
      userId,
      materialId: materialId || null,
      subjectId: subjectId || null,
      topicId: topicId || null,
      title: result.title,
      summaryType,
      content: result.content,
      keyPoints: result.keyPoints,
      keyTerms: result.keyTerms,
    });

    res.status(201).json({
      success: true,
      message: 'Summary generated successfully.',
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all summaries
// @route   GET /api/materials/summaries?subjectId=...
// @access  Private
export const getSummaries = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId, materialId } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;
    if (materialId) query.materialId = materialId;

    const summaries = await Summary.find(query)
      .populate('subjectId', 'name color')
      .populate('materialId', 'originalName')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: summaries.length,
      data: summaries,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a summary
// @route   DELETE /api/materials/summaries/:id
// @access  Private
export const deleteSummary = async (req, res, next) => {
  try {
    const summary = await Summary.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!summary) {
      return res.status(404).json({ success: false, message: 'Summary not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Summary deleted.',
    });
  } catch (error) {
    next(error);
  }
};

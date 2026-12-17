import Transcript from '../models/Transcript.js';
import Subject from '../models/Subject.js';
import { transcribeAudioFile } from '../services/aiTranscriptService.js';
import { processVideoFromUrl } from '../services/videoTranscriptService.js';
import fs from 'fs';

// @desc    Upload audio/video and transcribe using Whisper
// @route   POST /api/transcripts/upload
// @access  Private
export const uploadAndTranscribe = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an audio or video file.' });
    }

    const userId = req.user._id;
    const { title, subjectId } = req.body;

    const transcriptDoc = await Transcript.create({
      userId,
      subjectId: subjectId || null,
      title: title || req.file.originalname,
      audioFileName: req.file.filename,
      processingStatus: 'Processing',
    });

    try {
      const result = await transcribeAudioFile(req.file.path, transcriptDoc.title);
      transcriptDoc.transcriptText = result.transcriptText;
      transcriptDoc.durationSeconds = result.durationSeconds;
      transcriptDoc.processingStatus = 'Completed';
      await transcriptDoc.save();

      res.status(201).json({
        success: true,
        message: 'Audio transcribed successfully.',
        data: transcriptDoc,
      });
    } catch (transcribeError) {
      transcriptDoc.processingStatus = 'Failed';
      transcriptDoc.errorMessage = transcribeError.message;
      await transcriptDoc.save();

      res.status(200).json({
        success: true,
        message: `Audio saved, but transcription failed: ${transcribeError.message}`,
        data: transcriptDoc,
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Transcribe external video URL (YouTube)
// @route   POST /api/transcripts/from-url
// @access  Private
export const transcribeFromUrl = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { url, subjectId } = req.body;

    if (!url || typeof url !== 'string' || url.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide a valid video URL.' });
    }

    const transcript = await processVideoFromUrl({
      url: url.trim(),
      userId,
      subjectId: subjectId || null,
    });

    const populated = await Transcript.findById(transcript._id).populate('subjectId', 'name color code');

    res.status(201).json({
      success: true,
      message: 'Video processed, transcript extracted, and study notes synthesized successfully.',
      data: populated,
    });
  } catch (error) {
    if (
      error.message.includes('blocked') ||
      error.message.includes('permitted') ||
      error.message.includes('Invalid URL') ||
      error.message.includes('supported')
    ) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// @desc    Get all transcripts
// @route   GET /api/transcripts?subjectId=...
// @access  Private
export const getTranscripts = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { subjectId } = req.query;

    const query = { userId };
    if (subjectId) query.subjectId = subjectId;

    const transcripts = await Transcript.find(query)
      .populate('subjectId', 'name color')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: transcripts.length,
      data: transcripts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update transcript text
// @route   PUT /api/transcripts/:id
// @access  Private
export const updateTranscript = async (req, res, next) => {
  try {
    const transcript = await Transcript.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!transcript) {
      return res.status(404).json({ success: false, message: 'Transcript not found.' });
    }

    res.status(200).json({
      success: true,
      data: transcript,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete transcript
// @route   DELETE /api/transcripts/:id
// @access  Private
export const deleteTranscript = async (req, res, next) => {
  try {
    const transcript = await Transcript.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!transcript) {
      return res.status(404).json({ success: false, message: 'Transcript not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Transcript deleted.',
    });
  } catch (error) {
    next(error);
  }
};

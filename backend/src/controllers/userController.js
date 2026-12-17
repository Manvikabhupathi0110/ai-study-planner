import User from '../models/User.js';
import Subject from '../models/Subject.js';
import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import TimetableSession from '../models/TimetableSession.js';
import StudySession from '../models/StudySession.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import StudyMaterial from '../models/StudyMaterial.js';
import Summary from '../models/Summary.js';
import RevisionNote from '../models/RevisionNote.js';
import Transcript from '../models/Transcript.js';
import MindMap from '../models/MindMap.js';
import Flashcard from '../models/Flashcard.js';
import StudyGoal from '../models/StudyGoal.js';
import CalendarEvent from '../models/CalendarEvent.js';
import Notification from '../models/Notification.js';
import Recommendation from '../models/Recommendation.js';
import ChatConversation from '../models/ChatConversation.js';
import { ENGINEERING_CATEGORIES } from '../constants/engineeringCategories.js';
import fs from 'fs';

// @desc    Get user profile and preferences
// @route   GET /api/profile
// @access  Private
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile details
// @route   PUT /api/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const { name, institution, course, semester, academicYear, bio, avatar, preferences } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (institution !== undefined) user.institution = institution;
    if (course !== undefined) user.course = course;
    if (semester !== undefined) user.semester = semester;
    if (academicYear !== undefined) user.academicYear = academicYear;
    if (bio !== undefined) user.bio = bio;
    if (avatar !== undefined) user.avatar = avatar;
    if (preferences) {
      user.preferences = { ...user.preferences.toObject(), ...preferences };
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user account and all cascaded data
// @route   DELETE /api/profile
// @access  Private
export const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Remove physical files
    const materials = await StudyMaterial.find({ userId });
    materials.forEach((mat) => {
      if (mat.storagePath && fs.existsSync(mat.storagePath)) {
        try { fs.unlinkSync(mat.storagePath); } catch (e) { /* ignore cleanup errors */ }
      }
    });

    // Delete all user records across all collections
    await Promise.all([
      Subject.deleteMany({ userId }),
      Chapter.deleteMany({ userId }),
      Topic.deleteMany({ userId }),
      Task.deleteMany({ userId }),
      TimetableSession.deleteMany({ userId }),
      StudySession.deleteMany({ userId }),
      Quiz.deleteMany({ userId }),
      QuizAttempt.deleteMany({ userId }),
      StudyMaterial.deleteMany({ userId }),
      Summary.deleteMany({ userId }),
      RevisionNote.deleteMany({ userId }),
      Transcript.deleteMany({ userId }),
      MindMap.deleteMany({ userId }),
      Flashcard.deleteMany({ userId }),
      StudyGoal.deleteMany({ userId }),
      CalendarEvent.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
      Recommendation.deleteMany({ userId }),
      ChatConversation.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);

    res.status(200).json({
      success: true,
      message: 'Student account and all associated academic records have been permanently deleted.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's selected interests and available engineering categories
// @route   GET /api/profile/interests
// @access  Private
export const getUserInterests = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('interests name');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      data: {
        interests: user.interests || [],
        categories: ENGINEERING_CATEGORIES,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user's selected areas of interest
// @route   PUT /api/profile/interests
// @access  Private
export const updateUserInterests = async (req, res, next) => {
  try {
    const { interests } = req.body;

    if (!Array.isArray(interests)) {
      return res.status(400).json({
        success: false,
        message: 'Interests must be provided as an array of strings.',
      });
    }

    // Deduplicate, trim, and filter non-empty
    const sanitized = Array.from(
      new Set(interests.map((i) => (typeof i === 'string' ? i.trim() : '')).filter(Boolean))
    );

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.interests = sanitized;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Areas of interest updated successfully.',
      data: {
        interests: user.interests,
        count: user.interests.length,
      },
    });
  } catch (error) {
    next(error);
  }
};


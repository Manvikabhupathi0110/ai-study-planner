import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your full name'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Don't return password by default
    },
    institution: {
      type: String,
      trim: true,
      default: 'RGUKT Basar',
    },
    course: {
      type: String,
      trim: true,
      default: 'Computer Science & Engineering',
    },
    academicYear: {
      type: String,
      trim: true,
      default: '3rd Year (E3)',
    },
    semester: {
      type: String,
      trim: true,
      default: 'Semester 1',
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },
    interests: {
      type: [String],
      default: [],
    },
    streak: {
      current: {
        type: Number,
        default: 0,
      },
      highest: {
        type: Number,
        default: 0,
      },
      totalActiveDays: {
        type: Number,
        default: 0,
      },
      lastActivityDate: {
        type: String,
        default: null, // YYYY-MM-DD
      },
    },
    preferences: {
      dailyTargetHours: {
        type: Number,
        default: 4,
        min: 1,
        max: 18,
      },
      availableDays: {
        type: [String],
        default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      },
      preferredStudyTimes: {
        type: String,
        enum: ['Morning', 'Afternoon', 'Evening', 'Night', 'Flexible'],
        default: 'Flexible',
      },
      breakDurationMinutes: {
        type: Number,
        default: 15,
        min: 5,
        max: 60,
      },
      reminderEnabled: {
        type: Boolean,
        default: true,
      },
      notificationChannels: {
        inApp: { type: Boolean, default: true },
        email: { type: Boolean, default: false },
      },
    },
  },
  {
    timestamps: true,
  }
);

// Method to verify password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.passwordHash);
};

// Method to generate JWT
userSchema.methods.generateAuthToken = function () {
  return jwt.sign(
    { id: this._id, email: this.email, name: this.name },
    process.env.JWT_SECRET || 'fallback_secret_for_dev_mode',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const User = mongoose.model('User', userSchema);

export default User;

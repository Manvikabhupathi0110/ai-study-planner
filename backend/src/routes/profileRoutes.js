import express from 'express';
import {
  getProfile,
  updateProfile,
  deleteAccount,
  getUserInterests,
  updateUserInterests,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getProfile)
  .put(updateProfile)
  .delete(deleteAccount);

router.route('/interests')
  .get(getUserInterests)
  .put(updateUserInterests);

export default router;

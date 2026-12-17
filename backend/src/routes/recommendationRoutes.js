import express from 'express';
import {
  getRecommendations,
  updateRecommendationStatus,
  dismissRecommendation,
  actionRecommendation,
  refreshRecommendations,
  createSubjectFromRecommendation,
} from '../controllers/recommendationController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getRecommendations);
router.post('/refresh', refreshRecommendations);
router.patch('/:id/status', updateRecommendationStatus);
router.patch('/:id/dismiss', dismissRecommendation);
router.patch('/:id/action', actionRecommendation);
router.post('/:id/create-subject', createSubjectFromRecommendation);

export default router;

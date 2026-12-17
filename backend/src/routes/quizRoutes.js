import express from 'express';
import {
  getQuizzes,
  getQuizById,
  generateQuiz,
  generateChapterQuiz,
  submitQuizAttempt,
  getQuizAttempts,
} from '../controllers/quizController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getQuizzes);

router.post('/generate', generateQuiz);
router.post('/generate-chapter-quiz', generateChapterQuiz);
router.get('/attempts', getQuizAttempts);

router.route('/:id')
  .get(getQuizById);

router.post('/:id/attempt', submitQuizAttempt);

export default router;

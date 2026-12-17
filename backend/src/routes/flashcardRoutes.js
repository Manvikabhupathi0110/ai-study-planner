import express from 'express';
import {
  getFlashcards,
  getTopicFlashcardsSummary,
  generateTopicFlashcards,
  createFlashcard,
  updateMastery,
  deleteFlashcard,
} from '../controllers/flashcardController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getFlashcards)
  .post(createFlashcard);

router.get('/topics-summary', getTopicFlashcardsSummary);
router.post('/generate-topic-deck', generateTopicFlashcards);

router.patch('/:id/mastery', updateMastery);
router.delete('/:id', deleteFlashcard);

export default router;

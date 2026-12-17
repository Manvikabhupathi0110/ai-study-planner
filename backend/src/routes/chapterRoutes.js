import express from 'express';
import {
  getChapters,
  getChapterById,
  createChapter,
  updateChapter,
  deleteChapter,
  generateTopicsForChapter,
  getChapterQuizHistory,
} from '../controllers/chapterController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getChapters)
  .post(createChapter);

router.post('/:id/generate-topics', generateTopicsForChapter);
router.get('/:id/quiz-history', getChapterQuizHistory);

router.route('/:id')
  .get(getChapterById)
  .put(updateChapter)
  .delete(deleteChapter);

export default router;

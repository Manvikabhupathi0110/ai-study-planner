import express from 'express';
import {
  getTopics,
  createTopic,
  updateTopic,
  deleteTopic,
  reorderTopics,
} from '../controllers/topicController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getTopics)
  .post(createTopic);

router.put('/reorder', reorderTopics);

router.route('/:id')
  .put(updateTopic)
  .delete(deleteTopic);

export default router;

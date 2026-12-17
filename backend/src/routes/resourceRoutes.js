import express from 'express';
import {
  getResources,
  generateResourcesForTopic,
  toggleBookmark,
  toggleCompleted,
  createResource,
  deleteResource,
} from '../controllers/resourceController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getResources)
  .post(createResource);

router.post('/generate', generateResourcesForTopic);
router.patch('/:id/bookmark', toggleBookmark);
router.patch('/:id/complete', toggleCompleted);
router.patch('/:id/toggle-complete', toggleCompleted);
router.delete('/:id', deleteResource);

export default router;

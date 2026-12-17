import express from 'express';
import {
  getMindMaps,
  getMindMapById,
  generateMindMap,
  switchMindMapLayout,
  updateMindMap,
  deleteMindMap,
} from '../controllers/mindmapController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getMindMaps)
  .post(generateMindMap);

router.post('/generate', generateMindMap);
router.patch('/:id/layout', switchMindMapLayout);

router.route('/:id')
  .get(getMindMapById)
  .put(updateMindMap)
  .delete(deleteMindMap);

export default router;

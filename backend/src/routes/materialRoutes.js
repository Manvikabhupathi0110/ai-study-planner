import express from 'express';
import {
  uploadMaterial,
  getMaterials,
  deleteMaterial,
  generateSummary,
  getSummaries,
  deleteSummary,
} from '../controllers/materialController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadDocument } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/upload', uploadDocument.single('file'), uploadMaterial);
router.get('/', getMaterials);
router.delete('/:id', deleteMaterial);

router.post('/summarize', generateSummary);
router.get('/summaries', getSummaries);
router.delete('/summaries/:id', deleteSummary);

export default router;

import express from 'express';
import {
  uploadAndTranscribe,
  transcribeFromUrl,
  getTranscripts,
  updateTranscript,
  deleteTranscript,
} from '../controllers/transcriptController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadMedia } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/upload', uploadMedia.single('file'), uploadAndTranscribe);
router.post('/from-url', transcribeFromUrl);
router.get('/', getTranscripts);
router.route('/:id')
  .put(updateTranscript)
  .delete(deleteTranscript);

export default router;

import express from 'express';
import {
  getNotes,
  createNote,
  generateRevisionNotes,
  markAsRevised,
  updateNote,
  deleteNote,
} from '../controllers/revisionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getNotes)
  .post(createNote);

router.post('/generate', generateRevisionNotes);
router.patch('/:id/revised', markAsRevised);

router.route('/:id')
  .put(updateNote)
  .delete(deleteNote);

export default router;

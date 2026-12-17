import express from 'express';
import {
  getSubjects,
  getSubjectHierarchy,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
} from '../controllers/subjectController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getSubjects)
  .post(createSubject);

router.get('/hierarchy', getSubjectHierarchy);

router.route('/:id')
  .get(getSubjectById)
  .put(updateSubject)
  .delete(deleteSubject);

export default router;

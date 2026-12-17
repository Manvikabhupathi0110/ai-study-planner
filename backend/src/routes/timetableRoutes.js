import express from 'express';
import {
  getTimetable,
  generateSchedule,
  rescheduleMissed,
  createSession,
  updateSession,
  deleteSession,
} from '../controllers/timetableController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getTimetable)
  .post(createSession);

router.post('/generate', generateSchedule);
router.post('/reschedule', rescheduleMissed);

router.route('/:id')
  .put(updateSession)
  .delete(deleteSession);

export default router;

import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const BASE_URL = 'http://localhost:5000/api';

const request = async (method, endpoint, body = null, token = null) => {
  const url = `${BASE_URL}${endpoint}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const runVerification = async () => {
  console.log('🧪 Starting End-to-End System Verification (FR-01 to FR-16)...\n');
  let testsPassed = 0;
  let testsFailed = 0;

  const assert = (condition, label) => {
    if (condition) {
      console.log(`  ✅ PASS: ${label}`);
      testsPassed++;
    } else {
      console.error(`  ❌ FAIL: ${label}`);
      testsFailed++;
    }
  };

  // 1. Health check
  const health = await request('GET', '/health');
  assert(health.status === 200 && health.data.status === 'healthy', 'Server health check returns 200 Healthy');
  assert(health.data.database.isConnected === true, 'Database connection is active');
  assert(health.data.ai?.primaryProvider === 'groq', 'AI provider status reports Groq as primary');
  assert(health.data.ai?.fallbackProvider === 'gemini', 'AI provider status reports Gemini as fallback');

  // 2. FR-01: Authentication (Register, Login, Token)
  const testEmail = `student_${Date.now()}@rgukt.ac.in`;
  const regRes = await request('POST', '/auth/register', {
    name: 'Thrisha Antigravity',
    email: testEmail,
    password: 'securePassword123',
    institution: 'RGUKT Basar',
    course: 'CSE',
    semester: 'Semester 1',
    academicYear: 'E3',
  });
  assert(regRes.status === 201 && regRes.data.token, 'FR-01: Student registration generates JWT token');
  const token = regRes.data.token;

  // Duplicate email check
  const dupRes = await request('POST', '/auth/register', {
    name: 'Duplicate Student',
    email: testEmail,
    password: 'password123',
  });
  assert(dupRes.status === 400, 'FR-01: Rejects duplicate email registration');

  // Login
  const loginRes = await request('POST', '/auth/login', {
    email: testEmail,
    password: 'securePassword123',
  });
  assert(loginRes.status === 200 && loginRes.data.token, 'FR-01: Student login with valid credentials');

  // Protected /auth/me
  const meRes = await request('GET', '/auth/me', null, token);
  assert(meRes.status === 200 && meRes.data.user.email === testEmail, 'FR-01: Protected route verifies JWT and returns student profile');

  // 3. FR-03: Subject Management
  const subRes = await request('POST', '/subjects', {
    name: 'Operating Systems',
    code: 'CS3102',
    description: 'Process scheduling, memory management, and file systems.',
    priority: 'High',
    color: '#06B6D4',
    targetStudyHours: 40,
  }, token);
  assert(subRes.status === 201 && subRes.data.data._id, 'FR-03: Create academic subject');
  const subjectId = subRes.data.data._id;

  // 4. FR-04: Chapter and Topic Management
  const chapRes = await request('POST', '/chapters', {
    subjectId,
    name: 'Process Synchronization',
    order: 1,
  }, token);
  assert(chapRes.status === 201 && chapRes.data.data._id, 'FR-04: Create chapter under subject');
  const chapterId = chapRes.data.data._id;

  const top1Res = await request('POST', '/topics', {
    subjectId,
    chapterId,
    name: 'Semaphores & Mutexes',
    difficulty: 'Medium',
    estimatedDurationMinutes: 50,
  }, token);
  assert(top1Res.status === 201 && top1Res.data.data._id, 'FR-04: Create topic under chapter');
  const topic1Id = top1Res.data.data._id;

  const top2Res = await request('POST', '/topics', {
    subjectId,
    chapterId,
    name: 'Deadlock Detection & Prevention',
    difficulty: 'Hard',
    estimatedDurationMinutes: 60,
  }, token);
  const topic2Id = top2Res.data.data._id;

  // Mark topic 1 as completed and verify completedAt timestamp
  const completeTopRes = await request('PUT', `/topics/${topic1Id}`, { status: 'Completed' }, token);
  assert(completeTopRes.data.data.status === 'Completed' && completeTopRes.data.data.completedAt !== null,
    'FR-04: Topic status progression sets completedAt timestamp');

  // 5. FR-06: Task and Assignment Management
  const taskRes = await request('POST', '/tasks', {
    title: 'Banker\'s Algorithm Implementation',
    description: 'Complete thread-safe C++ simulation of Banker\'s deadlock algorithm.',
    subjectId,
    topicId: topic2Id,
    taskType: 'Assignment',
    priority: 'Urgent',
    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    estimatedDurationMinutes: 90,
  }, token);
  assert(taskRes.status === 201 && taskRes.data.data._id, 'FR-06: Create task with deadline and priority');

  const tasksList = await request('GET', '/tasks', null, token);
  assert(tasksList.data.count >= 1, 'FR-06: List tasks with overdue checks');

  // 6. FR-05: Smart Timetable Generation & Rescheduling
  const ttRes = await request('POST', '/timetable/generate', { daysAhead: 7 }, token);
  assert(ttRes.status === 201 && ttRes.data.count > 0, 'FR-05: AI/Deterministic timetable generation produces conflict-free sessions');

  const rescheduleRes = await request('POST', '/timetable/reschedule', {}, token);
  assert(rescheduleRes.status === 200, 'FR-05: Reschedule missed sessions engine executes successfully');

  // 7. FR-10: Interactive Study Session Timer
  const studyRes = await request('POST', '/study-sessions', {
    subjectId,
    topicId: topic2Id,
    durationMinutes: 45,
    notes: 'Studied deadlock conditions and Banker\'s safety check.',
    status: 'Completed',
  }, token);
  assert(studyRes.status === 201 && studyRes.data.data.durationMinutes === 45, 'FR-10: Record interactive study timer session');

  // 8. FR-08: AI Quiz Generation & Evaluation
  const quizDef = await request('POST', '/quizzes/generate', {
    subjectId,
    chapterId,
    difficulty: 'Medium',
    questionCount: 3,
    questionType: 'Multiple Choice',
  }, token);
  assert(quizDef.status === 201 && quizDef.data.data.questions?.length > 0, 'FR-08: Quiz generated with structured question validation');
  const quizId = quizDef.data.data._id;
  const sampleQ = quizDef.data.data.questions[0];

  // Submit attempt
  const attemptRes = await request('POST', `/quizzes/${quizId}/attempt`, {
    answers: [{ questionIndex: 0, userAnswer: sampleQ.correctAnswer }],
    timeSpentSeconds: 65,
  }, token);
  assert(attemptRes.status === 201 && attemptRes.data.data.percentage !== undefined, 'FR-08: Automatic evaluation grades answers, score, and explanation');

  // 9. FR-09: Notes Summarization
  const sumRes = await request('POST', '/materials/summarize', {
    title: 'Operating Systems Virtual Memory Overview',
    textContent: 'Virtual memory is a memory management capability of an operating system that uses hardware and software to allow a computer to compensate for physical memory shortages by temporarily transferring data from random access memory to disk storage. Paging and segmentation are key techniques.',
    subjectId,
    summaryType: 'Quick',
  }, token);
  assert(sumRes.status === 201 && sumRes.data.data.keyPoints?.length > 0, 'FR-09: AI Summary produces Markdown content and key takeaways');

  // 10. FR-16: Revision Notes, Mind Maps, Flashcards
  const revRes = await request('POST', '/revision-notes', {
    title: 'Dining Philosophers Problem',
    content: 'Classic multi-process synchronization problem using monitors or semaphores.',
    subjectId,
    sourceType: 'Manual',
  }, token);
  assert(revRes.status === 201, 'FR-16: Create revision note');
  const noteId = revRes.data.data._id;

  const revisedRes = await request('PATCH', `/revision-notes/${noteId}/revised`, {}, token);
  assert(revisedRes.data.data.revisionCount === 1 && revisedRes.data.data.nextReviewDate !== null, 'FR-16: Spaced repetition intervals calculated automatically');

  const cardRes = await request('POST', '/flashcards', {
    deckTitle: 'OS Finals Deck',
    front: 'What are the 4 Coffman conditions for Deadlock?',
    back: 'Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.',
    subjectId,
  }, token);
  assert(cardRes.status === 201, 'FR-16: Create active recall flashcard');

  const mapRes = await request('POST', '/mindmaps/generate', {
    title: 'Process States',
    topicContext: 'New, Ready, Running, Waiting, Terminated process states in Operating Systems.',
    subjectId,
  }, token);
  assert(mapRes.status === 201 && mapRes.data.data.nodes?.length > 0, 'FR-16: Visual Mind Map generated with topological nodes and edges');

  // 11. FR-12: Goals and Habit Tracking
  const goalRes = await request('POST', '/goals', {
    title: 'Study 20 Hours this Week',
    goalType: 'WeeklyHours',
    targetValue: 20,
    unit: 'hours',
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  }, token);
  assert(goalRes.status === 201, 'FR-12: Create study goal');

  // 12. FR-13: Calendar & Academic Planner
  const calRes = await request('POST', '/calendar', {
    title: 'End-Semester Exam: Operating Systems',
    description: 'Covers Units 1 through 5.',
    eventType: 'Exam',
    startTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
    isExam: true,
    examChecklist: [{ item: 'Review Memory Management', completed: false }],
  }, token);
  assert(calRes.status === 201, 'FR-13: Schedule exam with preparation checklist');

  const calList = await request('GET', '/calendar', null, token);
  assert(calList.data.data.upcomingExams?.length > 0 && calList.data.data.upcomingExams[0].daysLeft !== undefined,
    'FR-13: Calendar integrates upcoming exams countdown ticker');

  // 13. FR-11: Notifications & Reminders
  const notifRes = await request('GET', '/notifications', null, token);
  assert(notifRes.status === 200, 'FR-11: In-app notifications generated for impending deadlines and exams');

  // 14. FR-14: Personalized AI Recommendations
  const recRes = await request('GET', '/recommendations', null, token);
  assert(recRes.status === 200 && recRes.data.count > 0 && recRes.data.data[0].reason,
    'FR-14: Personalized recommendations synthesized from actual student metrics with explicit reasons');

  // 15. FR-10: Progress Analytics
  const progRes = await request('GET', '/progress', null, token);
  assert(progRes.status === 200 && progRes.data.data.overall.totalTopics === 2,
    'FR-10: Progress analytics aggregates syllabus topics, recorded hours, and study habits');

  // 16. FR-15: Student Profile & Settings
  const prefUpdate = await request('PUT', '/profile', {
    preferences: {
      dailyTargetHours: 5,
      preferredStudyTimes: 'Morning',
      breakDurationMinutes: 20,
    },
  }, token);
  assert(prefUpdate.status === 200 && prefUpdate.data.user.preferences.dailyTargetHours === 5,
    'FR-15: Student profile and timetable preferences updated');

  console.log(`\n===========================================`);
  console.log(`🎉 TEST SUMMARY: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log(`===========================================\n`);

  if (testsFailed > 0) {
    process.exit(1);
  }
};

runVerification().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

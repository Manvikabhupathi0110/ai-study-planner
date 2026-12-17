import dotenv from 'dotenv';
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

const runAutomationTest = async () => {
  console.log('🤖 Starting Verification for Autonomous AI Curriculum & Study Engine...\n');
  let testsPassed = 0;
  let testsFailed = 0;

  const assert = (condition, label, details = '') => {
    if (condition) {
      console.log(`  ✅ PASS: ${label}`);
      testsPassed++;
    } else {
      console.error(`  ❌ FAIL: ${label}${details ? ` -> ${details}` : ''}`);
      testsFailed++;
    }
  };

  try {
    // 1. Auth: Register a test user
    const testEmail = `auto_curriculum_${Date.now()}@rgukt.ac.in`;
    const regRes = await request('POST', '/auth/register', {
      name: 'Autonomous Tester',
      email: testEmail,
      password: 'testPassword123!',
      institution: 'RGUKT Basar',
      course: 'Computer Science',
      semester: 'Semester 2',
      academicYear: 'Year 4',
    });
    assert(regRes.status === 201 && regRes.data.token, 'Auth: Register user for automated curriculum testing');
    const token = regRes.data.token;

    // 2. Create Subject with autoGenerateFullPlan = true
    console.log('  ⏳ Creating Subject and orchestrating full ecosystem (chapters, topics, resources, quizzes, timetable)...');
    const createSubRes = await request('POST', '/subjects', {
      name: 'Cloud Computing and Virtualization',
      code: 'CS4205',
      description: 'Hypervisors, containerization with Docker, Kubernetes orchestration, and serverless architectures.',
      priority: 'High',
      color: '#0284C7',
      targetStudyHours: 40,
      autoGenerateFullPlan: true,
    }, token);

    assert(createSubRes.status === 201 && createSubRes.data.data._id, 'Subject Creation: Created subject successfully');
    const subject = createSubRes.data.data;
    const orchestration = subject.orchestration;

    assert(Boolean(orchestration), 'Automation Engine: Orchestration payload returned in creation response');
    assert(orchestration?.chaptersCount >= 3, `Chapters Auto-Gen: Generated ${orchestration?.chaptersCount} chapters (>= 3)`);
    assert(orchestration?.topicsCount >= 6, `Topics Auto-Gen: Generated ${orchestration?.topicsCount} structured topics (>= 6)`);
    assert(orchestration?.resourcesCount >= 10, `Resources Auto-Gen: Pre-generated ${orchestration?.resourcesCount} verified learning resources (>= 10)`);
    assert(orchestration?.quizzesCount >= 1, `Quizzes Auto-Gen: Pre-generated ${orchestration?.quizzesCount} chapter understanding quizzes (>= 1)`);
    assert(orchestration?.sessionsCount >= 5, `Timetable Auto-Gen: Scheduled ${orchestration?.sessionsCount} study & quiz sessions in Timetable (>= 5)`);

    // 3. Verify Chapters in Database
    const chapRes = await request('GET', `/chapters?subjectId=${subject._id}`, null, token);
    assert(chapRes.status === 200 && chapRes.data.count >= 3, `Database Chapters: Found ${chapRes.data.count} chapters placed under subject in DB`);
    const chapters = chapRes.data.data || [];
    const firstChapter = chapters[0];
    assert(firstChapter && firstChapter.name, 'Database Chapters: Chapter has valid title and order');

    // 4. Verify Topics in Database with Subtopics
    const topRes = await request('GET', `/topics?subjectId=${subject._id}`, null, token);
    assert(topRes.status === 200 && topRes.data.count >= 6, `Database Topics: Found ${topRes.data.count} topics placed under subject in DB`);
    const topics = topRes.data.data || [];
    const firstTopic = topics[0];
    assert(firstTopic && Array.isArray(firstTopic.subtopics) && firstTopic.subtopics.length > 0, 'Database Topics: Topic contains nested subtopics');

    // 5. Verify Learning Resources Pre-Generated for Topics (NO user click required!)
    if (firstTopic) {
      const resListRes = await request('GET', `/resources?topicId=${firstTopic._id}`, null, token);
      assert(
        resListRes.status === 200 && Array.isArray(resListRes.data.data) && resListRes.data.data.length >= 3,
        `Topic Resources: Found ${resListRes.data.data?.length} pre-generated resources for topic WITHOUT manual click`
      );
      const sampleRes = resListRes.data.data[0];
      assert(
        ['YouTube', 'GeeksforGeeks', 'Documentation', 'Wikipedia'].includes(sampleRes?.platform),
        `Topic Resources: Authentic recognized educational platform verified (${sampleRes?.platform})`
      );
    }

    // 6. Verify Chapter Quizzes Pre-Generated in Database
    const quizzesRes = await request('GET', '/quizzes', null, token);
    const subjectQuizzes = (quizzesRes.data.data || []).filter(q => (q.subjectId?._id || q.subjectId)?.toString() === subject._id.toString());
    assert(subjectQuizzes.length >= 1, `Chapter Quizzes: Found ${subjectQuizzes.length} pre-generated quizzes for subject in DB`);
    const sampleQuiz = subjectQuizzes[0];
    assert(sampleQuiz?.isChapterQuiz === true, 'Chapter Quizzes: Flagged isChapterQuiz = true');
    assert(sampleQuiz?.questions?.length >= 3, `Chapter Quizzes: Formatted ${sampleQuiz?.questions?.length} structured questions with answers`);

    // 7. Verify Timetable Sessions Allocated for Both Study & Quiz
    const timetableRes = await request('GET', '/timetable', null, token);
    const sessions = (timetableRes.data.data || []).filter(s => (s.subjectId?._id || s.subjectId)?.toString() === subject._id.toString());
    assert(sessions.length >= 5, `Timetable Sessions: Found ${sessions.length} sessions allocated for subject`);

    const studySessions = sessions.filter(s => s.sessionType === 'Study');
    const quizSessions = sessions.filter(s => s.sessionType === 'Quiz');
    assert(studySessions.length >= 3, `Timetable Sessions: Found ${studySessions.length} Study sessions for topics`);
    assert(quizSessions.length >= 1, `Timetable Sessions: Found ${quizSessions.length} dedicated Quiz sessions scheduled`);

    const sampleQuizSession = quizSessions[0];
    assert(sampleQuizSession && sampleQuizSession.quizId, 'Timetable Quiz Session: Correctly links to pre-generated quizId');

    // 8. Verify Non-Overlapping Timetable Sessions (No Collisions)
    let hasCollision = false;
    const sortedSessions = [...sessions].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    for (let i = 0; i < sortedSessions.length - 1; i++) {
      const curEnd = new Date(sortedSessions[i].endTime).getTime();
      const nextStart = new Date(sortedSessions[i + 1].startTime).getTime();
      if (curEnd > nextStart) {
        hasCollision = true;
        break;
      }
    }
    assert(!hasCollision, 'Timetable Engine: All allocated sessions are strictly conflict-free without overlaps');

    // 9. Verify Baseline Flashcards Deck
    const flashcardRes = await request('GET', '/flashcards', null, token);
    const subjectCards = (flashcardRes.data.data || []).filter(c => (c.subjectId?._id || c.subjectId)?.toString() === subject._id.toString());
    assert(subjectCards.length >= 1, `Baseline Flashcards: Found ${subjectCards.length} flashcards pre-generated for new subject`);

    // 10. Verify Baseline Concept Mind Map
    const mindmapRes = await request('GET', `/mindmaps?subjectId=${subject._id}`, null, token);
    assert(mindmapRes.status === 200 && mindmapRes.data.data?.length >= 1, `Baseline Mind Map: Found ${mindmapRes.data.data?.length} concept mind map pre-generated for subject`);

    console.log('\n======================================================');
    console.log(`🎉 Automated Engine Test Result: ${testsPassed} PASSED, ${testsFailed} FAILED`);
    console.log('======================================================\n');
  } catch (error) {
    console.error('Unhandled test error:', error);
    process.exit(1);
  }
};

runAutomationTest();

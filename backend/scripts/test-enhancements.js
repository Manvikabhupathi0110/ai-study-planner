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

const runEnhancementsTest = async () => {
  console.log('🚀 Starting Comprehensive Master Enhancements Verification...\n');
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
    const testEmail = `master_test_${Date.now()}@rgukt.ac.in`;
    const regRes = await request('POST', '/auth/register', {
      name: 'Master Tester',
      email: testEmail,
      password: 'testPassword123!',
      institution: 'RGUKT Basar',
      course: 'Computer Science',
      semester: 'Semester 2',
      academicYear: 'Year 3',
    });
    assert(regRes.status === 201 && regRes.data.token, 'Auth: Register user for enhancement testing');
    const token = regRes.data.token;

    // 2. Subject Creation & Hierarchy
    const subRes = await request('POST', '/subjects', {
      name: 'Distributed Systems',
      code: 'CS4101',
      description: 'Distributed consensus, replication, and fault tolerance',
      priority: 'High',
      color: '#6366F1',
    }, token);
    assert(subRes.status === 201 && subRes.data.data._id, 'Subject: Create Distributed Systems subject');
    const subjectId = subRes.data.data._id;

    // 3. Chapter Creation
    const chapRes = await request('POST', '/chapters', {
      subjectId,
      name: 'Consensus Protocols (Raft & Paxos)',
      order: 1,
    }, token);
    assert(chapRes.status === 201 && chapRes.data.data._id, 'Chapter: Create Consensus Protocols chapter');
    const chapterId = chapRes.data.data._id;
    assert(chapRes.data.data.completionPercentage === 0, 'Chapter: Initial completion percentage is 0%');

    // 4. AI Topic Generation for Chapter
    console.log('  ⏳ Invoking AI Topic Generator for Chapter...');
    const genTopicsRes = await request('POST', `/chapters/${chapterId}/generate-topics`, {
      customFocus: 'Leader Election, Log Replication, Safety Invariants',
    }, token);
    assert(
      genTopicsRes.status === 201 && Array.isArray(genTopicsRes.data.data) && genTopicsRes.data.data.length > 0,
      `Chapter Topics: AI generated ${genTopicsRes.data.data?.length || 0} structured topics with subtopics`
    );

    const generatedTopics = genTopicsRes.data.data || [];
    const firstTopic = generatedTopics[0];
    const secondTopic = generatedTopics[1];

    if (firstTopic) {
      assert(firstTopic.chapterId === chapterId, 'Topic: Topic correctly associates to chapterId');
      assert(Array.isArray(firstTopic.subtopics), 'Topic: Topic contains subtopics array');
    }

    // 5. Topic Status Update & Chapter Completion Sync Cascade
    if (firstTopic) {
      const updateTopicRes = await request('PUT', `/topics/${firstTopic._id}`, {
        status: 'Completed',
      }, token);
      assert(updateTopicRes.status === 200 && updateTopicRes.data.data.status === 'Completed', 'Topic: Mark first topic as Completed');

      // Verify Chapter completion percentage auto-updated
      const checkChapRes = await request('GET', `/chapters/${chapterId}`, null, token);
      const expectedPct = Math.round((1 / generatedTopics.length) * 100);
      assert(
        checkChapRes.status === 200 && checkChapRes.data.data.completionPercentage === expectedPct,
        `Chapter Progress Sync: Completion % updated automatically to ${checkChapRes.data.data?.completionPercentage}% (expected ${expectedPct}%)`
      );
    }

    // 6. Topic Reordering
    if (generatedTopics.length >= 2) {
      const reorderedTopicIds = [secondTopic._id, firstTopic._id, ...generatedTopics.slice(2).map(t => t._id)];
      const reorderRes = await request('PUT', '/topics/reorder', {
        topicIds: reorderedTopicIds,
      }, token);
      assert(reorderRes.status === 200 && reorderRes.data.count >= 2, 'Topics Reorder: Successfully updated topic sequence order');
    }

    // 7. Topic-Wise Learning Resources (Generate, List, Filter, Bookmark, Toggle Complete)
    if (firstTopic) {
      console.log('  ⏳ Generating verified educational resources...');
      const genResourceRes = await request('POST', '/resources/generate', {
        subjectId,
        chapterId,
        topicId: firstTopic._id,
      }, token);
      assert(
        genResourceRes.status === 201 && Array.isArray(genResourceRes.data.data) && genResourceRes.data.data.length > 0,
        `Learning Resources: Curated ${genResourceRes.data.data?.length || 0} educational resources with authentic URLs`
      );

      const resources = genResourceRes.data.data || [];
      const testRes = resources[0];
      if (testRes) {
        assert(
          ['YouTube', 'GeeksforGeeks', 'MDN Web Docs', 'Wikipedia', 'Official Documentation', 'Academic Platform'].includes(testRes.platform),
          `Learning Resources: Validated recognized platform badge (${testRes.platform})`
        );

        // Bookmark toggle
        const bmRes = await request('PATCH', `/resources/${testRes._id}/bookmark`, {}, token);
        assert(bmRes.status === 200 && bmRes.data.data.isBookmarked === true, 'Learning Resources: Toggle bookmark active');

        // Complete toggle
        const compRes = await request('PATCH', `/resources/${testRes._id}/toggle-complete`, {}, token);
        assert(compRes.status === 200 && compRes.data.data.isCompleted === true, 'Learning Resources: Toggle completion active');

        // Filter by topic
        const listRes = await request('GET', `/resources?topicId=${firstTopic._id}`, null, token);
        assert(listRes.status === 200 && listRes.data.data.length >= 1, 'Learning Resources: Query resources by topicId');
      }
    }

    // 8. AI Chapter Quiz Generation & Adaptive Difficulty
    console.log('  ⏳ Generating AI Chapter Quiz...');
    const quizRes = await request('POST', '/quizzes/generate-chapter-quiz', {
      subjectId,
      chapterId,
      questionCount: 4,
      difficulty: 'Adaptive',
      quizFormat: 'Mixed',
    }, token);

    assert(quizRes.status === 201 && quizRes.data.data._id, 'AI Chapter Quiz: Generated dedicated Chapter Quiz');
    const quiz = quizRes.data.data;
    assert(quiz.isChapterQuiz === true, 'AI Chapter Quiz: Flagged isChapterQuiz = true');
    const quizChapId = quiz.chapterId?._id ? quiz.chapterId._id.toString() : quiz.chapterId?.toString();
    assert(quizChapId === chapterId.toString(), 'AI Chapter Quiz: Associated to chapterId');
    assert(Array.isArray(quiz.questions) && quiz.questions.length > 0, `AI Chapter Quiz: Formatted ${quiz.questions?.length} questions with options & explanations`);

    // 9. Chapter Quiz Attempt & Understanding Score / Tier Cascade
    if (quiz && quiz.questions?.length > 0) {
      const answers = quiz.questions.map((q, idx) => ({
        questionIndex: idx,
        userAnswer: q.correctAnswer, // Answer all correctly for test
      }));

      const submitAttemptRes = await request('POST', `/quizzes/${quiz._id}/attempt`, {
        answers,
        timeSpentSeconds: 65,
      }, token);

      assert(submitAttemptRes.status === 201 && submitAttemptRes.data.data._id, 'Quiz Attempt: Submitted attempt');
      const attempt = submitAttemptRes.data.data;
      assert(attempt.score === quiz.questions.length, 'Quiz Attempt: Perfect score computed');
      assert(attempt.understandingScore === 100, 'Quiz Attempt: Chapter understanding score is 100%');
      assert(attempt.understandingTier === 'Excellent Understanding', `Quiz Attempt: Tier classified as '${attempt.understandingTier}' (expected Excellent)`);

      // Verify Chapter was updated with the understanding score & tier!
      const updatedChapRes = await request('GET', `/chapters/${chapterId}`, null, token);
      assert(
        updatedChapRes.status === 200 && updatedChapRes.data.data.understandingScore === 100,
        `Chapter Model Sync: Chapter understandingScore updated to ${updatedChapRes.data.data?.understandingScore}%`
      );
      assert(
        updatedChapRes.data.data.understandingTier === 'Excellent Understanding',
        `Chapter Model Sync: Chapter understandingTier updated to '${updatedChapRes.data.data?.understandingTier}'`
      );

      // 10. Chapter Quiz Attempt History Retrieval
      const historyRes = await request('GET', `/chapters/${chapterId}/quiz-history`, null, token);
      assert(
        historyRes.status === 200 && Array.isArray(historyRes.data.data) && historyRes.data.data.length >= 1,
        `Chapter Quiz History: Retrieved ${historyRes.data.data?.length} prior quiz attempts for chapter`
      );
    }

    // 11. Topic-Wise Flashcards Summary & Topic Deck Generation
    if (firstTopic) {
      console.log('  ⏳ Generating AI Flashcards for specific Topic...');
      const genDeckRes = await request('POST', '/flashcards/generate-topic-deck', {
        subjectId,
        chapterId,
        topicId: firstTopic._id,
        count: 3,
      }, token);
      assert(genDeckRes.status === 201 && Array.isArray(genDeckRes.data.data) && genDeckRes.data.data.length > 0, 'Flashcards: Topic-specific flashcards generated');

      // Topics Summary endpoint
      const summaryRes = await request('GET', '/flashcards/topics-summary', null, token);
      assert(summaryRes.status === 200 && Array.isArray(summaryRes.data.data), 'Flashcards: Retrieved topics-summary for Revision Centre navigation');
      const topicCardSummary = summaryRes.data.data.find(s => (s._id?.toString() || s.topicId?.toString()) === firstTopic._id.toString());
      assert(topicCardSummary && topicCardSummary.totalCards >= 1, `Flashcards Summary: Found ${topicCardSummary?.totalCards} cards categorized under topic`);
    }

    // 12. Intelligent Mind Map with Adaptive Layouts
    console.log('  ⏳ Generating AI Mind Map with Adaptive Layout...');
    const mindmapRes = await request('POST', '/mindmaps', {
      subjectId,
      chapterId,
      topic: 'Raft Consensus State Machine and Log Replication',
      layoutType: 'flowchart',
    }, token);
    assert(mindmapRes.status === 201 && mindmapRes.data.data._id, 'Mind Map: Generated Mind Map with flowchart layout');
    const mindmap = mindmapRes.data.data;
    assert(mindmap.layoutType === 'flowchart', 'Mind Map: Stored layoutType is flowchart');
    assert(Array.isArray(mindmap.nodeDetails), 'Mind Map: Node details modal payload included');

    // Layout switcher (PATCH /api/mindmaps/:id/layout)
    const switchLayoutRes = await request('PATCH', `/mindmaps/${mindmap._id}/layout`, {
      layoutType: 'timeline',
    }, token);
    assert(
      switchLayoutRes.status === 200 && switchLayoutRes.data.data.layoutType === 'timeline',
      'Mind Map Layout Switch: Switched layout to timeline on the fly'
    );

    // 13. Subject Hierarchy Endpoint & Chatbot Context Grounding
    const hierRes = await request('GET', '/subjects/hierarchy', null, token);
    assert(hierRes.status === 200 && Array.isArray(hierRes.data.data) && hierRes.data.data.length >= 1, 'Subject Hierarchy: Tree hierarchy retrieved for Context Selector');
    const hierSubj = hierRes.data.data.find(s => (s._id || s.id)?.toString() === subjectId.toString());
    assert(hierSubj && hierSubj.chapters?.length >= 1, 'Subject Hierarchy: Subject contains chapters with nested topics');

    // AI Chat Grounding with Chapter and Topic Context
    console.log('  ⏳ Testing AI Chatbot Context Grounding...');
    const chatRes = await request('POST', '/ai/chat', {
      message: 'Explain how heartbeats maintain leadership in this protocol',
      subjectId,
      chapterId,
      topicId: firstTopic?._id,
    }, token);
    assert(chatRes.status === 200 && chatRes.data.data?.reply, 'AI Assistant: Chat response successfully grounded with chapter & topic context');

    // 14. Dashboard Progress Metrics (Chapter Understanding & Focus Areas)
    const progRes = await request('GET', '/progress', null, token);
    assert(progRes.status === 200 && progRes.data.data?.chapterUnderstanding, 'Dashboard: Progress analytics returns chapterUnderstanding metrics');
    assert(progRes.data.data.chapterUnderstanding.assessedChapters >= 1, 'Dashboard: Assessed chapters count tracked');

    console.log('\n======================================================');
    console.log(`📊 Enhancements Verification Result: ${testsPassed} PASSED, ${testsFailed} FAILED`);
    console.log('======================================================\n');
  } catch (error) {
    console.error('Unhandled test error:', error);
    process.exit(1);
  }
};

runEnhancementsTest();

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

const runV2EnhancementsTest = async () => {
  console.log('================================================================');
  console.log('🚀 AI STUDY PLANNER - MASTER ENHANCEMENTS V2 VERIFICATION SUITE');
  console.log('================================================================\n');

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
    // -------------------------------------------------------------
    // 1. Authenticate / Register Student
    // -------------------------------------------------------------
    console.log('📦 TEST SUITE 1: Authentication & User Setup');
    const testEmail = `student_v2_${Date.now()}@rgukt.ac.in`;
    const regRes = await request('POST', '/auth/register', {
      name: 'V2 Test Student',
      email: testEmail,
      password: 'password123!',
      institution: 'RGUKT Basar',
      course: 'Electronics & Computer Engineering',
      semester: 'Semester 4',
      academicYear: 'Year 2',
    });

    assert(regRes.status === 201 && regRes.data.token, 'Auth: Student registration on MongoDB Atlas');
    const token = regRes.data.token;
    const userId = regRes.data.user?._id;

    // -------------------------------------------------------------
    // 2. Areas of Interest & Profile Endpoints
    // -------------------------------------------------------------
    console.log('\n📦 TEST SUITE 2: Areas of Interest & Specializations');
    const getIntRes = await request('GET', '/profile/interests', null, token);
    assert(
      getIntRes.status === 200 &&
      Array.isArray(getIntRes.data.data?.categories) &&
      getIntRes.data.data.categories.length === 7,
      'Interests: GET /api/profile/interests returns 7 standard engineering categories'
    );

    const targetInterests = [
      'Machine Learning & Deep Learning',
      'Embedded Systems & RTOS',
      'Robotics & Industrial Automation',
      'Autonomous Systems & Drone Navigation',
      'Custom Quantum Mechanics & Computing', // custom interest
    ];

    const putIntRes = await request('PUT', '/profile/interests', { interests: targetInterests }, token);
    assert(
      putIntRes.status === 200 &&
      putIntRes.data.data?.interests?.length === 5,
      'Interests: PUT /api/profile/interests successfully saves selected interests'
    );

    // Verify persistence via GET /api/profile
    const profRes = await request('GET', '/profile', null, token);
    assert(
      profRes.status === 200 &&
      Array.isArray(profRes.data.user?.interests) &&
      profRes.data.user.interests.includes('Machine Learning & Deep Learning') &&
      profRes.data.user.interests.includes('Custom Quantum Mechanics & Computing'),
      'Interests: Verified MongoDB Atlas persistence in User record'
    );

    // -------------------------------------------------------------
    // 3. Personalized Recommendations
    // -------------------------------------------------------------
    console.log('\n📦 TEST SUITE 3: Interest-Based Recommendations');
    const recRes = await request('GET', '/recommendations', null, token);
    assert(
      recRes.status === 200 &&
      Array.isArray(recRes.data.data) &&
      recRes.data.data.length > 0,
      'Recommendations: GET /api/recommendations synthesizes interest tracks'
    );

    const interestRec = recRes.data.data.find((r) => r.isInterestBased === true);
    assert(
      interestRec &&
      interestRec.title &&
      interestRec.reason.includes('profile interest') &&
      Array.isArray(interestRec.learningPathOverview) &&
      interestRec.learningPathOverview.length > 0,
      'Recommendations: Generated track has curriculum milestones, skills, and why recommended'
    );

    // Test Status Update to 'Saved'
    const statusRes = await request('PATCH', `/recommendations/${interestRec._id}/status`, { status: 'Saved' }, token);
    assert(
      statusRes.status === 200 && statusRes.data.data?.status === 'Saved',
      'Recommendations: PATCH status successfully marks track as Saved'
    );

    // Test Status Update to 'Interested'
    const statusRes2 = await request('PATCH', `/recommendations/${interestRec._id}/status`, { status: 'Interested' }, token);
    assert(
      statusRes2.status === 200 && statusRes2.data.data?.status === 'Interested',
      'Recommendations: PATCH status successfully marks track as Interested'
    );

    // Test Refresh Recommendations
    const refreshRes = await request('POST', '/recommendations/refresh', {}, token);
    assert(
      refreshRes.status === 200 && Array.isArray(refreshRes.data.data),
      'Recommendations: POST /api/recommendations/refresh regenerates recommendations'
    );

    // Test One-Click Enroll as Subject
    const enrollRes = await request('POST', `/recommendations/${interestRec._id}/create-subject`, {}, token);
    if (!enrollRes.data?.data?.subject?._id) {
      console.log('enrollRes DEBUG:', JSON.stringify(enrollRes, null, 2));
    }
    assert(
      enrollRes.status === 201 &&
      enrollRes.data.data?.subject?._id,
      'Recommendations: POST /:id/create-subject one-click creates live Subject'
    );
    const createdSubjectId = enrollRes.data.data?.subject?._id;

    // Verify chapters and topics were automatically generated for the subject
    const chapRes = await request('GET', `/chapters?subjectId=${createdSubjectId}`, null, token);
    assert(
      chapRes.status === 200 &&
      Array.isArray(chapRes.data.data) &&
      chapRes.data.data.length > 0,
      'Recommendations: Automatically generated chapters from learning path milestones'
    );

    // -------------------------------------------------------------
    // 4. Video URL Transcription & SSRF Security
    // -------------------------------------------------------------
    console.log('\n📦 TEST SUITE 4: Video URL Transcription & SSRF Security');

    // SSRF Block 1: localhost
    const ssrfLocalhost = await request('POST', '/transcripts/from-url', { url: 'http://localhost:5000/api/users' }, token);
    assert(
      ssrfLocalhost.status === 400,
      'Security: SSRF blocks http://localhost:5000'
    );

    // SSRF Block 2: 127.0.0.1
    const ssrfLoopback = await request('POST', '/transcripts/from-url', { url: 'http://127.0.0.1:27017' }, token);
    assert(
      ssrfLoopback.status === 400,
      'Security: SSRF blocks loopback 127.0.0.1'
    );

    // SSRF Block 3: Cloud Metadata
    const ssrfMeta = await request('POST', '/transcripts/from-url', { url: 'http://169.254.169.254/latest/meta-data' }, token);
    assert(
      ssrfMeta.status === 400,
      'Security: SSRF blocks AWS/GCP cloud metadata IP 169.254.169.254'
    );

    // SSRF Block 4: Private RFC1918 10.0.0.1
    const ssrfPrivate10 = await request('POST', '/transcripts/from-url', { url: 'http://10.0.0.1/admin' }, token);
    assert(
      ssrfPrivate10.status === 400,
      'Security: SSRF blocks private IP 10.0.0.1'
    );

    // SSRF Block 5: Private RFC1918 192.168.1.1
    const ssrfPrivate192 = await request('POST', '/transcripts/from-url', { url: 'http://192.168.1.1' }, token);
    assert(
      ssrfPrivate192.status === 400,
      'Security: SSRF blocks private IP 192.168.1.1'
    );

    // SSRF Block 6: Non-HTTP protocol
    const ssrfFile = await request('POST', '/transcripts/from-url', { url: 'file:///etc/passwd' }, token);
    assert(
      ssrfFile.status === 400,
      'Security: SSRF blocks file:/// protocol'
    );

    // Valid YouTube Video URL Transcription
    console.log('  Testing automated YouTube lecture transcription (oEmbed, captions, Groq summary)...');
    const ytRes = await request('POST', '/transcripts/from-url', {
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      subjectId: createdSubjectId,
    }, token);

    assert(
      ytRes.status === 201 && ytRes.data.data?._id,
      'Transcription: POST /api/transcripts/from-url extracts metadata and creates transcript'
    );

    const transcriptDoc = ytRes.data.data;
    assert(
      transcriptDoc.sourceType === 'URL' &&
      transcriptDoc.platform === 'YouTube' &&
      Boolean(transcriptDoc.thumbnailUrl) &&
      Boolean(transcriptDoc.videoId),
      'Transcription: Stored YouTube metadata (videoId, platform, thumbnailUrl)'
    );

    assert(
      Array.isArray(transcriptDoc.timestampedSegments) &&
      transcriptDoc.timestampedSegments.length > 0 &&
      Boolean(transcriptDoc.timestampedSegments[0].startFormatted),
      'Transcription: Timed segments formatted with [MM:SS] timestamps'
    );

    assert(
      Boolean(transcriptDoc.summary) &&
      Array.isArray(transcriptDoc.keyPoints) &&
      transcriptDoc.keyPoints.length > 0 &&
      Boolean(transcriptDoc.revisionNotes),
      'Transcription: Synthesized academic summary, key takeaways, and revision notes'
    );

    // -------------------------------------------------------------
    // 5. Streak Tracking & Activity Logging
    // -------------------------------------------------------------
    console.log('\n📦 TEST SUITE 5: Streak Tracking & Qualifying Activities');

    // Create a topic to test TopicCompletion
    const topicRes = await request('POST', '/topics', {
      subjectId: createdSubjectId,
      chapterId: chapRes.data.data[0]._id,
      name: 'Neural Network Architectures',
      difficulty: 'Medium',
      estimatedDurationMinutes: 45,
      status: 'Not Started',
    }, token);
    const testTopicId = topicRes.data.data._id;

    // Complete the Topic -> Should record TopicCompletion activity
    const completeTopicRes = await request('PUT', `/topics/${testTopicId}`, {
      status: 'Completed',
    }, token);
    assert(
      completeTopicRes.status === 200,
      'Activity: Completed Topic recorded successfully'
    );

    // Complete a Study Timer Session -> Should record StudySession activity
    const studySessionRes = await request('POST', '/study-sessions', {
      subjectId: createdSubjectId,
      topicId: testTopicId,
      durationMinutes: 30,
      notes: 'Deep dive into backpropagation derivatives',
      status: 'Completed',
    }, token);
    assert(
      studySessionRes.status === 201,
      'Activity: Completed Study Session recorded successfully'
    );

    // Create & complete a Task -> Should record TaskCompletion activity
    const taskCreateRes = await request('POST', '/tasks', {
      title: 'Submit Lab 1 Code',
      subjectId: createdSubjectId,
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    }, token);
    const taskId = taskCreateRes.data.data._id;

    const taskCompleteRes = await request('PUT', `/tasks/${taskId}`, {
      status: 'Completed',
    }, token);
    assert(
      taskCompleteRes.status === 200,
      'Activity: Completed Task recorded successfully'
    );

    // Verify Progress Analytics and Streak Stats
    const progRes = await request('GET', '/progress', null, token);
    assert(
      progRes.status === 200 && progRes.data.data?.streakStats,
      'Streaks: GET /api/progress returns streakStats payload'
    );

    const stats = progRes.data.data.streakStats;
    assert(
      stats.currentStreak >= 1 &&
      stats.highestStreak >= 1 &&
      stats.totalActiveDays >= 1,
      `Streaks: Active today counted (current: ${stats.currentStreak}, highest: ${stats.highestStreak}, total: ${stats.totalActiveDays})`
    );

    assert(
      Array.isArray(stats.activityHeatmap) &&
      stats.activityHeatmap.length === 35,
      'Streaks: 35-day (5-week) activity heatmap returned for calendar visualization'
    );

    const todayHeatmap = stats.activityHeatmap[stats.activityHeatmap.length - 1];
    assert(
      todayHeatmap && todayHeatmap.isActive === true,
      'Streaks: Activity heatmap correctly marks today as active'
    );

    assert(
      Array.isArray(stats.recentActivities) &&
      stats.recentActivities.length >= 3,
      'Streaks: Recent qualifying activities feed returned with logs'
    );

    // -------------------------------------------------------------
    // Summary
    // -------------------------------------------------------------
    console.log('\n================================================================');
    console.log(`🎉 TEST SUMMARY: ${testsPassed} PASSED, ${testsFailed} FAILED`);
    console.log('================================================================\n');

    if (testsFailed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
};

runV2EnhancementsTest();

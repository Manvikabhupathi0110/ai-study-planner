import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

import { connectDB } from '../src/config/db.js';
import * as groqService from '../src/services/ai/groqService.js';
import * as geminiService from '../src/services/ai/geminiService.js';
import { generateCompletion, generateJSON, getProviderStatus } from '../src/services/ai/aiProviderManager.js';
import { isAuthenticationError, isFallbackEligible } from '../src/services/ai/aiFallbackHandler.js';
import AIUsageLog from '../src/models/AIUsageLog.js';

import { askStudyAssistant } from '../src/services/aiStudyAssistantService.js';
import { generateQuizQuestions } from '../src/services/aiQuizService.js';
import { summarizeAcademicText } from '../src/services/aiSummaryService.js';
import { generateMindMapData } from '../src/services/aiMindMapService.js';
import { generateRevisionNotesAndCards } from '../src/services/aiRevisionService.js';

const runProviderTests = async () => {
  console.log('🧪 Starting Comprehensive AI Provider & Fallback Test Suite (Tests 1 - 7)...\n');

  await connectDB();

  let passed = 0;
  let failed = 0;

  const assert = (condition, label, details = '') => {
    if (condition) {
      console.log(`  ✅ PASS: ${label}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${label} ${details ? `(${details})` : ''}`);
      failed++;
    }
  };

  // ----------------------------------------------------
  // TEST 1: Normal Groq Operation
  // ----------------------------------------------------
  console.log('\n[Scenario 1] Testing Normal Groq Operation...');
  try {
    const res1 = await generateCompletion({
      messages: [
        { role: 'system', content: 'You are a test assistant. Keep response under 5 words.' },
        { role: 'user', content: 'Say operational' },
      ],
      temperature: 0.2,
      feature: 'test_groq_normal',
    });

    assert(res1.provider === 'groq', 'Test 1: Request routed to Groq as primary provider');
    assert(res1.fallbackUsed === false, 'Test 1: Fallback was not triggered under normal conditions');
    assert(res1.content && res1.content.length > 0, `Test 1: Valid completion received from Groq ("${res1.content.trim()}")`);
    assert(res1.totalTokens > 0, `Test 1: Token usage counted (${res1.totalTokens} total tokens)`);

    // Verify AIUsageLog persisted to MongoDB
    const log1 = await AIUsageLog.findOne({ feature: 'test_groq_normal' }).sort({ createdAt: -1 });
    assert(log1 && log1.provider === 'groq' && log1.status === 'success', 'Test 1: Usage log saved to MongoDB Atlas');
  } catch (err) {
    assert(false, 'Test 1: Normal Groq operation threw error', err.message);
  }

  // ----------------------------------------------------
  // TEST 2: Groq Rate Limit (HTTP 429) -> Gemini Fallback
  // ----------------------------------------------------
  console.log('\n[Scenario 2] Testing Groq Rate Limit (429) Failover to Gemini...');
  try {
    // Mock Groq returning HTTP 429 RateLimitError
    groqService._setMockChatCompletion(async () => {
      const err = new Error('Rate limit exceeded: 429 Too Many Requests (simulated test)');
      err.status = 429;
      err.code = 'RATE_LIMIT_EXCEEDED';
      throw err;
    });

    const res2 = await generateCompletion({
      messages: [
        { role: 'system', content: 'You are a test assistant. Keep response under 5 words.' },
        { role: 'user', content: 'Say gemini active' },
      ],
      feature: 'test_rate_limit_failover',
    });

    assert(res2.provider === 'gemini', `Test 2: Request failed over to Gemini (provider: ${res2.provider})`);
    assert(res2.fallbackUsed === true, 'Test 2: fallbackUsed flag marked true');
    assert(res2.content && res2.content.length > 0, `Test 2: Gemini delivered completion ("${res2.content.trim().slice(0, 40)}...")`);

    // Verify fallback logged in DB
    const log2 = await AIUsageLog.findOne({ feature: 'test_rate_limit_failover', status: 'fallback' }).sort({ createdAt: -1 });
    assert(log2 && log2.fallbackUsed === true && log2.provider === 'gemini', 'Test 2: Fallback usage logged in MongoDB Atlas');
  } catch (err) {
    assert(false, 'Test 2: Fallover on rate limit threw error', err.message);
  } finally {
    groqService._resetMockChatCompletion();
  }

  // ----------------------------------------------------
  // TEST 3: Groq Temporary Server Failure (503/Timeout) -> Gemini Fallback
  // ----------------------------------------------------
  console.log('\n[Scenario 3] Testing Groq Temporary 503 Server Error -> Gemini Fallback...');
  try {
    groqService._setMockChatCompletion(async () => {
      const err = new Error('Groq upstream service unavailable (simulated 503)');
      err.status = 503;
      err.code = 'SERVICE_UNAVAILABLE';
      throw err;
    });

    const res3 = await generateCompletion({
      messages: [
        { role: 'system', content: 'You are a test assistant.' },
        { role: 'user', content: 'Confirm failover' },
      ],
      feature: 'test_server_error_failover',
    });

    assert(res3.provider === 'gemini', 'Test 3: Groq 503 correctly failed over to Gemini');
    assert(res3.fallbackUsed === true, 'Test 3: Fallback state verified');
    assert(res3.content && res3.content.length > 0, 'Test 3: Gemini response received');
  } catch (err) {
    assert(false, 'Test 3: Server error failover threw error', err.message);
  } finally {
    groqService._resetMockChatCompletion();
  }

  // ----------------------------------------------------
  // TEST 4: Both Providers Unavailable
  // ----------------------------------------------------
  console.log('\n[Scenario 4] Testing Both Providers Unavailable Handling...');
  try {
    groqService._setMockChatCompletion(async () => {
      const err = new Error('Groq unavailable');
      err.status = 503;
      throw err;
    });
    geminiService._setMockChatCompletion(async () => {
      const err = new Error('Gemini unavailable');
      err.status = 503;
      throw err;
    });

    let errorThrown = false;
    let errorStatus = 0;
    try {
      await generateCompletion({
        messages: [{ role: 'user', content: 'ping' }],
        feature: 'test_both_down',
      });
    } catch (e) {
      errorThrown = true;
      errorStatus = e.status;
    }

    assert(errorThrown && errorStatus === 503, 'Test 4: Returned clean 503 when all providers fail without crashing');

    // Test feature service resilience: askStudyAssistant must gracefully fall back to local rule engine
    const resilientReply = await askStudyAssistant({
      message: 'Explain deadlock conditions',
      subjectName: 'Operating Systems',
    });
    assert(
      resilientReply && resilientReply.reply && resilientReply.reply.includes('Academic Insight'),
      'Test 4: Application feature gracefully used local academic fallback without crashing'
    );
  } catch (err) {
    assert(false, 'Test 4: Unexpected error during both unavailable test', err.message);
  } finally {
    groqService._resetMockChatCompletion();
    geminiService._resetMockChatCompletion();
  }

  // ----------------------------------------------------
  // TEST 5: Invalid Credentials Handling (401/403)
  // ----------------------------------------------------
  console.log('\n[Scenario 5] Testing Invalid Credentials & Authentication Errors...');
  try {
    const authError = new Error('Invalid API Key provided: unauthorized (401)');
    authError.status = 401;

    assert(isAuthenticationError(authError) === true, 'Test 5: Detected 401 error as authentication problem');
    assert(isFallbackEligible(authError) === false, 'Test 5: Auth errors correctly blocked from fallback retry loops');

    // Verify ProviderManager rethrows 401 as configuration error
    groqService._setMockChatCompletion(async () => {
      throw authError;
    });

    let caughtConfigErr = false;
    try {
      await generateCompletion({
        messages: [{ role: 'user', content: 'ping' }],
        feature: 'test_auth_error',
      });
    } catch (e) {
      if (e.status === 401 && e.message.includes('Groq Authentication Failed')) {
        caughtConfigErr = true;
      }
    }
    assert(caughtConfigErr === true, 'Test 5: Configuration error immediately reported without retry pollution');
  } catch (err) {
    assert(false, 'Test 5: Unexpected error during auth test', err.message);
  } finally {
    groqService._resetMockChatCompletion();
  }

  // ----------------------------------------------------
  // TEST 6: Existing AI Features Functionality
  // ----------------------------------------------------
  console.log('\n[Scenario 6] Testing Existing Application AI Features with Provider Manager...');
  try {
    // 6.1 Quiz Generation
    const quiz = await generateQuizQuestions({
      subjectName: 'Computer Networks',
      chapterName: 'Transport Layer',
      topicsList: ['TCP vs UDP'],
      difficulty: 'Medium',
      questionCount: 3,
      questionType: 'Multiple Choice',
    });
    assert(quiz.questions && quiz.questions.length >= 3, `Test 6.1: Quiz generation produced ${quiz.questions?.length} valid questions (${quiz.provider || 'primary'})`);

    // 6.2 Text Summarization
    const summary = await summarizeAcademicText({
      title: 'TCP Handshake Protocol',
      text: 'Transmission Control Protocol uses a three-way handshake to establish a reliable connection between client and server. The client sends a SYN packet, the server responds with SYN-ACK, and the client replies with ACK.',
      subjectName: 'Computer Networks',
      summaryType: 'Quick',
    });
    assert(summary.content && summary.keyPoints?.length > 0, `Test 6.2: Text summary produced Markdown and key points (${summary.provider || 'primary'})`);

    // 6.3 Mind Map Generation
    const mindMap = await generateMindMapData({
      title: 'OS Process Scheduling',
      topicContext: 'Round Robin, FCFS, Shortest Job First scheduling algorithms.',
      subjectName: 'Operating Systems',
    });
    assert(mindMap.nodes && mindMap.nodes.length >= 3 && mindMap.edges && mindMap.edges.length >= 2,
      `Test 6.3: Visual Mind Map produced ${mindMap.nodes?.length} nodes and ${mindMap.edges?.length} edges (${mindMap.provider || 'primary'})`);

    // 6.4 Revision Notes & Flashcards
    const rev = await generateRevisionNotesAndCards({
      title: 'Dijkstra Shortest Path Algorithm',
      subjectName: 'Algorithms',
      content: 'Greedy algorithm for finding single-source shortest path with non-negative edge weights using priority queue.',
    });
    assert(rev.flashcards && rev.flashcards.length >= 2, `Test 6.4: Spaced revision flashcards generated (${rev.provider || 'primary'})`);
  } catch (err) {
    assert(false, 'Test 6: Existing AI features threw error', err.message);
  }

  // ----------------------------------------------------
  // TEST 7: Security Audit (Keys Never Exposed)
  // ----------------------------------------------------
  console.log('\n[Scenario 7] Testing Security & Secret Isolation...');
  const groqKey = process.env.GROQ_API_KEY || '';
  const geminiKey = process.env.GEMINI_API_KEY || '';

  // 7.1 Verify .env is in .gitignore
  const gitignorePath = path.join(__dirname, '../../.gitignore');
  const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
  assert(gitignoreContent.includes('.env') && gitignoreContent.includes('backend/.env'), 'Test 7.1: .gitignore excludes .env files');

  // 7.2 Verify frontend build does not contain keys
  const frontendDistPath = path.join(__dirname, '../../frontend/dist/assets');
  let keyFoundInFrontend = false;
  if (fs.existsSync(frontendDistPath)) {
    const files = fs.readdirSync(frontendDistPath);
    for (const file of files) {
      if (file.endsWith('.js')) {
        const js = fs.readFileSync(path.join(frontendDistPath, file), 'utf8');
        if (groqKey && js.includes(groqKey)) keyFoundInFrontend = true;
        if (geminiKey && js.includes(geminiKey)) keyFoundInFrontend = true;
      }
    }
  }
  assert(!keyFoundInFrontend, 'Test 7.2: Neither Groq nor Gemini API key is present in compiled frontend bundles');

  // 7.3 Status endpoint does not expose raw keys
  const status = getProviderStatus();
  assert(status.groq.configured === true && !status.groq.key, 'Test 7.3: Provider status exposes configuration boolean, never raw key');

  console.log(`\n===========================================`);
  console.log(`🎉 AI PROVIDER SUITE SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log(`===========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
};

runProviderTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

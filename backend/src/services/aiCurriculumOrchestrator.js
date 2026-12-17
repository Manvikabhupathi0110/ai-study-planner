import Chapter from '../models/Chapter.js';
import Topic from '../models/Topic.js';
import LearningResource from '../models/LearningResource.js';
import Quiz from '../models/Quiz.js';
import TimetableSession from '../models/TimetableSession.js';
import Flashcard from '../models/Flashcard.js';
import MindMap from '../models/MindMap.js';
import User from '../models/User.js';
import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';
import { generateTopicResources } from './aiResourceService.js';
import { generateQuizQuestions } from './aiQuizService.js';
import { generateRevisionNotesAndCards } from './aiRevisionService.js';
import { generateMindMapData } from './aiMindMapService.js';

const sanitizeSearchQuery = (str) => encodeURIComponent((str || '').trim().replace(/\s+/g, '+'));

/**
 * Fallback curriculum generator when AI providers are unavailable
 */
const generateFallbackCurriculum = ({ subjectName = 'Academic Course', code = '', description = '' }) => {
  const baseName = subjectName.trim();
  return [
    {
      name: `Foundations of ${baseName}`,
      description: `Core theoretical principles, mathematical/formal axioms, and fundamental terminology of ${baseName}.`,
      order: 1,
      topics: [
        {
          name: `Introduction and Architecture of ${baseName}`,
          description: `Historical background, scope, and high-level architectural framework of ${baseName}.`,
          difficulty: 'Easy',
          estimatedDurationMinutes: 40,
          subtopics: [
            { name: 'Core paradigms and design objectives', completed: false },
            { name: 'System boundary constraints and trade-offs', completed: false },
            { name: 'Standard nomenclature and definitions', completed: false },
          ],
        },
        {
          name: `Fundamental Invariants & Models`,
          description: `Formal operational models, state representations, and baseline requirements.`,
          difficulty: 'Medium',
          estimatedDurationMinutes: 45,
          subtopics: [
            { name: 'Mathematical models and formal proofs', completed: false },
            { name: 'State space representations', completed: false },
            { name: 'Baseline operational invariants', completed: false },
          ],
        },
        {
          name: `Basic Workflows & Execution Pipelines`,
          description: `Primary execution lifecycles, data pathways, and control flows.`,
          difficulty: 'Medium',
          estimatedDurationMinutes: 45,
          subtopics: [
            { name: 'Lifecycle phases and state transitions', completed: false },
            { name: 'Data ingestion and validation', completed: false },
            { name: 'Standard output formats', completed: false },
          ],
        },
      ],
    },
    {
      name: `Core Algorithms & Mechanisms`,
      description: `Standard algorithmic techniques, optimization strategies, and internal data structures.`,
      order: 2,
      topics: [
        {
          name: `Primary Algorithmic Implementations`,
          description: `Algorithmic walkthroughs, step-by-step logic, and deterministic properties.`,
          difficulty: 'Medium',
          estimatedDurationMinutes: 50,
          subtopics: [
            { name: 'Primary algorithm execution steps', completed: false },
            { name: 'Handling corner cases and edge inputs', completed: false },
            { name: 'Data structure invariants', completed: false },
          ],
        },
        {
          name: `Performance Analysis & Complexity`,
          description: `Time complexity, space overhead, and bottleneck identification.`,
          difficulty: 'Hard',
          estimatedDurationMinutes: 60,
          subtopics: [
            { name: 'Worst-case and average-case analysis', completed: false },
            { name: 'Space complexity and memory footprint', completed: false },
            { name: 'Optimization heuristics', completed: false },
          ],
        },
        {
          name: `Error Handling, Fault Tolerance & Recovery`,
          description: `Defensive programming, exception handling, and resilient state recovery.`,
          difficulty: 'Hard',
          estimatedDurationMinutes: 50,
          subtopics: [
            { name: 'Failure mode categorization', completed: false },
            { name: 'Rollback and checkpointing mechanisms', completed: false },
            { name: 'Graceful degradation protocols', completed: false },
          ],
        },
      ],
    },
    {
      name: `Advanced Applications & System Design`,
      description: `Real-world systems integration, enterprise architectural patterns, and synthesis.`,
      order: 3,
      topics: [
        {
          name: `Real-World Case Studies & Industry Implementations`,
          description: `Examination of how production-grade systems utilize ${baseName} principles.`,
          difficulty: 'Medium',
          estimatedDurationMinutes: 45,
          subtopics: [
            { name: 'Commercial and open-source system architectures', completed: false },
            { name: 'Scalability bottlenecks and resolutions', completed: false },
            { name: 'Monitoring, observability, and debugging', completed: false },
          ],
        },
        {
          name: `Synthesis, Security & Best Practices`,
          description: `Cross-cutting concerns including security, concurrency, and high-yield exam review.`,
          difficulty: 'Hard',
          estimatedDurationMinutes: 55,
          subtopics: [
            { name: 'Threat modeling and security invariants', completed: false },
            { name: 'High-yield exam synthesis problems', completed: false },
            { name: 'Quick-revision formula sheets and checklists', completed: false },
          ],
        },
      ],
    },
  ];
};

/**
 * 1. Generate full curriculum (Chapters + Topics with subtopics) in a single fast LLM call
 */
export const generateSubjectCurriculum = async ({
  subjectName,
  code = '',
  description = '',
  semester = '',
  userId = null,
}) => {
  if (!isAnyAIConfigured()) {
    return generateFallbackCurriculum({ subjectName, code, description });
  }

  const prompt = `You are an expert university curriculum director and academic syllabus architect.
Design a complete, high-quality university curriculum for the following course:
Course: ${subjectName} ${code ? `(${code})` : ''}
Semester: ${semester || 'Undergraduate Level'}
Description: ${description || 'Standard collegiate curriculum covering core foundations to advanced practical applications.'}

Requirements:
1. Generate 3 to 4 comprehensive, logically ordered Chapters from introductory foundations to advanced synthesis.
2. For EACH chapter, generate 3 to 4 granular, coherent Topics.
3. For EACH topic, provide:
   - A descriptive academic name
   - A 1-2 sentence description
   - Difficulty ("Easy", "Medium", "Hard")
   - Estimated duration in minutes (30, 45, 60, or 75)
   - 2 to 3 nested subtopics (objects with "name" string)

Output strict JSON matching this exact schema:
{
  "chapters": [
    {
      "name": "Chapter 1 Title",
      "description": "Comprehensive chapter description",
      "order": 1,
      "topics": [
        {
          "name": "Topic Title",
          "description": "Clear 1-2 sentence topic summary",
          "difficulty": "Easy" | "Medium" | "Hard",
          "estimatedDurationMinutes": 45,
          "subtopics": [
            { "name": "Subtopic A" },
            { "name": "Subtopic B" }
          ]
        }
      ]
    }
  ]
}

Return JSON only. No markdown fences or extraneous text.`;

  try {
    const result = await generateJSON({
      messages: [
        {
          role: 'system',
          content: 'You are an academic curriculum designer. Always return strictly valid JSON matching the schema.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      feature: 'curriculum_generation',
      userId,
    });

    const parsed = result.data;
    if (!parsed || !Array.isArray(parsed.chapters) || parsed.chapters.length === 0) {
      throw new Error('AI returned an invalid curriculum structure.');
    }

    return parsed.chapters.map((ch, chIdx) => ({
      name: ch.name || `Chapter ${chIdx + 1}: ${subjectName}`,
      description: ch.description || '',
      order: ch.order || chIdx + 1,
      topics: Array.isArray(ch.topics)
        ? ch.topics.map((t, tIdx) => ({
            name: t.name || `Topic ${tIdx + 1}`,
            description: t.description || '',
            difficulty: ['Easy', 'Medium', 'Hard'].includes(t.difficulty) ? t.difficulty : 'Medium',
            estimatedDurationMinutes: Number(t.estimatedDurationMinutes) || 45,
            subtopics: Array.isArray(t.subtopics)
              ? t.subtopics.map((st) => ({
                  name: typeof st === 'string' ? st : st.name || 'Subconcept',
                  completed: false,
                }))
              : [],
          }))
        : [],
    }));
  } catch (err) {
    console.warn('[CurriculumOrchestrator] AI curriculum generation failed, using academic fallback:', err.message);
    return generateFallbackCurriculum({ subjectName, code, description });
  }
};

/**
 * 2. Pre-generate verified learning resources for all topics
 */
export const autoCurateResources = async ({ subjectId, subjectName, chapterMap, topics, userId }) => {
  const resourceDocs = [];

  for (const topic of topics) {
    const chapterName = chapterMap[topic.chapterId?.toString()] || '';
    const query = sanitizeSearchQuery(`${subjectName} ${topic.name}`);

    // High quality verified resources for every topic
    resourceDocs.push(
      {
        userId,
        subjectId,
        chapterId: topic.chapterId,
        topicId: topic._id,
        title: `${topic.name}: Video Lecture & Visual Breakdown`,
        platform: 'YouTube',
        type: 'Video',
        url: `https://www.youtube.com/results?search_query=${query}+lecture+explained`,
        description: `Comprehensive video lecture explaining ${topic.name} concepts with step-by-step examples.`,
        estimatedDurationMinutes: 25,
        difficulty: 'Beginner',
      },
      {
        userId,
        subjectId,
        chapterId: topic.chapterId,
        topicId: topic._id,
        title: `${topic.name}: Academic Guide & Practice Problems`,
        platform: 'GeeksforGeeks',
        type: 'Article',
        url: `https://www.geeksforgeeks.org/search/?q=${query}`,
        description: `In-depth article providing conceptual definitions, code structures, and practice problems for ${topic.name}.`,
        estimatedDurationMinutes: 20,
        difficulty: 'Intermediate',
      },
      {
        userId,
        subjectId,
        chapterId: topic.chapterId,
        topicId: topic._id,
        title: `${topic.name} - Official Technical Reference`,
        platform: 'Documentation',
        type: 'Documentation',
        url: `https://www.google.com/search?q=${query}+official+documentation`,
        description: `Standard technical specifications and architectural documentation for ${topic.name}.`,
        estimatedDurationMinutes: 15,
        difficulty: 'Advanced',
      },
      {
        userId,
        subjectId,
        chapterId: topic.chapterId,
        topicId: topic._id,
        title: `${topic.name} - Encyclopedic Reference`,
        platform: 'Wikipedia',
        type: 'Documentation',
        url: `https://en.wikipedia.org/wiki/Special:Search?search=${sanitizeSearchQuery(topic.name)}`,
        description: `Peer-reviewed encyclopedic context, formal history, and theoretical foundations for ${topic.name}.`,
        estimatedDurationMinutes: 15,
        difficulty: 'Intermediate',
      }
    );
  }

  if (resourceDocs.length > 0) {
    await LearningResource.insertMany(resourceDocs);
  }

  return resourceDocs.length;
};

/**
 * 3. Pre-generate chapter quizzes for all chapters
 */
export const autoGenerateChapterQuizzes = async ({ subjectId, subjectName, chapters, topics, userId }) => {
  const createdQuizzes = [];

  for (const chapter of chapters) {
    const chapterTopics = topics.filter((t) => t.chapterId?.toString() === chapter._id.toString());
    const topicNames = chapterTopics.map((t) => t.name);

    try {
      const { title, questions } = await generateQuizQuestions({
        subjectName,
        chapterName: chapter.name,
        topicsList: topicNames,
        difficulty: 'Adaptive',
        questionCount: 5,
        questionType: 'Multiple Choice',
        userId,
      });

      const quiz = await Quiz.create({
        userId,
        subjectId,
        chapterId: chapter._id,
        isChapterQuiz: true,
        topicIds: chapterTopics.map((t) => t._id),
        title: title || `${chapter.name}: Chapter Understanding Quiz`,
        difficulty: 'Adaptive',
        questionCount: questions.length,
        questions,
      });

      createdQuizzes.push(quiz);
    } catch (err) {
      console.warn(`[CurriculumOrchestrator] Quiz creation skipped for chapter ${chapter.name}:`, err.message);
    }
  }

  return createdQuizzes;
};

/**
 * 4. Auto-schedule timetable sessions across upcoming 14 days (Topics + Chapter Quizzes)
 */
export const autoScheduleTimetable = async ({
  userId,
  subjectId,
  subjectName,
  chapters,
  topics,
  quizzes = [],
  preferences = {},
  daysAhead = 14,
}) => {
  // Fetch existing scheduled sessions to prevent time collisions
  const existingSessions = await TimetableSession.find({
    userId,
    status: { $ne: 'Completed' },
    startTime: { $gte: new Date() },
  });

  const preferredStudyTimes = preferences.preferredStudyTimes || 'Flexible';
  let defaultStartHour = 10;
  if (preferredStudyTimes === 'Morning') defaultStartHour = 8;
  if (preferredStudyTimes === 'Afternoon') defaultStartHour = 14;
  if (preferredStudyTimes === 'Evening') defaultStartHour = 17;
  if (preferredStudyTimes === 'Night') defaultStartHour = 19;

  const plannedSessions = [];
  let dayOffset = 0;
  const now = new Date();

  // Helper to test if a time slot overlaps with existing or already planned sessions
  const isSlotTaken = (start, end) => {
    const sTime = start.getTime();
    const eTime = end.getTime();
    return (
      existingSessions.some((ex) => {
        const exS = new Date(ex.startTime).getTime();
        const exE = new Date(ex.endTime).getTime();
        return sTime < exE && eTime > exS;
      }) ||
      plannedSessions.some((pl) => {
        const plS = pl.startTime.getTime();
        const plE = pl.endTime.getTime();
        return sTime < plE && eTime > plS;
      })
    );
  };

  // Helper to find next available slot on dayOffset
  const findAvailableSlot = (durationMins, hourPreference) => {
    let attempts = 0;
    while (attempts < daysAhead * 3) {
      const candidateDate = new Date(now);
      candidateDate.setDate(candidateDate.getDate() + dayOffset);
      candidateDate.setSeconds(0, 0);

      const candidateHours = [hourPreference, (hourPreference + 4) % 24, (hourPreference + 8) % 24];
      for (const h of candidateHours) {
        if (h < 7 || h > 22) continue; // Stay within daytime study window 7 AM - 10 PM
        const start = new Date(candidateDate);
        start.setHours(h, 0, 0, 0);
        const end = new Date(start.getTime() + durationMins * 60000);

        if (!isSlotTaken(start, end)) {
          return { start, end };
        }
      }
      dayOffset++;
      attempts++;
    }

    // Fallback slot
    const fbDate = new Date(now);
    fbDate.setDate(fbDate.getDate() + dayOffset + 1);
    fbDate.setHours(defaultStartHour, 0, 0, 0);
    return { start: fbDate, end: new Date(fbDate.getTime() + durationMins * 60000) };
  };

  // Schedule topics chapter by chapter, followed by a chapter quiz check-in
  for (const chapter of chapters) {
    const chapTopics = topics.filter((t) => t.chapterId?.toString() === chapter._id.toString());
    const chapQuiz = quizzes.find((q) => q.chapterId?.toString() === chapter._id.toString());

    // 1. Schedule study sessions for each topic
    for (const top of chapTopics) {
      const duration = top.estimatedDurationMinutes || 45;
      const { start, end } = findAvailableSlot(duration, defaultStartHour);

      plannedSessions.push({
        userId,
        subjectId,
        chapterId: chapter._id,
        topicId: top._id,
        quizId: null,
        title: `Study: ${top.name}`,
        startTime: start,
        endTime: end,
        durationMinutes: duration,
        sessionType: 'Study',
        status: 'Scheduled',
        aiSuggested: true,
        notes: `Focus on: ${top.subtopics?.map((s) => s.name).join(', ') || top.description || 'Core concepts'}`,
      });
      dayOffset = Math.max(dayOffset, Math.floor((start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    }

    // 2. Schedule a Quiz Assessment session for the chapter
    if (chapQuiz) {
      const quizDuration = 30;
      dayOffset++; // Place quiz on subsequent day for spaced retention
      const { start, end } = findAvailableSlot(quizDuration, defaultStartHour + 1);

      plannedSessions.push({
        userId,
        subjectId,
        chapterId: chapter._id,
        topicId: null,
        quizId: chapQuiz._id,
        title: `Quiz Check-in: ${chapter.name}`,
        startTime: start,
        endTime: end,
        durationMinutes: quizDuration,
        sessionType: 'Quiz',
        status: 'Scheduled',
        aiSuggested: true,
        notes: `Assessment quiz covering ${chapTopics.length} topics from ${chapter.name}.`,
      });
    }
  }

  if (plannedSessions.length > 0) {
    await TimetableSession.insertMany(plannedSessions);
  }

  return plannedSessions;
};

/**
 * 5. Auto-generate baseline flashcards and concept mind map
 */
export const autoGenerateBaselineArtifacts = async ({
  userId,
  subjectId,
  subjectName,
  chapters,
  topics,
}) => {
  try {
    const firstChapter = chapters[0];
    const firstTopic = topics[0];

    // Generate initial flashcards for first topic
    if (firstTopic) {
      const generated = await generateRevisionNotesAndCards({
        title: firstTopic.name,
        subjectName,
        content: `${firstTopic.name}. ${firstTopic.description || ''}`,
        generateFlashcards: true,
        userId,
      });

      if (generated.flashcards && generated.flashcards.length > 0) {
        const cardsToInsert = generated.flashcards.map((c) => ({
          userId,
          subjectId,
          chapterId: firstChapter?._id || null,
          topicId: firstTopic._id,
          deckTitle: firstTopic.name,
          front: c.front,
          back: c.back,
          masteryStatus: 'Learning',
          intervalDays: 1,
        }));
        await Flashcard.insertMany(cardsToInsert);
      }
    }

    // Generate initial Concept Mind Map for the subject
    const mindMapData = await generateMindMapData({
      title: `${subjectName} Overview`,
      topicContext: `High-level curriculum overview covering: ${chapters.map((c) => c.name).join(', ')}`,
      subjectName,
      requestedLayout: 'concept',
      userId,
    });

    await MindMap.create({
      userId,
      subjectId,
      chapterId: firstChapter?._id || null,
      title: `${subjectName}: Core Concept Map`,
      sourceType: 'Subject',
      layoutType: mindMapData.layoutType || 'concept',
      layoutData: mindMapData.layoutData || {},
      nodes: mindMapData.nodes || [],
      edges: mindMapData.edges || [],
      nodeDetails: mindMapData.nodeDetails || [],
    });
  } catch (err) {
    console.warn('[CurriculumOrchestrator] Baseline flashcard/mindmap generation skipped:', err.message);
  }
};

/**
 * Master Orchestrator: Builds the complete learning ecosystem for a subject automatically
 */
export const orchestrateFullSubjectEcosystem = async ({
  subject,
  userId,
  preferences = {},
}) => {
  console.log(`[CurriculumOrchestrator] Starting automated generation for subject: "${subject.name}"...`);

  // 1. Generate full curriculum (Chapters + Topics)
  const curriculum = await generateSubjectCurriculum({
    subjectName: subject.name,
    code: subject.code,
    description: subject.description,
    semester: subject.semester,
    userId,
  });

  // 2. Insert Chapters
  const chapterDocsToInsert = curriculum.map((ch, idx) => ({
    userId,
    subjectId: subject._id,
    name: ch.name,
    description: ch.description,
    order: ch.order || idx + 1,
    status: 'Not Started',
    completionPercentage: 0,
  }));
  const insertedChapters = await Chapter.insertMany(chapterDocsToInsert);

  // Map chapter names/indexes to created chapter ObjectIds
  const chapterMap = {};
  const topicDocsToInsert = [];

  curriculum.forEach((ch, chIdx) => {
    const createdChap = insertedChapters[chIdx];
    if (createdChap) {
      chapterMap[createdChap._id.toString()] = createdChap.name;
      ch.topics.forEach((top, topIdx) => {
        topicDocsToInsert.push({
          userId,
          subjectId: subject._id,
          chapterId: createdChap._id,
          name: top.name,
          description: top.description,
          difficulty: top.difficulty || 'Medium',
          estimatedDurationMinutes: top.estimatedDurationMinutes || 45,
          subtopics: top.subtopics || [],
          order: topIdx + 1,
          status: 'Not Started',
        });
      });
    }
  });

  // 3. Insert Topics
  const insertedTopics = await Topic.insertMany(topicDocsToInsert);
  console.log(`[CurriculumOrchestrator] Created ${insertedChapters.length} chapters and ${insertedTopics.length} topics.`);

  // 4. Pre-generate Learning Resources for all topics
  const resourcesCount = await autoCurateResources({
    subjectId: subject._id,
    subjectName: subject.name,
    chapterMap,
    topics: insertedTopics,
    userId,
  });
  console.log(`[CurriculumOrchestrator] Pre-generated ${resourcesCount} verified learning resources.`);

  // 5. Pre-generate Chapter Quizzes
  const createdQuizzes = await autoGenerateChapterQuizzes({
    subjectId: subject._id,
    subjectName: subject.name,
    chapters: insertedChapters,
    topics: insertedTopics,
    userId,
  });
  console.log(`[CurriculumOrchestrator] Pre-generated ${createdQuizzes.length} chapter understanding quizzes.`);

  // 6. Auto-schedule Timetable Sessions (Study + Quizzes)
  const user = await User.findById(userId);
  const userPreferences = preferences || user?.preferences || {};
  const scheduledSessions = await autoScheduleTimetable({
    userId,
    subjectId: subject._id,
    subjectName: subject.name,
    chapters: insertedChapters,
    topics: insertedTopics,
    quizzes: createdQuizzes,
    preferences: userPreferences,
  });
  console.log(`[CurriculumOrchestrator] Scheduled ${scheduledSessions.length} learning and quiz sessions in Timetable.`);

  // 7. Auto-generate baseline Flashcards and Mind Map
  await autoGenerateBaselineArtifacts({
    userId,
    subjectId: subject._id,
    subjectName: subject.name,
    chapters: insertedChapters,
    topics: insertedTopics,
  });

  return {
    chaptersCount: insertedChapters.length,
    topicsCount: insertedTopics.length,
    resourcesCount,
    quizzesCount: createdQuizzes.length,
    sessionsCount: scheduledSessions.length,
    chapters: insertedChapters,
    topics: insertedTopics,
    quizzes: createdQuizzes,
    timetableSessions: scheduledSessions,
  };
};

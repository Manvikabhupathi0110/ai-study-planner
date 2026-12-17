import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';

const generateFallbackTopics = ({ subjectName = '', chapterName = '', chapterDescription = '' }) => {
  return [
    {
      name: `Core Principles of ${chapterName}`,
      description: `Fundamental axioms, conceptual definitions, and foundations of ${chapterName} in ${subjectName || 'the syllabus'}.`,
      difficulty: 'Easy',
      estimatedDurationMinutes: 35,
      subtopics: [
        { name: 'Key terminology and formal definitions', completed: false },
        { name: 'Core theoretical invariants', completed: false },
        { name: 'Motivating problem statements', completed: false },
      ],
    },
    {
      name: `Architectural Models & Mechanisms in ${chapterName}`,
      description: `Structural components, internal state transitions, and analytical representations.`,
      difficulty: 'Medium',
      estimatedDurationMinutes: 45,
      subtopics: [
        { name: 'Component hierarchy and interfaces', completed: false },
        { name: 'Execution pathways and flows', completed: false },
        { name: 'Boundary constraints', completed: false },
      ],
    },
    {
      name: `Algorithms and Problem Solving for ${chapterName}`,
      description: `Standard algorithmic techniques, step-by-step methodologies, and runtime analysis.`,
      difficulty: 'Hard',
      estimatedDurationMinutes: 60,
      subtopics: [
        { name: 'Primary algorithm execution steps', completed: false },
        { name: 'Time and space complexity tradeoffs', completed: false },
        { name: 'Critical corner cases and pitfalls', completed: false },
      ],
    },
    {
      name: `Practical Applications & Exam Review for ${chapterName}`,
      description: `Real-world use cases, synthesis problems, and high-yield examination questions.`,
      difficulty: 'Medium',
      estimatedDurationMinutes: 40,
      subtopics: [
        { name: 'Synthesis of multi-step exam questions', completed: false },
        { name: 'Industrial and real-world system examples', completed: false },
        { name: 'Rapid revision checklist and formulas', completed: false },
      ],
    },
  ];
};

export const generateChapterTopics = async ({
  subjectName = '',
  chapterName = '',
  chapterDescription = '',
  syllabusContext = '',
  userId = null,
}) => {
  if (!chapterName) {
    throw new Error('Chapter name is required to generate topics.');
  }

  if (!isAnyAIConfigured()) {
    return generateFallbackTopics({ subjectName, chapterName, chapterDescription });
  }

  const prompt = `You are an expert university curriculum designer and academic planner.
Analyze the following course chapter and generate 4 to 7 logically sequenced, granular topics and subtopics required to master this chapter.

Subject: ${subjectName || 'Academic Course'}
Chapter: ${chapterName}
${chapterDescription ? `Chapter Overview: ${chapterDescription}` : ''}
${syllabusContext ? `Syllabus / Curriculum Context:\n"""\n${syllabusContext.slice(0, 3000)}\n"""` : ''}

Output a strict JSON object with this exact schema:
{
  "topics": [
    {
      "name": "Topic Title (e.g. Process Scheduling: Round Robin & Priority Scheduling)",
      "description": "Clear 1-2 sentence academic summary of what is taught in this topic",
      "difficulty": "Easy" | "Medium" | "Hard",
      "estimatedDurationMinutes": 30 | 45 | 60 | 90,
      "subtopics": [
        { "name": "Specific subconcept 1" },
        { "name": "Specific subconcept 2" },
        { "name": "Specific subconcept 3" }
      ]
    }
  ]
}

Rules:
1. Sequence topics from foundational concepts to advanced problem solving.
2. Provide 2-4 subtopics per topic.
3. Realistic estimated study durations (between 25 and 90 minutes).
4. Difficulty must strictly be one of: "Easy", "Medium", "Hard".
5. Output valid JSON only, without markdown fences or extraneous text.`;

  try {
    const result = await generateJSON({
      messages: [
        {
          role: 'system',
          content: 'You are an academic curriculum designer. Always return strictly valid JSON matching the requested schema.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      feature: 'topic_generation',
      userId,
    });

    const parsed = result.data;
    if (!parsed || !Array.isArray(parsed.topics) || parsed.topics.length === 0) {
      throw new Error('AI returned an invalid topics structure.');
    }

    const validatedTopics = parsed.topics.map((t, idx) => ({
      name: t.name || `Topic ${idx + 1}: ${chapterName}`,
      description: t.description || '',
      difficulty: ['Easy', 'Medium', 'Hard'].includes(t.difficulty) ? t.difficulty : 'Medium',
      estimatedDurationMinutes: Number(t.estimatedDurationMinutes) || 45,
      subtopics: Array.isArray(t.subtopics)
        ? t.subtopics.map((st) => ({
            name: typeof st === 'string' ? st : st.name || 'Subtopic',
            completed: false,
          }))
        : [],
    }));

    return validatedTopics;
  } catch (error) {
    console.warn('[TopicService] AI generation failed, utilizing academic fallback:', error.message);
    return generateFallbackTopics({ subjectName, chapterName, chapterDescription });
  }
};

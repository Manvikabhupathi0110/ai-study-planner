import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';

const generateFallbackQuiz = ({ subjectName, chapterName, topicsList = [], difficulty, count, questionType }) => {
  const sName = subjectName || 'Academic Course';
  const cName = chapterName || (topicsList.length > 0 ? topicsList[0] : 'Core Concepts');
  const questions = [];

  const templates = [
    {
      q: `What is the primary fundamental objective of ${cName} in ${sName}?`,
      opts: [
        `To optimize resource utilization, consistency, and correctness in ${sName}`,
        `To eliminate the need for persistent storage entirely`,
        `To bypass hardware constraints without validation`,
        `To decrease compilation pipeline overhead exclusively`,
      ],
      ans: `To optimize resource utilization, consistency, and correctness in ${sName}`,
      exp: `Understanding ${cName} focuses primarily on resource management, consistency, and correctness in ${sName}.`,
    },
    {
      q: `Which of the following conditions is critical when analyzing ${cName}?`,
      opts: [
        `Bounded waiting and mutual exclusion guarantees`,
        `Unrestricted concurrent memory mutation`,
        `Immediate thread termination without state recovery`,
        `Single-cycle deterministic network latency`,
      ],
      ans: `Bounded waiting and mutual exclusion guarantees`,
      exp: `Standard algorithmic models require bounded waiting and safety guarantees when addressing ${cName}.`,
    },
    {
      q: `When dealing with ${cName}, how does an increase in system concurrency typically affect overhead?`,
      opts: [
        `It introduces synchronization and context-switching overhead that must be managed`,
        `It reduces instruction execution time to zero`,
        `It automatically prevents deadlocks and race conditions`,
        `It eliminates memory hierarchy latency entirely`,
      ],
      ans: `It introduces synchronization and context-switching overhead that must be managed`,
      exp: `Concurrency increases the necessity of synchronization primitives, leading to potential contention overhead.`,
    },
    {
      q: `Which metric is most informative when evaluating the efficiency of ${cName}?`,
      opts: [
        `Throughput and turnaround latency`,
        `Font size of source code comments`,
        `Network MAC address allocation rate`,
        `Physical chassis temperature alone`,
      ],
      ans: `Throughput and turnaround latency`,
      exp: `Throughput and latency provide objective evaluation criteria for computational performance.`,
    },
  ];

  for (let i = 0; i < count; i++) {
    const tmpl = templates[i % templates.length];
    if (questionType === 'True/False') {
      questions.push({
        question: `In ${sName} (${cName}), is the primary design invariant strictly preserved under asynchronous execution?`,
        options: ['True', 'False'],
        correctAnswer: 'True',
        explanation: 'Design invariants must be preserved across asynchronous state transitions to guarantee consistency.',
        questionType: 'True/False',
        topicName: cName,
      });
    } else {
      questions.push({
        question: tmpl.q,
        options: tmpl.opts,
        correctAnswer: tmpl.ans,
        explanation: tmpl.exp,
        questionType: 'Multiple Choice',
        topicName: cName,
      });
    }
  }

  return {
    title: `${sName}: ${cName} Mastery Quiz (${difficulty})`,
    questions,
  };
};

export const calculatePerformanceTier = (percentage) => {
  const p = Math.round(Number(percentage) || 0);
  if (p >= 81) {
    return {
      tier: 'Excellent Understanding',
      badgeVariant: 'success',
      badgeColor: 'emerald',
      summary: 'Outstanding mastery across all chapter topics! You are fully prepared.',
    };
  }
  if (p >= 61) {
    return {
      tier: 'Good Understanding',
      badgeVariant: 'primary',
      badgeColor: 'sky',
      summary: 'Solid grasp of core principles. Review flagged topics to reach excellence.',
    };
  }
  if (p >= 41) {
    return {
      tier: 'Basic Understanding',
      badgeVariant: 'warning',
      badgeColor: 'amber',
      summary: 'Basic familiarity achieved. Focus on active recall and recommended resources.',
    };
  }
  return {
    tier: 'Needs Improvement',
    badgeVariant: 'danger',
    badgeColor: 'rose',
    summary: 'Foundational gaps identified. Re-read chapter notes and practice flashcards.',
  };
};

export const generateQuizQuestions = async ({
  subjectName,
  chapterName,
  topicsList = [],
  difficulty = 'Medium',
  questionCount = 5,
  questionType = 'Multiple Choice',
  sourceText = null,
  userId = null,
}) => {
  const count = Math.min(Math.max(parseInt(questionCount, 10) || 5, 3), 15);

  if (!isAnyAIConfigured()) {
    return generateFallbackQuiz({ subjectName, chapterName, topicsList, difficulty, count, questionType });
  }

  const prompt = `Generate an academic quiz consisting of ${count} questions.
Subject: ${subjectName || 'General Academic'}
Chapter: ${chapterName || 'All Chapters'}
Topics to cover: ${topicsList.length > 0 ? topicsList.join(', ') : 'Key concepts'}
Difficulty Level: ${difficulty} (Easy, Medium, Hard, Adaptive)
${difficulty === 'Adaptive' ? 'Adaptive Note: Start with foundational recall questions and progressively advance to rigorous synthesis and analytical problem-solving.' : ''}
Question Format: ${questionType} (Multiple Choice, True/False, Mixed)
${questionType === 'Mixed' ? 'Format Note: Include a balanced combination of 4-option Multiple Choice and True/False questions.' : ''}

${sourceText ? `Base the questions on this uploaded text:\n\"\"\"\n${sourceText.slice(0, 5000)}\n\"\"\"\n` : ''}

You must return a valid JSON object matching this exact schema:
{
  "title": "A descriptive title for this quiz",
  "questions": [
    {
      "question": "Question text here",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Exact matching string from options",
      "explanation": "Clear explanation of why this is correct and why other options are wrong",
      "questionType": "Multiple Choice" | "True/False",
      "topicName": "Name of specific topic from chapter being tested"
    }
  ]
}

Rules:
1. For "Multiple Choice", provide exactly 4 distinct options. The "correctAnswer" must match one of the options character-for-character.
2. For "True/False", provide options: ["True", "False"]. The "correctAnswer" must be either "True" or "False".
3. Provide rigorous, factually correct academic questions and detailed explanations.
4. Output raw JSON only. No markdown fences.`;

  try {
    const result = await generateJSON({
      messages: [
        { role: 'system', content: 'You are an expert exam question creator. Always return strict, valid JSON matching the specified schema.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
      feature: 'quiz_generation',
      userId,
    });

    const parsed = result.data;
    if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error('AI returned an empty or invalid questions array.');
    }

    const validatedQuestions = parsed.questions.map((q, idx) => {
      if (!q.question || !q.correctAnswer) {
        throw new Error(`Question ${idx + 1} is missing question text or correct answer.`);
      }

      let options = Array.isArray(q.options) ? q.options : [];
      if (questionType === 'True/False' && options.length === 0) {
        options = ['True', 'False'];
      }

      if (options.length > 0 && !options.includes(q.correctAnswer)) {
        const found = options.find((opt) => opt.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim());
        if (found) {
          q.correctAnswer = found;
        } else {
          options.push(q.correctAnswer);
        }
      }

      return {
        question: q.question,
        options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || 'No detailed explanation provided.',
        questionType: q.questionType || questionType,
        topicName: q.topicName || (topicsList[0] || subjectName || 'General'),
      };
    });

    return {
      title: parsed.title || `${subjectName || 'Academic'} Quiz (${difficulty})`,
      questions: validatedQuestions,
      provider: result.provider,
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
    };
  } catch (error) {
    console.warn('[QuizService] AI generation failed, utilizing academic fallback:', error.message);
    return generateFallbackQuiz({ subjectName, chapterName, topicsList, difficulty, count, questionType });
  }
};

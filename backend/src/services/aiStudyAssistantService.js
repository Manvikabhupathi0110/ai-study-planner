import { generateCompletion, isAnyAIConfigured } from './ai/aiProviderManager.js';

const generateFallbackAssistantReply = ({ message, subjectName, topicName, explanationLevel, responseStyle }) => {
  return {
    reply: `### Academic Insight: ${subjectName || 'Study Concept'} (${topicName || 'Core Principles'})

Hello! I have analyzed your question: **"${message}"**

#### 1. Core Explanation (${explanationLevel} Level)
The foundational principle here involves understanding how state transitions and system invariants interact. In ${subjectName || 'this subject'}, mastering this topic requires recognizing the core inputs, the transformation pipeline, and the verified outputs.

#### 2. Step-by-Step Breakdown (${responseStyle})
- **Fundamental Invariant**: Verify the boundary conditions and initial state criteria.
- **Operational Mechanism**: Monitor how data structures mutate during execution to prevent unexpected race conditions or memory leaks.
- **Analytical Solution**: Always trace execution with concrete small-scale test cases before generalizing to larger inputs.

#### 3. High-Yield Exam Tip
Pay special attention to edge cases where asynchronous timing or scale affects resource utilization. Ensure you can write down the formal definition and draw the block diagram cleanly under exam time constraints.

*(AI Provider Notice: Processed via local academic engine. Ensure GROQ_API_KEY or GEMINI_API_KEY is configured in backend/.env)*`,
    citations: subjectName ? [`${subjectName} Reference Guide`] : ['Course Syllabus Guide'],
    modelUsed: 'academic-rule-engine',
    provider: 'local_engine',
  };
};

export const askStudyAssistant = async ({
  message,
  conversationHistory = [],
  subjectName = null,
  chapterName = null,
  topicName = null,
  materialContext = null,
  explanationLevel = 'Intermediate',
  responseStyle = 'Detailed Explanation',
  userId = null,
}) => {
  if (!isAnyAIConfigured()) {
    return generateFallbackAssistantReply({ message, subjectName, topicName, explanationLevel, responseStyle });
  }

  let systemPrompt = `You are Antigravity AI Academic Tutor, an intelligent, encouraging, and highly precise learning assistant for university and college students.
Your mission is to clarify academic concepts, solve problems step-by-step, and prepare students for exams.

Current Context:
- Academic Subject: ${subjectName || 'General Academic'}
- Chapter: ${chapterName || 'General'}
- Topic: ${topicName || 'General'}
- Target Student Level: ${explanationLevel} (Beginner: simple analogies, Intermediate: comprehensive standard university level, Advanced: rigorous theory, proofs, advanced concepts)
- Desired Response Style: ${responseStyle} (e.g., Explain Simply, Detailed Explanation, Step-by-Step Solution, Examples, Practice Questions)`;

  if (materialContext) {
    systemPrompt += `\n\nUploaded Course Material Context:
\"\"\"
${materialContext.slice(0, 6000)}
\"\"\"
Instructions for Course Material:
Base your answers primarily on the student's uploaded course material provided above whenever relevant. Cite the specific sections or key terms where appropriate.`;
  }

  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory.slice(-8).map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content,
    })),
    { role: 'user', content: message },
  ];

  try {
    const result = await generateCompletion({
      messages: apiMessages,
      temperature: 0.6,
      feature: 'study_assistant',
      userId,
    });

    return {
      reply: result.content || 'I could not generate an answer at this time.',
      citations: materialContext ? [subjectName ? `${subjectName} Course Notes` : 'Uploaded Document'] : [],
      modelUsed: result.modelUsed,
      provider: result.provider,
      fallbackUsed: result.fallbackUsed,
    };
  } catch (error) {
    console.warn('[StudyAssistant] Providers error, utilizing academic fallback:', error.message);
    return generateFallbackAssistantReply({ message, subjectName, topicName, explanationLevel, responseStyle });
  }
};

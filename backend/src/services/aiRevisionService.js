import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';

const generateFallbackRevision = ({ title, subjectName, content }) => {
  const noteTitle = title || 'High-Yield Revision';
  const sName = subjectName || 'Academic Course';

  const revisionNote = `# ${noteTitle} - Quick Revision Notes
**Subject:** ${sName} | **Review Mode:** Spaced Repetition

### 📌 Core Axioms & Invariants
- **Definition**: Fundamental properties and boundary rules governing ${noteTitle}.
- **Key Equation / Law**: Invariants must be preserved across sequential state transitions.
- **Resource Constraints**: Space and time complexity considerations during execution.

### 🧠 High-Yield Mnemonics & Exam Checklist
- Always verify base cases before inductive step.
- Check for mutual exclusion and deadlock freedom under concurrency.
- Validate pointer / index bounds to prevent boundary errors.

### ⚡ Summary
Review this card at 1 day, 3 days, 7 days, and 14 days intervals for permanent retention.
`;

  const flashcards = [
    {
      front: `What is the primary definition and goal of ${noteTitle}?`,
      back: `Understanding how ${noteTitle} regulates resource correctness and operational efficiency in ${sName}.`,
    },
    {
      front: `What boundary conditions should be validated when testing ${noteTitle}?`,
      back: `Empty state, single element, full capacity, and concurrent access conflicts.`,
    },
    {
      front: `What is the worst-case complexity or critical bottleneck associated with ${noteTitle}?`,
      back: `Overhead typically scales with concurrency contention or logarithmic search bounds.`,
    },
    {
      front: `How does active recall benefit retention for ${noteTitle}?`,
      back: `Testing oneself strengthens synaptic pathways and prevents forgetting curve degradation.`,
    },
  ];

  return {
    title: `${noteTitle} Revision Notes`,
    revisionNote,
    flashcards,
  };
};

export const generateRevisionNotesAndCards = async ({
  title,
  subjectName,
  content,
  generateFlashcards = true,
  userId = null,
}) => {
  if (!isAnyAIConfigured()) {
    return generateFallbackRevision({ title, subjectName, content });
  }

  const prompt = `Create high-yield revision material for:
Subject: ${subjectName || 'Academic Course'}
Topic: ${title}

Content / Context:
\"\"\"
${(content || title).slice(0, 5000)}
\"\"\"

Return a JSON object with:
1. "revisionNote": Concise, bulleted revision summary formatted in clean Markdown (highlighting key formulas, facts, mnemonics).
2. "flashcards": Array of 5-8 flashcard question-answer pairs for active recall.

Schema:
{
  "title": "${title} Revision Notes",
  "revisionNote": "# ${title} - Quick Revision Notes\\n...",
  "flashcards": [
    { "front": "Concept or Question?", "back": "Direct, precise answer or explanation" }
  ]
}`;

  try {
    const result = await generateJSON({
      messages: [
        { role: 'system', content: 'You are a spaced-repetition and exam revision specialist. Return strict JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      feature: 'revision_and_flashcards',
      userId,
    });

    const parsed = result.data;

    return {
      title: parsed.title || `${title} Revision`,
      revisionNote: parsed.revisionNote || 'No notes generated.',
      flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
      provider: result.provider,
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
    };
  } catch (error) {
    console.warn('[RevisionService] AI generation failed, utilizing academic fallback:', error.message);
    return generateFallbackRevision({ title, subjectName, content });
  }
};

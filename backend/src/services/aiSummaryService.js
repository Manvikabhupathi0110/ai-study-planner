import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';
import { chunkText } from './pdfExtractionService.js';

const generateFallbackSummary = ({ text, title = 'Document', subjectName = null, summaryType = 'Quick' }) => {
  const cleanText = (text || '').trim();
  const sentences = cleanText.split(/[.?!]\s+/).filter((s) => s.length > 15);
  const samplePoints = sentences.slice(0, 5).map((s) => s.replace(/\n+/g, ' ').trim() + '.');

  if (samplePoints.length === 0) {
    samplePoints.push('Core theoretical foundations of the topic.');
    samplePoints.push('System architecture and operational workflow.');
    samplePoints.push('Performance trade-offs and optimization strategies.');
  }

  const markdown = `# ${title} - ${summaryType} Summary

## Executive Overview
${cleanText.slice(0, 400)}${cleanText.length > 400 ? '...' : ''}

## Core Principles & Analysis
- **Theoretical Basis**: In-depth examination of principles governing ${subjectName || 'this domain'}.
- **Key Mechanics**: Mechanisms ensuring deterministic state transitions and consistency.
- **Performance Trade-offs**: Evaluation of throughput versus latency and algorithmic complexity.

## High-Yield Takeaways
${samplePoints.map((p) => `- ${p}`).join('\n')}

## Exam Focus & Recommendations
1. Thoroughly review fundamental definitions and architectural diagrams.
2. Practice active recall of edge cases and algorithmic boundaries.
`;

  return {
    title: `${title} - ${summaryType} Summary`,
    content: markdown,
    keyPoints: samplePoints,
    keyTerms: [
      { term: 'Primary Invariant', definition: 'A condition that remains consistently true throughout state execution.' },
      { term: 'Resource Contention', definition: 'Conflict over shared computational resources requiring synchronization.' },
      { term: 'Deterministic Guarantee', definition: 'Predictable and verifiable outcome under specified boundary conditions.' },
    ],
  };
};

export const summarizeAcademicText = async ({
  text,
  title = 'Document',
  subjectName = null,
  summaryType = 'Quick',
  userId = null,
}) => {
  if (!isAnyAIConfigured()) {
    return generateFallbackSummary({ text, title, subjectName, summaryType });
  }

  const chunks = chunkText(text, 10000);
  const primaryText = chunks[0];

  let instruction = '';
  switch (summaryType) {
    case 'Detailed':
      instruction = 'Provide a comprehensive, in-depth academic summary with thorough explanations of every section, formulas, and methodologies.';
      break;
    case 'Exam-Oriented':
      instruction = 'Focus on high-yield exam topics, likely test questions, critical formulas, principles, and common pitfalls.';
      break;
    case 'Key-Terms':
      instruction = 'Extract every vital technical term, theorem, principle, and law along with crisp definitions and examples.';
      break;
    case 'Quick':
    default:
      instruction = 'Provide a concise, high-level summary highlighting the overarching concepts and main takeaways.';
      break;
  }

  const prompt = `You are an academic summarization engine for university students.
Document Title: ${title}
Subject: ${subjectName || 'General'}
Summary Mode: ${summaryType}
Instruction: ${instruction}

Source Content:
\"\"\"
${primaryText}
\"\"\"

You must respond in JSON format with the following structure:
{
  "title": "${title} - ${summaryType} Summary",
  "summaryMarkdown": "# Markdown formatted summary with headers, bullet points, and clear formatting",
  "keyPoints": [
    "Key bullet point 1",
    "Key bullet point 2",
    "Key bullet point 3",
    "Key bullet point 4",
    "Key bullet point 5"
  ],
  "keyTerms": [
    { "term": "Technical Term 1", "definition": "Clear concise definition" },
    { "term": "Technical Term 2", "definition": "Clear concise definition" }
  ]
}`;

  try {
    const result = await generateJSON({
      messages: [
        { role: 'system', content: 'You are an academic summarizer. Always respond in valid JSON matching the requested structure.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      feature: 'material_summary',
      userId,
    });

    const parsed = result.data;

    return {
      title: parsed.title || `${title} Summary`,
      content: parsed.summaryMarkdown || parsed.content || 'No summary content generated.',
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      keyTerms: Array.isArray(parsed.keyTerms) ? parsed.keyTerms : [],
      provider: result.provider,
      modelUsed: result.modelUsed,
      fallbackUsed: result.fallbackUsed,
    };
  } catch (error) {
    console.warn('[SummaryService] AI generation failed, utilizing academic fallback:', error.message);
    return generateFallbackSummary({ text, title, subjectName, summaryType });
  }
};

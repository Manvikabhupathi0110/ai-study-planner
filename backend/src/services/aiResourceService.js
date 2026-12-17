import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';

const sanitizeSearchQuery = (str) => encodeURIComponent((str || '').trim().replace(/\s+/g, '+'));

const generateFallbackResources = ({ topicName, subjectName = '' }) => {
  const query = sanitizeSearchQuery(`${subjectName} ${topicName}`);
  const cleanTopicSlug = (topicName || 'concept').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  return [
    {
      title: `${topicName}: Comprehensive Guide & Explanations`,
      platform: 'GeeksforGeeks',
      type: 'Article',
      url: `https://www.geeksforgeeks.org/search/?q=${query}`,
      description: `In-depth academic tutorial explaining ${topicName} with diagrams, code walkthroughs, and practice problems.`,
      estimatedDurationMinutes: 20,
      difficulty: 'Intermediate',
    },
    {
      title: `${topicName}: Video Lecture & Visual Walkthrough`,
      platform: 'YouTube',
      type: 'Video',
      url: `https://www.youtube.com/results?search_query=${query}+lecture+explained`,
      description: `Step-by-step visual explanation breaking down the core principles, proofs, and examples for ${topicName}.`,
      estimatedDurationMinutes: 25,
      difficulty: 'Beginner',
    },
    {
      title: `${topicName} - Standard Reference Encyclopedia`,
      platform: 'Wikipedia',
      type: 'Documentation',
      url: `https://en.wikipedia.org/wiki/Special:Search?search=${query}`,
      description: `Peer-reviewed encyclopedic breakdown of formal definitions, history, and theoretical context for ${topicName}.`,
      estimatedDurationMinutes: 15,
      difficulty: 'Intermediate',
    },
    {
      title: `Interactive Practice & Exercises for ${topicName}`,
      platform: 'W3Schools / Interactive',
      type: 'Tutorial',
      url: `https://www.google.com/search?q=${query}+tutorial+documentation`,
      description: `Hands-on practice exercises and cheat sheets to solidify active recall of ${topicName}.`,
      estimatedDurationMinutes: 30,
      difficulty: 'Advanced',
    },
  ];
};

export const generateTopicResources = async ({
  topicName,
  subjectName = '',
  chapterName = '',
  userId = null,
}) => {
  if (!topicName) {
    throw new Error('Topic name is required to generate learning resources.');
  }

  if (!isAnyAIConfigured()) {
    return generateFallbackResources({ topicName, subjectName });
  }

  const prompt = `You are an academic learning curator.
Recommend 4 to 6 high-quality, verified educational learning resources for the following curriculum topic:
Subject: ${subjectName || 'Academic Course'}
Chapter: ${chapterName || 'General'}
Topic: ${topicName}

Requirements for Educational Resources:
1. Provide REAL, working, canonical URLs.
   - For GeeksforGeeks, use https://www.geeksforgeeks.org/... or search URL.
   - For YouTube videos/lectures, use authentic search or video links https://www.youtube.com/results?search_query=${sanitizeSearchQuery(`${subjectName} ${topicName}`)} or direct standard educational channels (e.g. MIT OCW, freeCodeCamp, CrashCourse).
   - For Documentation / Web, use MDN Web Docs (https://developer.mozilla.org/...) or official docs.
   - For Wikipedia, use https://en.wikipedia.org/wiki/Special:Search?search=${sanitizeSearchQuery(topicName)}.
2. NEVER output dead or non-existent fake URLs.
3. Classify resource types into: "Video", "Article", "Documentation", "Tutorial", "Practice".
4. Classify difficulty into: "Beginner", "Intermediate", "Advanced".

Output strict JSON matching this exact schema:
{
  "resources": [
    {
      "title": "Descriptive title of the resource",
      "platform": "YouTube" | "GeeksforGeeks" | "MDN Web Docs" | "W3Schools" | "Wikipedia" | "Official Docs",
      "type": "Video" | "Article" | "Documentation" | "Tutorial" | "Practice",
      "url": "https://...",
      "description": "Clear 1-2 sentence description explaining what students will learn from this specific resource",
      "estimatedDurationMinutes": 15,
      "difficulty": "Beginner" | "Intermediate" | "Advanced"
    }
  ]
}

Return JSON only. No markdown fences.`;

  try {
    const result = await generateJSON({
      messages: [
        {
          role: 'system',
          content: 'You are an educational resource curator. Always return strictly valid JSON matching the schema with verified URLs.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      feature: 'resource_generation',
      userId,
    });

    const parsed = result.data;
    if (!parsed || !Array.isArray(parsed.resources) || parsed.resources.length === 0) {
      throw new Error('AI returned an empty resources list.');
    }

    const validatedResources = parsed.resources.map((r, idx) => {
      let finalUrl = r.url?.trim();
      if (!finalUrl || !finalUrl.startsWith('http')) {
        const query = sanitizeSearchQuery(`${subjectName} ${topicName}`);
        finalUrl = `https://www.google.com/search?q=${query}`;
      }

      return {
        title: r.title || `${topicName} Reference ${idx + 1}`,
        platform: r.platform || 'Educational Reference',
        type: ['Video', 'Article', 'Documentation', 'Tutorial', 'Practice'].includes(r.type)
          ? r.type
          : 'Article',
        url: finalUrl,
        description: r.description || `Study material covering ${topicName}.`,
        estimatedDurationMinutes: Number(r.estimatedDurationMinutes) || 20,
        difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(r.difficulty)
          ? r.difficulty
          : 'Intermediate',
      };
    });

    return validatedResources;
  } catch (error) {
    console.warn('[ResourceService] AI generation failed, utilizing academic fallback:', error.message);
    return generateFallbackResources({ topicName, subjectName });
  }
};

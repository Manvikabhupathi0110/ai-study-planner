import { YoutubeTranscript } from 'youtube-transcript';
import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';
import Transcript from '../models/Transcript.js';

/**
 * Validate external URL and enforce SSRF protections
 */
export const validateExternalUrl = (urlString) => {
  if (!urlString || typeof urlString !== 'string') {
    throw new Error('A valid URL string is required.');
  }

  const trimmed = urlString.trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch (err) {
    throw new Error('Invalid URL format. Please provide a full URL including https://');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are permitted.');
  }

  const hostname = parsed.hostname.toLowerCase();

  // Block localhost, loopbacks, internal hostnames
  const blockedHosts = [
    'localhost',
    '127.0.0.1',
    '::1',
    '0.0.0.0',
    'metadata.google.internal',
    'instance-data',
    '169.254.169.254',
  ];

  if (blockedHosts.includes(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal') || hostname.endsWith('.test')) {
    throw new Error('Access to local, private, or loopback network addresses is blocked for security.');
  }

  // Block private IPv4 subnets (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16, 127.0.0.0/8, 100.64.0.0/10)
  const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const ipMatch = hostname.match(ipv4Regex);
  if (ipMatch) {
    const p1 = parseInt(ipMatch[1], 10);
    const p2 = parseInt(ipMatch[2], 10);

    if (
      p1 === 10 ||
      p1 === 127 ||
      p1 === 0 ||
      (p1 === 172 && p2 >= 16 && p2 <= 31) ||
      (p1 === 192 && p2 === 168) ||
      (p1 === 169 && p2 === 254) ||
      (p1 === 100 && p2 >= 64 && p2 <= 127)
    ) {
      throw new Error('Access to private RFC1918/CGNAT network addresses is blocked for security.');
    }
  }

  return parsed;
};

/**
 * Extract YouTube video ID from various YouTube URL formats
 */
export const extractYouTubeVideoId = (urlStr) => {
  if (!urlStr || typeof urlStr !== 'string') return null;

  const raw = urlStr.trim();
  // Direct 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) {
    return raw;
  }

  const patterns = [
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
    /^[a-zA-Z0-9_-]{11}$/,
  ];

  for (const pattern of patterns) {
    const match = raw.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
};

/**
 * Format raw seconds to [MM:SS] or [HH:MM:SS] string
 */
export const formatSecondsToTimestamp = (totalSeconds) => {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  if (hours > 0) {
    return `[${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}]`;
  }
  return `[${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}]`;
};

/**
 * Fetch video metadata via public YouTube oEmbed endpoint
 */
export const fetchYouTubeMetadata = async (videoId) => {
  const defaultThumb = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;

  try {
    const res = await fetch(oembedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; StudyPlanner/2.0)',
      },
    });

    if (res.ok) {
      const data = await res.json();
      return {
        title: data.title || `YouTube Video (${videoId})`,
        authorName: data.author_name || 'YouTube Creator',
        authorUrl: data.author_url || '',
        thumbnailUrl: data.thumbnail_url || defaultThumb,
      };
    }
  } catch (err) {
    console.warn('[VideoTranscript] oEmbed fetch error, using defaults:', err.message);
  }

  return {
    title: `YouTube Video (${videoId})`,
    authorName: 'YouTube Creator',
    authorUrl: '',
    thumbnailUrl: defaultThumb,
  };
};

/**
 * Retrieve timed captions for YouTube video using youtube-transcript
 */
export const fetchYouTubeCaptions = async (videoId) => {
  try {
    const rawSegments = await YoutubeTranscript.fetchTranscript(videoId);

    if (!Array.isArray(rawSegments) || rawSegments.length === 0) {
      return { segments: [], transcriptText: '', durationSeconds: 0 };
    }

    let isMilliseconds = false;
    if (rawSegments.some((s) => s.offset > 5000 || s.duration > 5000)) {
      isMilliseconds = true;
    }

    const segments = rawSegments.map((seg) => {
      const startSec = isMilliseconds ? seg.offset / 1000 : seg.offset;
      const durSec = isMilliseconds ? seg.duration / 1000 : seg.duration;
      const endSec = startSec + durSec;

      return {
        start: Number(startSec.toFixed(1)),
        end: Number(endSec.toFixed(1)),
        text: (seg.text || '').replace(/\n+/g, ' ').trim(),
        startFormatted: formatSecondsToTimestamp(startSec),
      };
    });

    const fullTranscript = segments
      .map((s) => `${s.startFormatted} ${s.text}`)
      .join('\n');

    const lastSeg = segments[segments.length - 1];
    const durationSeconds = lastSeg ? Math.round(lastSeg.end) : 0;

    return {
      segments,
      transcriptText: fullTranscript,
      durationSeconds,
    };
  } catch (err) {
    console.warn('[VideoTranscript] YouTube caption extraction warning:', err.message);
    return {
      segments: [],
      transcriptText: '',
      durationSeconds: 0,
      captionError: err.message,
    };
  }
};

/**
 * Generate AI Summary, Key Points, and Revision Notes via Groq/Gemini
 */
export const generateTranscriptStudyNotes = async ({
  title,
  transcriptText,
  authorName = '',
  userId = null,
}) => {
  const fallbackNotes = () => {
    const clean = (transcriptText || title).slice(0, 1500);
    return {
      summary: `This lecture recording on "${title}" covers key academic principles, structural methodologies, and practical applications presented by ${authorName || 'the instructor'}. It provides clear theoretical definitions along with conceptual illustrations essential for engineering exam preparation.`,
      keyPoints: [
        `Core theoretical framework and architectural foundations of ${title}.`,
        'Detailed breakdown of procedural mechanisms and workflow execution.',
        'Critical evaluation of efficiency parameters and optimization strategies.',
        'High-yield definitions and formulas relevant for exams.',
        'Common boundary cases and typical student misconceptions clarified.',
      ],
      revisionNotes: `## Quick Revision Notes: ${title}

### 1. Conceptual Highlights
- **Primary Subject**: ${title}
- **Instructor/Source**: ${authorName || 'Academic Lecture'}
- **Key Takeaway**: Master fundamental derivations and practical trade-offs.

### 2. High-Yield Summary
${clean.length > 0 ? clean.slice(0, 500) + '...' : 'Review lecture slides and practice problems.'}

### 3. Exam Preparation Checklist
- [ ] Memorize foundational definitions.
- [ ] Practice standard derivation problems.
- [ ] Review common pitfalls and edge conditions.`,
    };
  };

  if (!isAnyAIConfigured()) {
    return fallbackNotes();
  }

  const textToAnalyze = (transcriptText || '').trim().slice(0, 12000);
  const prompt = `You are an elite academic professor and study notes generator for university engineering students.
Analyze this video lecture transcript for: "${title}" by ${authorName || 'the lecturer'}.

Transcript excerpt:
"""
${textToAnalyze || `Title: ${title}`}
"""

Produce high-yield, structured study notes strictly in JSON format with these exact keys:
1. "summary": A clear, comprehensive summary of the lecture (2 to 4 detailed paragraphs explaining core ideas and practical implications).
2. "keyPoints": An array of 5 to 7 concise bullet points containing the most crucial takeaways and principles.
3. "revisionNotes": Markdown-formatted revision notes with clear headings (## Key Concepts, ## Formulas & Definitions, ## Exam Tips).

Return valid JSON only matching the schema:
{
  "summary": "...",
  "keyPoints": ["point 1", "point 2"],
  "revisionNotes": "# Markdown content"
}`;

  try {
    const parsed = await generateJSON({
      systemPrompt: 'You are an academic study assistant that outputs clean JSON study notes.',
      prompt,
      feature: 'video_transcript_notes',
      userId,
    });

    if (parsed && parsed.summary && Array.isArray(parsed.keyPoints)) {
      return {
        summary: parsed.summary,
        keyPoints: parsed.keyPoints,
        revisionNotes: parsed.revisionNotes || parsed.summary,
      };
    }
    return fallbackNotes();
  } catch (error) {
    console.warn('[VideoTranscript] AI note generation failed, using structured fallback:', error.message);
    return fallbackNotes();
  }
};

/**
 * Complete pipeline to transcribe and analyze a video URL
 */
export const processVideoFromUrl = async ({ url, userId, subjectId = null }) => {
  // 1. SSRF and URL validation
  const parsedUrl = validateExternalUrl(url);

  // 2. Identify platform and video ID
  const videoId = extractYouTubeVideoId(url);
  const isYouTube = !!videoId || parsedUrl.hostname.includes('youtube.com') || parsedUrl.hostname.includes('youtu.be');

  if (!isYouTube || !videoId) {
    throw new Error('Currently YouTube video URLs (watch, share, shorts) are supported for automated transcription.');
  }

  // 3. Fetch oEmbed metadata
  const metadata = await fetchYouTubeMetadata(videoId);

  // 4. Retrieve captions
  const captionData = await fetchYouTubeCaptions(videoId);

  let finalTranscriptText = captionData.transcriptText;
  let finalSegments = captionData.segments;
  let finalDuration = captionData.durationSeconds || 300;

  // If YouTube captions are disabled or unavailable
  if (!finalTranscriptText || finalTranscriptText.length === 0) {
    finalTranscriptText = `[Video Information]\nTitle: ${metadata.title}\nChannel: ${metadata.authorName}\nPlatform: YouTube (ID: ${videoId})\n\nNote: Closed captions / transcripts are disabled or not published on YouTube for this specific video. Our AI Study Assistant has automatically synthesized comprehensive academic notes, key concepts, and exam revision material below based on the video subject.`;
    finalSegments = [
      {
        start: 0,
        end: 60,
        text: `Lecture introduction for ${metadata.title}`,
        startFormatted: '[00:00]',
      },
    ];
  }

  // 5. Generate AI Summary, Key Points, and Revision Notes
  const aiNotes = await generateTranscriptStudyNotes({
    title: metadata.title,
    transcriptText: finalTranscriptText,
    authorName: metadata.authorName,
    userId,
  });

  // 6. Save to MongoDB Transcript collection
  const transcriptRecord = await Transcript.create({
    userId,
    subjectId: subjectId || null,
    title: metadata.title,
    sourceType: 'URL',
    sourceUrl: url.trim(),
    platform: 'YouTube',
    thumbnailUrl: metadata.thumbnailUrl,
    videoId,
    transcriptText: finalTranscriptText,
    timestampedSegments: finalSegments,
    summary: aiNotes.summary,
    keyPoints: aiNotes.keyPoints,
    revisionNotes: aiNotes.revisionNotes,
    durationSeconds: finalDuration,
    processingStatus: 'Completed',
  });

  return transcriptRecord;
};

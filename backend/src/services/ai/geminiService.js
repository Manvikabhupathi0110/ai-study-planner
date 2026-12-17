import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import path from 'path';

let geminiClient = null;

export const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey.startsWith('AIza_your_')) {
    const error = new Error('Google Gemini API key is not configured. Please add GEMINI_API_KEY to backend/.env');
    error.status = 401;
    error.code = 'GEMINI_KEY_MISSING';
    throw error;
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenerativeAI(apiKey);
  }

  return geminiClient;
};

export const isGeminiConfigured = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  return Boolean(apiKey && apiKey.trim() !== '' && !apiKey.startsWith('AIza_your_'));
};

export const getGeminiModel = () => {
  return process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
};

let mockChatCompletion = null;
export const _setMockChatCompletion = (fn) => {
  mockChatCompletion = fn;
};
export const _resetMockChatCompletion = () => {
  mockChatCompletion = null;
};

/**
 * Execute chat/text generation via Google Gemini SDK
 */
export const generateChatCompletion = async ({
  messages,
  responseFormat = null,
  temperature = 0.4,
  model = null,
  timeoutMs = 30000,
}) => {
  if (mockChatCompletion) {
    return await mockChatCompletion({ messages, responseFormat, temperature, model, timeoutMs });
  }

  const genAI = getGeminiClient();
  const selectedModel = model || getGeminiModel();

  // Extract system instruction if present
  let systemInstruction = undefined;
  const nonSystemMessages = [];

  for (const msg of messages) {
    if (msg.role === 'system') {
      systemInstruction = msg.content;
    } else {
      nonSystemMessages.push(msg);
    }
  }

  const modelOptions = {
    model: selectedModel,
    generationConfig: {
      temperature,
    },
  };

  if (systemInstruction) {
    modelOptions.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  if (responseFormat?.type === 'json_object') {
    modelOptions.generationConfig.responseMimeType = 'application/json';
  }

  const geminiModelInstance = genAI.getGenerativeModel(modelOptions);

  // Convert standard messages into Gemini format
  // Format: contents: [{ role: 'user'|'model', parts: [{ text }] }]
  const contents = nonSystemMessages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  if (contents.length === 0) {
    contents.push({ role: 'user', parts: [{ text: 'Hello' }] });
  }

  const startTime = Date.now();

  // Promise with timeout
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => {
      const err = new Error(`Gemini request timed out after ${timeoutMs}ms`);
      err.status = 504;
      err.code = 'ETIMEDOUT';
      reject(err);
    }, timeoutMs)
  );

  const requestPromise = geminiModelInstance.generateContent({ contents });
  const result = await Promise.race([requestPromise, timeoutPromise]);

  const durationMs = Date.now() - startTime;
  const response = result.response;
  const content = response.text() || '';
  const usage = response.usageMetadata || {};

  return {
    content,
    inputTokens: usage.promptTokenCount || 0,
    outputTokens: usage.candidatesTokenCount || 0,
    totalTokens: usage.totalTokenCount || (usage.promptTokenCount || 0) + (usage.candidatesTokenCount || 0),
    modelUsed: selectedModel,
    provider: 'gemini',
    durationMs,
  };
};

/**
 * Execute audio transcription via Gemini multimodal input
 */
export const generateAudioTranscription = async ({
  filePath,
  model = null,
  timeoutMs = 45000,
}) => {
  const genAI = getGeminiClient();
  const selectedModel = model || getGeminiModel();

  if (!fs.existsSync(filePath)) {
    throw new Error(`Audio file does not exist at ${filePath}`);
  }

  const ext = path.extname(filePath).toLowerCase();
  let mimeType = 'audio/mp3';
  if (ext === '.wav') mimeType = 'audio/wav';
  else if (ext === '.ogg') mimeType = 'audio/ogg';
  else if (ext === '.m4a') mimeType = 'audio/mp4';

  const audioBuffer = fs.readFileSync(filePath);
  const base64Audio = audioBuffer.toString('base64');

  const geminiModelInstance = genAI.getGenerativeModel({
    model: selectedModel,
  });

  const prompt = 'Please provide an exact and complete transcription of this audio lecture. Output only the transcribed speech text without commentary or preamble.';

  const startTime = Date.now();
  const result = await geminiModelInstance.generateContent({
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: base64Audio,
            },
          },
        ],
      },
    ],
  });
  const durationMs = Date.now() - startTime;

  const text = result.response.text() || '';
  const stats = fs.statSync(filePath);

  return {
    text,
    durationSeconds: Math.max(60, Math.round(stats.size / 16000)),
    language: 'en',
    modelUsed: selectedModel,
    provider: 'gemini',
    durationMs,
  };
};

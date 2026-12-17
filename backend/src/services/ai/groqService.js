import Groq from 'groq-sdk';
import fs from 'fs';

let groqClient = null;

export const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey.startsWith('gsk_your_')) {
    const error = new Error('Groq API key is not configured. Please add GROQ_API_KEY to backend/.env');
    error.status = 401;
    error.code = 'GROQ_KEY_MISSING';
    throw error;
  }

  if (!groqClient || groqClient.apiKey !== apiKey) {
    groqClient = new Groq({ apiKey });
  }

  return groqClient;
};

export const isGroqConfigured = () => {
  const apiKey = process.env.GROQ_API_KEY;
  return Boolean(apiKey && apiKey.trim() !== '' && !apiKey.startsWith('gsk_your_'));
};

export const getGroqModel = () => {
  return process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
};

export const getGroqAudioModel = () => {
  return process.env.GROQ_AUDIO_MODEL || 'whisper-large-v3-turbo';
};

let mockChatCompletion = null;
export const _setMockChatCompletion = (fn) => {
  mockChatCompletion = fn;
};
export const _resetMockChatCompletion = () => {
  mockChatCompletion = null;
};

/**
 * Execute chat completion via Groq SDK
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

  const groq = getGroqClient();
  const selectedModel = model || getGroqModel();

  const options = {
    model: selectedModel,
    messages,
    temperature,
  };

  if (responseFormat?.type === 'json_object') {
    options.response_format = { type: 'json_object' };
  }

  const startTime = Date.now();
  const response = await groq.chat.completions.create(options, {
    timeout: timeoutMs,
  });
  const durationMs = Date.now() - startTime;

  const content = response.choices?.[0]?.message?.content || '';
  const usage = response.usage || {};

  return {
    content,
    inputTokens: usage.prompt_tokens || 0,
    outputTokens: usage.completion_tokens || 0,
    totalTokens: usage.total_tokens || (usage.prompt_tokens || 0) + (usage.completion_tokens || 0),
    modelUsed: selectedModel,
    provider: 'groq',
    durationMs,
  };
};

/**
 * Execute audio transcription via Groq Whisper API
 */
export const generateAudioTranscription = async ({
  filePath,
  model = null,
  timeoutMs = 45000,
}) => {
  const groq = getGroqClient();
  const selectedModel = model || getGroqAudioModel();

  if (!fs.existsSync(filePath)) {
    throw new Error(`Audio file does not exist at ${filePath}`);
  }

  const fileStream = fs.createReadStream(filePath);
  const startTime = Date.now();
  const transcription = await groq.audio.transcriptions.create(
    {
      file: fileStream,
      model: selectedModel,
      response_format: 'verbose_json',
    },
    { timeout: timeoutMs }
  );
  const durationMs = Date.now() - startTime;

  return {
    text: transcription.text || '',
    durationSeconds: Math.round(transcription.duration || 0),
    language: transcription.language || 'en',
    modelUsed: selectedModel,
    provider: 'groq',
    durationMs,
  };
};

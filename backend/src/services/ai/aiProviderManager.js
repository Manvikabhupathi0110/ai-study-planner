import * as groqService from './groqService.js';
import * as geminiService from './geminiService.js';
import { isAuthenticationError, isFallbackEligible, executeWithRetry } from './aiFallbackHandler.js';
import AIUsageLog from '../../models/AIUsageLog.js';

export const getPrimaryProvider = () => process.env.AI_PRIMARY_PROVIDER || 'groq';
export const getFallbackProvider = () => process.env.AI_FALLBACK_PROVIDER || 'gemini';
export const getMaxRetries = () => parseInt(process.env.AI_MAX_RETRIES || '2', 10);
export const getRequestTimeout = () => parseInt(process.env.AI_REQUEST_TIMEOUT || '30000', 10);

/**
 * Persist AI token usage and provider statistics to MongoDB Atlas
 */
const recordUsage = async ({
  userId = null,
  feature = 'general_ai',
  provider,
  model,
  promptTokens = 0,
  completionTokens = 0,
  totalTokens = 0,
  responseTimeMs = 0,
  status = 'success',
  fallbackUsed = false,
  fallbackReason = null,
}) => {
  try {
    await AIUsageLog.create({
      userId,
      feature,
      provider,
      model,
      promptTokens,
      completionTokens,
      totalTokens,
      responseTimeMs,
      status,
      fallbackUsed,
      fallbackReason,
    });
  } catch (err) {
    // Non-blocking log persistence failure
    console.warn('[AIProviderManager] Could not persist usage log to MongoDB:', err.message);
  }
};

/**
 * Generate chat completion with automatic Groq -> Gemini fallback
 */
export const generateCompletion = async ({
  messages,
  responseFormat = null,
  temperature = 0.4,
  feature = 'study_assistant',
  userId = null,
  forceProvider = null,
}) => {
  const primaryName = forceProvider || getPrimaryProvider();
  const fallbackName = getFallbackProvider();
  const timeoutMs = getRequestTimeout();
  const maxRetries = getMaxRetries();

  let primaryError = null;

  // 1. Attempt Primary Provider (Groq)
  if (primaryName === 'groq' && groqService.isGroqConfigured()) {
    try {
      const res = await executeWithRetry(
        () => groqService.generateChatCompletion({ messages, responseFormat, temperature, timeoutMs }),
        { maxRetries, providerName: 'groq' }
      );

      await recordUsage({
        userId,
        feature,
        provider: 'groq',
        model: res.modelUsed,
        promptTokens: res.inputTokens,
        completionTokens: res.outputTokens,
        totalTokens: res.totalTokens,
        responseTimeMs: res.durationMs,
        status: 'success',
        fallbackUsed: false,
      });

      return {
        ...res,
        fallbackUsed: false,
        fallbackReason: null,
      };
    } catch (err) {
      primaryError = err;
      console.warn(`[AIProviderManager] Groq primary execution failed: ${err.message}`);

      // If authentication error, fail immediately without fallback pollution
      if (isAuthenticationError(err)) {
        await recordUsage({
          userId,
          feature,
          provider: 'groq',
          model: groqService.getGroqModel(),
          status: 'failed',
          fallbackUsed: false,
        });
        const configErr = new Error(`Groq Authentication Failed: ${err.message}. Please verify your GROQ_API_KEY in backend/.env`);
        configErr.status = 401;
        throw configErr;
      }

      // Check fallback eligibility
      if (!isFallbackEligible(err)) {
        await recordUsage({
          userId,
          feature,
          provider: 'groq',
          model: groqService.getGroqModel(),
          status: 'failed',
          fallbackUsed: false,
        });
        throw err;
      }
    }
  } else if (!groqService.isGroqConfigured()) {
    primaryError = new Error('Groq API key is not configured');
    console.info('[AIProviderManager] Groq is unconfigured, evaluating fallback to secondary provider...');
  }

  // 2. Attempt Secondary Provider (Google Gemini)
  if (fallbackName === 'gemini' && geminiService.isGeminiConfigured()) {
    try {
      console.info(
        `[AIProviderManager] Routing request to secondary provider (Gemini). Reason: ${primaryError?.message || 'Primary unavailable'}`
      );
      const res = await executeWithRetry(
        () => geminiService.generateChatCompletion({ messages, responseFormat, temperature, timeoutMs }),
        { maxRetries: 1, providerName: 'gemini' }
      );

      await recordUsage({
        userId,
        feature,
        provider: 'gemini',
        model: res.modelUsed,
        promptTokens: res.inputTokens,
        completionTokens: res.outputTokens,
        totalTokens: res.totalTokens,
        responseTimeMs: res.durationMs,
        status: 'fallback',
        fallbackUsed: true,
        fallbackReason: primaryError?.message || 'Groq unconfigured',
      });

      return {
        ...res,
        fallbackUsed: true,
        fallbackReason: primaryError?.message || 'Primary provider failed',
      };
    } catch (geminiErr) {
      console.error(`[AIProviderManager] Gemini fallback execution failed: ${geminiErr.message}`);
      await recordUsage({
        userId,
        feature,
        provider: 'gemini',
        model: geminiService.getGeminiModel(),
        status: 'failed',
        fallbackUsed: true,
        fallbackReason: `Primary: ${primaryError?.message} | Secondary: ${geminiErr.message}`,
      });

      if (isAuthenticationError(geminiErr)) {
        const configErr = new Error(`Gemini Authentication Failed: ${geminiErr.message}. Please verify your GEMINI_API_KEY in backend/.env`);
        configErr.status = 401;
        throw configErr;
      }
    }
  }

  // If both providers failed or are unconfigured
  const combinedMessage = `Both AI providers are currently unavailable. Primary (Groq): ${primaryError?.message || 'Not configured'}. Secondary (Gemini): ${geminiService.isGeminiConfigured() ? 'Failed' : 'Not configured'}.`;
  const bothFailedErr = new Error(combinedMessage);
  bothFailedErr.status = 503;
  bothFailedErr.code = 'ALL_PROVIDERS_UNAVAILABLE';
  throw bothFailedErr;
};

/**
 * Generate validated JSON object with fallback support
 */
export const generateJSON = async ({
  messages,
  temperature = 0.3,
  feature = 'json_generation',
  userId = null,
  forceProvider = null,
}) => {
  const result = await generateCompletion({
    messages,
    responseFormat: { type: 'json_object' },
    temperature,
    feature,
    userId,
    forceProvider,
  });

  let raw = (result.content || '').trim();
  if (raw.startsWith('```json')) {
    raw = raw.replace(/^```json\s*/, '').replace(/```$/, '').trim();
  } else if (raw.startsWith('```')) {
    raw = raw.replace(/^```\s*/, '').replace(/```$/, '').trim();
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      data: parsed,
      ...result,
    };
  } catch (err) {
    const firstBrace = raw.indexOf('{');
    const lastBrace = raw.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const extracted = raw.slice(firstBrace, lastBrace + 1);
      const parsed = JSON.parse(extracted);
      return {
        data: parsed,
        ...result,
      };
    }
    throw new Error(`Failed to parse AI JSON response: ${err.message}. Content snippet: ${raw.slice(0, 150)}`);
  }
};

/**
 * Transcribe audio file with Groq Whisper -> Gemini fallback
 */
export const transcribeAudio = async ({
  filePath,
  title = 'Audio Recording',
  feature = 'audio_transcript',
  userId = null,
}) => {
  let primaryError = null;

  if (groqService.isGroqConfigured()) {
    try {
      const res = await groqService.generateAudioTranscription({ filePath });
      await recordUsage({
        userId,
        feature,
        provider: 'groq',
        model: res.modelUsed,
        responseTimeMs: res.durationMs,
        status: 'success',
        fallbackUsed: false,
      });
      return {
        ...res,
        fallbackUsed: false,
        fallbackReason: null,
      };
    } catch (err) {
      primaryError = err;
      console.warn(`[AIProviderManager] Groq Whisper failed: ${err.message}. Trying Gemini fallback...`);
      if (isAuthenticationError(err)) {
        throw err;
      }
    }
  }

  if (geminiService.isGeminiConfigured()) {
    try {
      const res = await geminiService.generateAudioTranscription({ filePath });
      await recordUsage({
        userId,
        feature,
        provider: 'gemini',
        model: res.modelUsed,
        responseTimeMs: res.durationMs,
        status: 'fallback',
        fallbackUsed: true,
        fallbackReason: primaryError?.message || 'Groq unconfigured',
      });
      return {
        ...res,
        fallbackUsed: true,
        fallbackReason: primaryError?.message || 'Primary audio transcription failed',
      };
    } catch (geminiErr) {
      console.error(`[AIProviderManager] Gemini audio transcription failed: ${geminiErr.message}`);
    }
  }

  const err = new Error('All audio transcription providers are currently unavailable.');
  err.status = 503;
  throw err;
};

/**
 * Query current provider statuses
 */
export const getProviderStatus = () => {
  return {
    primaryProvider: getPrimaryProvider(),
    fallbackProvider: getFallbackProvider(),
    groq: {
      configured: groqService.isGroqConfigured(),
      model: groqService.getGroqModel(),
    },
    gemini: {
      configured: geminiService.isGeminiConfigured(),
      model: geminiService.getGeminiModel(),
    },
  };
};

export const isAnyAIConfigured = () => {
  return groqService.isGroqConfigured() || geminiService.isGeminiConfigured();
};

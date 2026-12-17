/**
 * AI Fallback and Error Decision Logic
 */

export const isAuthenticationError = (error) => {
  const status = error.status || error.statusCode || error.response?.status;
  if (status === 401 || status === 403) return true;

  const code = error.code || '';
  if (code === 'GROQ_KEY_MISSING' || code === 'GEMINI_KEY_MISSING') return true;

  const msg = (error.message || '').toLowerCase();
  if (
    msg.includes('invalid api key') ||
    msg.includes('api key not found') ||
    msg.includes('unauthorized') ||
    msg.includes('authentication') ||
    msg.includes('permission denied') ||
    msg.includes('forbidden')
  ) {
    return true;
  }

  return false;
};

export const isClientInputError = (error) => {
  const status = error.status || error.statusCode || error.response?.status;
  if (status === 400) return true;

  const msg = (error.message || '').toLowerCase();
  if (msg.includes('bad request') || msg.includes('malformed')) return true;

  return false;
};

/**
 * Returns true if error is eligible for automated provider fallback
 */
export const isFallbackEligible = (error) => {
  // Never fallback on auth errors (report configuration error instead)
  if (isAuthenticationError(error)) {
    return false;
  }

  // Never fallback on malformed client input
  if (isClientInputError(error)) {
    return false;
  }

  const status = error.status || error.statusCode || error.response?.status;

  // Rate limits (429)
  if (status === 429) return true;

  // Server errors (500, 502, 503, 504)
  if (status >= 500 && status <= 504) return true;

  // Network / Socket / Timeout errors
  const code = error.code || '';
  const networkCodes = ['ETIMEDOUT', 'ECONNRESET', 'ENOTFOUND', 'ECONNREFUSED', 'EAI_AGAIN'];
  if (networkCodes.includes(code)) return true;

  // String match heuristics
  const msg = (error.message || '').toLowerCase();
  const retryablePhrases = [
    'rate limit',
    'rate_limit',
    'quota',
    'credits remaining',
    'too many requests',
    'timed out',
    'timeout',
    'network',
    'fetch failed',
    'service unavailable',
    'bad gateway',
    'gateway timeout',
    'overloaded',
    'capacity exceeded',
    'connection error',
  ];

  return retryablePhrases.some((phrase) => msg.includes(phrase));
};

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Execute an operation with limited retries and exponential backoff
 */
export const executeWithRetry = async (
  fn,
  {
    maxRetries = 2,
    baseDelayMs = 800,
    providerName = 'provider',
    shouldRetry = (err) => isFallbackEligible(err) && (err.status !== 429), // Fallback immediately on 429
  } = {}
) => {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      attempt++;
      if (attempt > maxRetries || !shouldRetry(error)) {
        throw error;
      }

      const jitter = Math.floor(Math.random() * 200);
      const delay = baseDelayMs * Math.pow(2, attempt - 1) + jitter;
      console.warn(
        `[${providerName}] Transient error encountered (attempt ${attempt}/${maxRetries}): ${error.message}. Retrying in ${delay}ms...`
      );
      await sleep(delay);
    }
  }
};

import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const resilientFetch = async (input, init) => {
  const maxRetries = 2;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetch(input, init);
      if (RETRYABLE_STATUS.has(response.status) && attempt < maxRetries) {
        await sleep(150 * (attempt + 1));
        continue;
      }
      return response;
    } catch (error) {
      const code = error?.cause?.code || error?.code;
      const message = String(error?.message || '').toLowerCase();
      const isRetryableNetworkError =
        code === 'UND_ERR_CONNECT_TIMEOUT' ||
        message.includes('fetch failed') ||
        message.includes('connect timeout') ||
        message.includes('network');

      if (!isRetryableNetworkError || attempt >= maxRetries) {
        throw error;
      }

      await sleep(150 * (attempt + 1));
    }
  }

  throw new Error('Unexpected fetch retry failure');
};

export const supabaseAnon = createClient(env.supabaseUrl, env.supabaseAnonKey, {
  global: { fetch: resilientFetch }
});
export const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  global: { fetch: resilientFetch }
});

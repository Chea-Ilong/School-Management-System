import dotenv from 'dotenv';

dotenv.config();

const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:4200',
  trustProxy: process.env.TRUST_PROXY === 'true',
  storageMaterialsBucket: process.env.STORAGE_MATERIALS_BUCKET || 'school-materials',
  storageSubmissionsBucket: process.env.STORAGE_SUBMISSIONS_BUCKET || 'school-submissions',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES || 10 * 1024 * 1024),
  responseCacheTtlMs: Number(process.env.RESPONSE_CACHE_TTL_MS || 10_000),
  responseCacheMaxEntries: Number(process.env.RESPONSE_CACHE_MAX_ENTRIES || 2_000),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  rateLimitDefaultMax: Number(process.env.RATE_LIMIT_DEFAULT_MAX || 300),
  rateLimitStrictMax: Number(process.env.RATE_LIMIT_STRICT_MAX || 60),
  rateLimitMessagingMax: Number(process.env.RATE_LIMIT_MESSAGING_MAX || 600),
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY
};

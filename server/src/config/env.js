import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEV_JWT_SECRET = 'habitatx_dev_jwt_secret_change_in_production_2026';
const PLACEHOLDER_SECRETS = new Set([
  DEV_JWT_SECRET,
  'replace_with_a_strong_64_char_secret_key',
  'changeme',
  'secret',
]);

function parseOrigins(rawClientUrl, rawCorsOrigins) {
  const combined = [rawClientUrl || 'http://localhost:5173', rawCorsOrigins || '']
    .join(',')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return Array.from(new Set(combined));
}

function parseTrustProxy(rawValue, nodeEnv) {
  if (rawValue === undefined || rawValue === '') {
    return nodeEnv === 'production' ? 1 : false;
  }
  const normalized = String(rawValue).trim().toLowerCase();
  if (normalized === 'false' || normalized === '0') return false;
  if (normalized === 'true') return true;
  const num = Number(normalized);
  return Number.isInteger(num) && num >= 0 ? num : rawValue;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const allowedOrigins = parseOrigins(process.env.CLIENT_URL, process.env.CORS_ORIGINS);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/habitatx',
  jwtSecret: process.env.JWT_SECRET || DEV_JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: allowedOrigins[0] || 'http://localhost:5173',
  allowedOrigins,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY, nodeEnv),
  aiProvider: process.env.AI_PROVIDER || 'groq',
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS) || 15000,
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
};

export function isOriginAllowed(origin) {
  if (!origin) return true;
  const normalized = origin.trim().replace(/\/+$/, '');
  if (env.nodeEnv !== 'production' && env.allowedOrigins.includes('*')) {
    return true;
  }
  return env.allowedOrigins.includes(normalized);
}

export function validateProductionEnv() {
  if (env.nodeEnv !== 'production') return;

  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || secret.length < 32 || PLACEHOLDER_SECRETS.has(secret)) {
    throw new Error(
      'FATAL: JWT_SECRET must be set to a unique random secret (>= 32 characters) when NODE_ENV=production.'
    );
  }

  if (env.allowedOrigins.includes('*')) {
    throw new Error('FATAL: Wildcard CORS origin (*) is not permitted in production.');
  }

  if (!process.env.MONGODB_URI) {
    console.warn('[HabitatX] Warning: MONGODB_URI is not set in production; using local fallback URI.');
  }
}

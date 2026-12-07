import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const env = parseEnv({
  ...process.env,
  NODE_ENV: process.env.NODE_ENV || 'production',
  TRUST_PROXY: 'true',
});

const app = createApp({ env, rootDir });

export default app;

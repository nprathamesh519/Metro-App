import { createApp } from './app.js';
import { env } from './config/env.js';

const listenPort = env.NODE_ENV === 'production' ? env.PORT : env.API_PORT;
const app = createApp({ env });

const server = app.listen(listenPort, '0.0.0.0', () => {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      event: 'server_started',
      environment: env.NODE_ENV,
      host: '0.0.0.0',
      port: listenPort,
      geminiConfigured:
        Boolean(env.GEMINI_API_KEY || env.GEMINI_API_KEY_1 || env.GEMINI_API_KEY_2 || env.GEMINI_API_KEY_3 || env.GEMINI_API_KEY_4) ||
        Boolean(env.GROQ_API_KEY || (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN) || env.OPENROUTER_API_KEY) ||
        (env.GOOGLE_GENAI_USE_VERTEXAI && Boolean(env.GOOGLE_CLOUD_PROJECT)),
      fallbackEnabled: env.AI_FALLBACK_ENABLED,
      geminiMode: env.GOOGLE_GENAI_USE_VERTEXAI
        ? 'vertex-ai'
        : env.GEMINI_API_KEY || env.GEMINI_API_KEY_1
          ? 'gemini-api'
          : 'multi-provider-or-none',
      geminiModel: env.GEMINI_MODEL,
    }),
  );
  if (!env.GEMINI_API_KEY && !env.GEMINI_API_KEY_1 && !env.GROQ_API_KEY && !env.CLOUDFLARE_API_TOKEN && !env.OPENROUTER_API_KEY) {
    console.warn('[MetroMitra AI] No AI provider API keys configured — deterministic RouteEngine, RecoveryEngine, EmergencyService, and offline capabilities remain active.');
  }
});

function shutdown(signal: string): void {
  console.info(JSON.stringify({ timestamp: new Date().toISOString(), event: 'shutdown', signal }));
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

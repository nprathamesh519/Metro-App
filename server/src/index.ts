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
        Boolean(env.GEMINI_API_KEY) ||
        (env.GOOGLE_GENAI_USE_VERTEXAI && Boolean(env.GOOGLE_CLOUD_PROJECT)),
      geminiMode: env.GOOGLE_GENAI_USE_VERTEXAI
        ? 'vertex-ai'
        : env.GEMINI_API_KEY
          ? 'gemini-api'
          : 'none',
      geminiModel: env.GEMINI_MODEL,
    }),
  );
});

function shutdown(signal: string): void {
  console.info(JSON.stringify({ timestamp: new Date().toISOString(), event: 'shutdown', signal }));
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

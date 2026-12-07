import type {
  AiCapability,
  AiProviderFamily,
  ProviderSlotConfig,
} from './aiProviderTypes.js';

export function resolveModelCapabilities(
  family: AiProviderFamily,
  modelName: string,
): Set<AiCapability> {
  const normalized = modelName.toLowerCase();

  if (family === 'gemini') {
    return new Set<AiCapability>([
      'text_generation',
      'structured_json',
      'function_calling',
      'image_understanding',
      'ocr_visual',
      'audio_understanding',
      'multilingual_text',
    ]);
  }

  if (family === 'groq') {
    const caps = new Set<AiCapability>([
      'text_generation',
      'structured_json',
      'multilingual_text',
    ]);
    const supportsTools =
      /llama-3\.3|llama-3\.1|llama3-|mixtral|qwen|gemma2|deepseek|gpt-oss/i.test(normalized) ||
      /llama-4/i.test(normalized);
    if (supportsTools) {
      caps.add('function_calling');
    }
    const supportsVision = /vision|llava|llama-4-scout|llama-4-maverick|llama-3\.2-.*-vision/i.test(
      normalized,
    );
    if (supportsVision) {
      caps.add('image_understanding');
      caps.add('ocr_visual');
    }
    // Groq API also hosts whisper-large-v3-turbo for audio transcription alongside modern chat models
    if (/gpt-oss|qwen|whisper|llama-4/i.test(normalized)) {
      caps.add('audio_understanding');
    }
    return caps;
  }

  if (family === 'cloudflare') {
    const caps = new Set<AiCapability>([
      'text_generation',
      'structured_json',
      'multilingual_text',
    ]);
    if (/llava|vision|llama-3\.2-11b-vision|llama-4/i.test(normalized)) {
      caps.add('image_understanding');
      caps.add('ocr_visual');
    }
    // Note: Workers AI REST @cf/ text models do not consistently guarantee OpenAI-style multi-turn function calling
    if (/hermes-2-pro|functionary/i.test(normalized)) {
      caps.add('function_calling');
    }
    return caps;
  }

  // OpenRouter: verify capabilities conservatively by model family; never assume free text models support image/audio
  const openRouterCaps = new Set<AiCapability>([
    'text_generation',
    'structured_json',
    'multilingual_text',
  ]);
  const isGeminiOnOr = normalized.includes('google/gemini');
  const isVisionOnOr =
    isGeminiOnOr ||
    /vision|vl\b|gpt-4o|claude-3|pixtral|llama-3\.2-11b-vision|llama-3\.2-90b-vision|llama-4|gemma-4|nemotron.*omni|openrouter\/free/i.test(
      normalized,
    );
  const supportsToolCallsOnOr =
    !/\:free$/i.test(normalized) ||
    /llama-3\.3|llama-3\.1|qwen|mistral|gemini|gemma-4|deepseek|nemotron|openrouter\/free/i.test(
      normalized,
    );

  if (supportsToolCallsOnOr) {
    openRouterCaps.add('function_calling');
  }
  if (isVisionOnOr) {
    openRouterCaps.add('image_understanding');
    openRouterCaps.add('ocr_visual');
  }
  if (isGeminiOnOr || /nemotron.*omni/i.test(normalized)) {
    openRouterCaps.add('audio_understanding');
  }

  return openRouterCaps;
}

export class AiCapabilityManager {
  public supportsAll(
    slot: ProviderSlotConfig,
    requiredCapabilities: readonly AiCapability[],
  ): { ok: boolean; missing: AiCapability[] } {
    const missing = requiredCapabilities.filter((cap) => !slot.supportedCapabilities.has(cap));
    return {
      ok: missing.length === 0,
      missing,
    };
  }
}

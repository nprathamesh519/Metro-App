import type { AiUsageMetadata } from '../../../../shared/types.js';

export const DEFAULT_PROVIDER_PRIORITY = [
  'gemini_1',
  'gemini_2',
  'gemini_3',
  'gemini_4',
  'groq',
  'cloudflare',
  'openrouter',
] as const;

export type AiProviderSlotId = (typeof DEFAULT_PROVIDER_PRIORITY)[number];

export type AiProviderFamily = 'gemini' | 'groq' | 'cloudflare' | 'openrouter';

export type AiProviderMetaName = 'gemini-api' | 'vertex-ai' | 'groq' | 'cloudflare' | 'openrouter';

export type AiCapability =
  | 'text_generation'
  | 'structured_json'
  | 'function_calling'
  | 'image_understanding'
  | 'ocr_visual'
  | 'audio_understanding'
  | 'speech_generation'
  | 'multilingual_text';

export type AiErrorCategory =
  | 'rate_limit'
  | 'auth_error'
  | 'temporary_upstream'
  | 'network_error'
  | 'invalid_response'
  | 'unsupported_capability'
  | 'bad_request'
  | 'cancelled'
  | 'unconfigured';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export type AdminProviderStatusLabel =
  | 'Active'
  | 'Available'
  | 'Rate Limited'
  | 'Temporarily Unavailable'
  | 'Authentication Failed'
  | 'Not Configured'
  | 'Unsupported Capability';

export interface NormalizedToolCall {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

export interface ProviderInvokePayload {
  requestId: string;
  requiredCapabilities: AiCapability[];
  systemInstruction: string;
  promptText: string;
  image?: {
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    dataBase64: string;
  };
  audio?: {
    mimeType: string;
    dataBase64: string;
  };
  jsonSchema?: Record<string, unknown>;
  /** For multi-round Gemini SDK calls or normalized conversation turns */
  conversationHistory?: Array<{
    role: 'user' | 'assistant' | 'tool';
    text?: string;
    toolCallId?: string;
    toolName?: string;
    toolResult?: Record<string, unknown>;
  }>;
  functionDeclarations?: Array<{
    name: string;
    description: string;
    parameters?: Record<string, unknown>;
  }>;
  maxOutputTokens?: number;
  temperature?: number;
  /** Optional custom hook used when preserving exact SDK payload structure for Gemini native rounds */
  geminiSdkPayload?: unknown;
}

export interface ProviderRawResult {
  text?: string;
  functionCalls?: NormalizedToolCall[];
  rawCandidates?: unknown;
  usage?: AiUsageMetadata;
}

export interface AiNormalizedResponse<T = ProviderRawResult> {
  success: true;
  provider: AiProviderSlotId;
  providerFamily: AiProviderFamily;
  metaProvider: AiProviderMetaName;
  model: string;
  response: T;
  usage: AiUsageMetadata;
  latencyMs: number;
  fallbackUsed: boolean;
  attemptedProviders: AiProviderSlotId[];
}

export interface ProviderSlotConfig {
  id: AiProviderSlotId;
  label: string;
  family: AiProviderFamily;
  metaProvider: AiProviderMetaName;
  configured: boolean;
  unconfiguredReason?: string;
  model: string;
  priorityIndex: number;
  supportedCapabilities: Set<AiCapability>;
}

export interface AiProviderAdapter {
  readonly config: ProviderSlotConfig;
  invoke(payload: ProviderInvokePayload, signal: AbortSignal): Promise<ProviderRawResult>;
}

export interface ProviderHealthSnapshot {
  id: AiProviderSlotId;
  label: string;
  family: AiProviderFamily;
  model: string;
  configured: boolean;
  unconfiguredReason?: string;
  statusLabel: AdminProviderStatusLabel;
  circuitState: CircuitState;
  cooldownRemainingMs: number;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  consecutiveFailures: number;
  lastErrorCategory: AiErrorCategory | null;
  lastLatencyMs: number | null;
  avgLatencyMs: number | null;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  fallbackCount: number;
  promptTokens: number;
  candidateTokens: number;
  totalTokens: number;
  estimatedCostUsd: number | null;
  supportedCapabilities: AiCapability[];
}

export interface AdminAiStatusReport {
  timestamp: string;
  fallbackEnabled: boolean;
  providerPriority: AiProviderSlotId[];
  activeProvider: AiProviderSlotId | null;
  totalRequests: number;
  totalFallbackEvents: number;
  lastFailure: {
    provider: AiProviderSlotId;
    category: AiErrorCategory;
    timestamp: string;
  } | null;
  circuitStoreScope: 'in_memory_process_local';
  providers: ProviderHealthSnapshot[];
}

export class ProviderExecutionError extends Error {
  public readonly category: AiErrorCategory;
  public readonly statusCode?: number;
  public readonly retryAfterMs?: number;
  public readonly retryableWithinProvider: boolean;

  constructor(params: {
    message: string;
    category: AiErrorCategory;
    statusCode?: number;
    retryAfterMs?: number;
    retryableWithinProvider?: boolean;
  }) {
    super(params.message);
    this.name = 'ProviderExecutionError';
    this.category = params.category;
    this.statusCode = params.statusCode;
    this.retryAfterMs = params.retryAfterMs;
    this.retryableWithinProvider =
      params.retryableWithinProvider ??
      (params.category === 'temporary_upstream' || params.category === 'network_error');
  }
}

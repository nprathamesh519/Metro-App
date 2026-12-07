import type { AppEnv } from '../../config/env.js';
import { AiCapabilityManager } from './aiCapabilityManager.js';
import { AiCircuitBreaker } from './aiCircuitBreaker.js';
import { AiFallbackEngine, type FailoverExecuteOptions } from './aiFallbackEngine.js';
import { AiHealthMonitor } from './aiHealthMonitor.js';
import { buildProviderRegistry, type MinimalGeminiModelClient } from './aiProviderRegistry.js';
import type {
  AdminAiStatusReport,
  AiCapability,
  AiNormalizedResponse,
  AiProviderAdapter,
  AiProviderSlotId,
  ProviderInvokePayload,
  ProviderRawResult,
} from './aiProviderTypes.js';
import { AiRequestRouter, type AiTaskKind } from './aiRequestRouter.js';
import { AiRetryManager } from './aiRetryManager.js';
import { AiUsageTracker } from './aiUsageTracker.js';

export interface AiProviderManagerOptions {
  env: Partial<AppEnv>;
  customGeminiClient?: MinimalGeminiModelClient;
  adaptersOverride?: Partial<Record<AiProviderSlotId, AiProviderAdapter>>;
  fetchImpl?: typeof fetch;
}

export class AiProviderManager {
  public readonly capabilityManager: AiCapabilityManager;
  public readonly circuitBreaker: AiCircuitBreaker;
  public readonly retryManager: AiRetryManager;
  public readonly healthMonitor: AiHealthMonitor;
  public readonly usageTracker: AiUsageTracker;
  public readonly requestRouter: AiRequestRouter;
  private readonly adapters: AiProviderAdapter[];
  private readonly priorityOrder: AiProviderSlotId[];
  private readonly fallbackEngine: AiFallbackEngine;
  private readonly fallbackEnabled: boolean;
  private readonly defaultTimeoutMs: number;

  constructor(options: AiProviderManagerOptions) {
    const { env } = options;
    this.fallbackEnabled = env.AI_FALLBACK_ENABLED ?? true;
    this.defaultTimeoutMs = env.AI_PROVIDER_TIMEOUT_MS ?? env.GEMINI_TIMEOUT_MS ?? 20_000;

    const { adapters, priorityOrder } = buildProviderRegistry(env, {
      customGeminiClient: options.customGeminiClient,
      adaptersOverride: options.adaptersOverride,
      fetchImpl: options.fetchImpl,
    });
    this.adapters = adapters;
    this.priorityOrder = priorityOrder;

    this.capabilityManager = new AiCapabilityManager();
    this.circuitBreaker = new AiCircuitBreaker({
      failureThreshold: env.AI_CIRCUIT_FAILURE_THRESHOLD ?? 3,
      cooldownMs: env.AI_CIRCUIT_COOLDOWN_MS ?? 45_000,
    });
    this.retryManager = new AiRetryManager(
      env.AI_MAX_RETRIES_PER_PROVIDER ?? env.GEMINI_MAX_RETRIES ?? 2,
    );
    this.healthMonitor = new AiHealthMonitor();
    this.usageTracker = new AiUsageTracker();
    this.requestRouter = new AiRequestRouter();

    this.fallbackEngine = new AiFallbackEngine({
      adapters: this.adapters,
      capabilityManager: this.capabilityManager,
      circuitBreaker: this.circuitBreaker,
      retryManager: this.retryManager,
      healthMonitor: this.healthMonitor,
      usageTracker: this.usageTracker,
    });
  }

  public isAnyConfigured(requiredCapabilities?: AiCapability[]): boolean {
    return this.adapters.some((adapter) => {
      if (!adapter.config.configured) return false;
      if (!requiredCapabilities || requiredCapabilities.length === 0) return true;
      return this.capabilityManager.supportsAll(adapter.config, requiredCapabilities).ok;
    });
  }

  public isGeminiConfigured(): boolean {
    return this.adapters.some((a) => a.config.family === 'gemini' && a.config.configured);
  }

  public getRequiredCapabilities(task: AiTaskKind): AiCapability[] {
    return this.requestRouter.resolveRequiredCapabilities(task);
  }

  public getDefaultTimeoutMs(): number {
    return this.defaultTimeoutMs;
  }

  public async execute<T = ProviderRawResult>(
    params: Omit<FailoverExecuteOptions<T>, 'fallbackEnabled' | 'timeoutMs' | 'totalDeadlineMs'> & {
      payload: ProviderInvokePayload;
      timeoutMs?: number;
      totalDeadlineMs?: number;
    },
  ): Promise<AiNormalizedResponse<T>> {
    const timeoutMs = params.timeoutMs ?? this.defaultTimeoutMs;
    const totalDeadlineMs = params.totalDeadlineMs ?? Math.max(timeoutMs * 2, 40_000);
    return this.fallbackEngine.executeWithFailover<T>({
      payload: params.payload,
      validateResult: params.validateResult,
      callerSignal: params.callerSignal,
      timeoutMs,
      totalDeadlineMs,
      fallbackEnabled: this.fallbackEnabled,
      skipProviderIds: params.skipProviderIds,
      onAttemptFailed: params.onAttemptFailed,
    });
  }

  public getAdminStatusReport(nowMs?: number): AdminAiStatusReport {
    return this.healthMonitor.buildAdminSnapshot({
      slots: this.adapters.map((a) => a.config),
      priorityOrder: this.priorityOrder,
      fallbackEnabled: this.fallbackEnabled,
      circuitBreaker: this.circuitBreaker,
      usageTracker: this.usageTracker,
      nowMs,
    });
  }

  /**
   * Logs non-secret startup diagnostics so admins see missing/configured slots safely.
   */
  public getSafeStartupWarnings(): string[] {
    const warnings: string[] = [];
    const configuredCount = this.adapters.filter((a) => a.config.configured).length;
    if (configuredCount === 0) {
      warnings.push(
        'No AI providers configured (GEMINI_API_KEY_1..4, GROQ_API_KEY, CLOUDFLARE_API_TOKEN, OPENROUTER_API_KEY). Deterministic offline routing and recovery remain active.',
      );
      return warnings;
    }
    for (const adapter of this.adapters) {
      if (!adapter.config.configured && adapter.config.unconfiguredReason) {
        warnings.push(`[AI Slot Skipped] ${adapter.config.label}: ${adapter.config.unconfiguredReason}`);
      }
    }
    return warnings;
  }
}

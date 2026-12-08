import { AppError } from '../../middleware/errorHandler.js';
import type { AiCapabilityManager } from './aiCapabilityManager.js';
import type { AiCircuitBreaker } from './aiCircuitBreaker.js';
import type { AiHealthMonitor } from './aiHealthMonitor.js';
import {
  ProviderExecutionError,
  type AiNormalizedResponse,
  type AiProviderAdapter,
  type AiProviderSlotId,
  type ProviderInvokePayload,
  type ProviderRawResult,
} from './aiProviderTypes.js';
import { classifyProviderError, type AiRetryManager } from './aiRetryManager.js';
import type { AiUsageTracker } from './aiUsageTracker.js';

export interface FailoverExecuteOptions<T> {
  payload: ProviderInvokePayload;
  validateResult?: (raw: ProviderRawResult, adapter: AiProviderAdapter) => T;
  callerSignal?: AbortSignal;
  timeoutMs: number;
  totalDeadlineMs: number;
  fallbackEnabled: boolean;
  skipProviderIds?: Set<AiProviderSlotId>;
  onAttemptFailed?: (providerId: AiProviderSlotId) => void;
}

export class AiFallbackEngine {
  private readonly adapters: AiProviderAdapter[];
  private readonly capabilityManager: AiCapabilityManager;
  private readonly circuitBreaker: AiCircuitBreaker;
  private readonly retryManager: AiRetryManager;
  private readonly healthMonitor: AiHealthMonitor;
  private readonly usageTracker: AiUsageTracker;

  constructor(deps: {
    adapters: AiProviderAdapter[];
    capabilityManager: AiCapabilityManager;
    circuitBreaker: AiCircuitBreaker;
    retryManager: AiRetryManager;
    healthMonitor: AiHealthMonitor;
    usageTracker: AiUsageTracker;
  }) {
    this.adapters = deps.adapters;
    this.capabilityManager = deps.capabilityManager;
    this.circuitBreaker = deps.circuitBreaker;
    this.retryManager = deps.retryManager;
    this.healthMonitor = deps.healthMonitor;
    this.usageTracker = deps.usageTracker;
  }

  public async executeWithFailover<T = ProviderRawResult>(
    options: FailoverExecuteOptions<T>,
  ): Promise<AiNormalizedResponse<T>> {
    const startMs = Date.now();
    const deadlineAtMs = startMs + options.totalDeadlineMs;
    const attemptedProviders: AiProviderSlotId[] = [];
    const seenCategories = new Set<string>();
    let lastError: ProviderExecutionError | null = null;
    let sawConfigured = false;
    let sawCompatible = false;

    const candidates = options.fallbackEnabled
      ? this.adapters
      : this.adapters.slice(0, 1);

    const primaryConfiguredId = this.adapters.find((a) => a.config.configured)?.config.id;

    const attemptCandidate = async (
      adapter: AiProviderAdapter,
      isHalfOpenProbe: boolean,
      hasAlternativeCandidate: boolean,
    ): Promise<
      { ok: true; res: AiNormalizedResponse<T> } | { ok: false; error: ProviderExecutionError }
    > => {
      attemptedProviders.push(adapter.config.id);
      const attemptStartMs = Date.now();

      try {
        const isMultimodal = Boolean(options.payload.image || options.payload.audio);
        const fastSlotCapMs = isMultimodal ? 13_000 : 9_000;
        const slotTimeoutMs = hasAlternativeCandidate
          ? Math.min(options.timeoutMs, fastSlotCapMs)
          : options.timeoutMs;

        const result = await this.retryManager.executeWithRetry<T>({
          deadlineAtMs,
          signal: options.callerSignal,
          maxRetriesOverride: isHalfOpenProbe || hasAlternativeCandidate ? 0 : undefined,
          work: async () => {
            const perCallController = new AbortController();
            const remainingBudget = Math.max(100, deadlineAtMs - Date.now());
            const effectiveTimeoutMs = Math.min(slotTimeoutMs, remainingBudget);
            const timeoutHandle = setTimeout(
              () => perCallController.abort('timeout'),
              effectiveTimeoutMs,
            );
            const onCallerAbort = () => perCallController.abort('caller_aborted');
            options.callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

            try {
              const raw = await adapter.invoke(options.payload, perCallController.signal);
              if (options.validateResult) {
                try {
                  return options.validateResult(raw, adapter);
                } catch (validationErr) {
                  throw new ProviderExecutionError({
                    message:
                      validationErr instanceof Error
                        ? validationErr.message
                        : 'Provider returned invalid structured output.',
                    category: 'invalid_response',
                    statusCode: 502,
                    retryableWithinProvider: false,
                  });
                }
              }
              return raw as T;
            } catch (err) {
              if (options.callerSignal?.aborted) {
                throw new ProviderExecutionError({
                  message: 'AI request was cancelled.',
                  category: 'cancelled',
                  retryableWithinProvider: false,
                });
              }
              if (perCallController.signal.aborted && perCallController.signal.reason === 'timeout') {
                throw new ProviderExecutionError({
                  message: `${adapter.config.label} request timed out.`,
                  category: 'network_error',
                  statusCode: 504,
                  retryableWithinProvider: true,
                });
              }
              throw classifyProviderError(err);
            } finally {
              clearTimeout(timeoutHandle);
              options.callerSignal?.removeEventListener('abort', onCallerAbort);
            }
          },
        });

        const callLatency = Date.now() - attemptStartMs;
        const isFallback =
          attemptedProviders.length > 1 ||
          (primaryConfiguredId !== undefined && adapter.config.id !== primaryConfiguredId);

        this.circuitBreaker.recordSuccess(adapter.config.id);
        this.healthMonitor.recordSuccess(adapter.config.id, callLatency, isFallback);

        const maybeRaw = result as unknown as { usage?: ProviderRawResult['usage'] };
        const usage = maybeRaw?.usage ?? {};
        this.usageTracker.recordSuccess(adapter.config.id, adapter.config.model, usage);

        return {
          ok: true,
          res: {
            success: true,
            provider: adapter.config.id,
            providerFamily: adapter.config.family,
            metaProvider: adapter.config.metaProvider,
            model: adapter.config.model,
            response: result,
            usage,
            latencyMs: Date.now() - startMs,
            fallbackUsed: isFallback,
            attemptedProviders,
          },
        };
      } catch (rawErr) {
        const classified = classifyProviderError(rawErr);
        const callLatency = Date.now() - attemptStartMs;

        if (classified.category === 'cancelled') {
          this.circuitBreaker.releaseHalfOpenProbe(adapter.config.id);
          throw new AppError('AI request was cancelled.', 499, 'REQUEST_CANCELLED');
        }

        this.circuitBreaker.recordFailure(
          adapter.config.id,
          classified.category,
          classified.retryAfterMs,
        );
        this.healthMonitor.recordFailure(adapter.config.id, classified.category, callLatency);
        this.usageTracker.recordFailure(adapter.config.id);
        options.onAttemptFailed?.(adapter.config.id);
        return { ok: false, error: classified };
      }
    };

    const cooldownBypassPool: AiProviderAdapter[] = [];

    for (let idx = 0; idx < candidates.length; idx += 1) {
      const adapter = candidates[idx];
      if (options.callerSignal?.aborted) {
        throw new AppError('AI request was cancelled.', 499, 'REQUEST_CANCELLED');
      }
      if (Date.now() >= deadlineAtMs) {
        break;
      }

      if (options.skipProviderIds?.has(adapter.config.id)) {
        continue;
      }

      if (!adapter.config.configured) {
        continue;
      }
      sawConfigured = true;

      const capCheck = this.capabilityManager.supportsAll(
        adapter.config,
        options.payload.requiredCapabilities,
      );
      if (!capCheck.ok) {
        continue;
      }
      sawCompatible = true;

      const cbDecision = this.circuitBreaker.canAttempt(adapter.config.id);
      if (!cbDecision.allowed) {
        if (this.circuitBreaker.getStatus(adapter.config.id).authHealthy) {
          cooldownBypassPool.push(adapter);
        }
        continue;
      }

      const hasAlternativeCandidate = candidates.slice(idx + 1).some((nextAdapter) => {
        if (options.skipProviderIds?.has(nextAdapter.config.id)) return false;
        if (!nextAdapter.config.configured) return false;
        if (
          !this.capabilityManager.supportsAll(
            nextAdapter.config,
            options.payload.requiredCapabilities,
          ).ok
        ) {
          return false;
        }
        return this.circuitBreaker.getStatus(nextAdapter.config.id).state !== 'OPEN';
      });

      const outcome = await attemptCandidate(
        adapter,
        cbDecision.isHalfOpenProbe,
        hasAlternativeCandidate,
      );
      if (outcome.ok) {
        return outcome.res;
      }
      lastError = outcome.error;
      seenCategories.add(outcome.error.category);
    }

    // If every compatible provider was in cooldown and none were tried yet, probe them cleanly before failing
    if (attemptedProviders.length === 0 && cooldownBypassPool.length > 0 && Date.now() < deadlineAtMs) {
      for (let i = 0; i < cooldownBypassPool.length; i += 1) {
        const adapter = cooldownBypassPool[i];
        if (Date.now() >= deadlineAtMs) break;
        const outcome = await attemptCandidate(adapter, true, i < cooldownBypassPool.length - 1);
        if (outcome.ok) {
          return outcome.res;
        }
        lastError = outcome.error;
        seenCategories.add(outcome.error.category);
      }
    }

    if (!sawConfigured) {
      throw new AppError(
        'AI credentials are not configured on the backend. Deterministic transit tools remain available.',
        503,
        'GEMINI_NOT_CONFIGURED',
      );
    }

    if (!sawCompatible) {
      throw new AppError(
        'No currently configured AI provider supports the requested multimodal or tool capability.',
        503,
        'AI_CAPABILITY_UNAVAILABLE',
      );
    }

    if (lastError) {
      if (lastError.category === 'auth_error') {
        throw new AppError(
          'AI provider authentication failed on the backend. Verify server credentials.',
          502,
          'GEMINI_AUTH_ERROR',
        );
      }
      if (
        lastError.category === 'rate_limit' &&
        !seenCategories.has('temporary_upstream') &&
        !seenCategories.has('network_error')
      ) {
        throw new AppError(
          'AI providers are temporarily rate-limited. Please wait briefly and try again.',
          429,
          'GEMINI_RATE_LIMITED',
        );
      }
      if (lastError.category === 'network_error' && lastError.statusCode === 504) {
        throw new AppError(
          'AI request timed out across eligible providers. Please retry shortly.',
          504,
          'GEMINI_TIMEOUT',
        );
      }
      if (lastError.category === 'bad_request') {
        throw new AppError(
          'The AI provider rejected the request format or unsupported content.',
          400,
          'GEMINI_BAD_REQUEST',
        );
      }
      throw new AppError(
        'AI service is temporarily unavailable across eligible providers. Please retry shortly.',
        503,
        'GEMINI_UNAVAILABLE',
      );
    }

    throw new AppError(
      'All eligible AI providers are temporarily in cooldown recovery. Please try again shortly.',
      503,
      'GEMINI_UNAVAILABLE',
    );
  }
}

import type {
  AdminAiStatusReport,
  AdminProviderStatusLabel,
  AiErrorCategory,
  AiProviderSlotId,
  ProviderHealthSnapshot,
  ProviderSlotConfig,
} from './aiProviderTypes.js';
import type { AiCircuitBreaker } from './aiCircuitBreaker.js';
import type { AiUsageTracker } from './aiUsageTracker.js';

interface ProviderMutableHealth {
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastErrorCategory: AiErrorCategory | null;
  lastLatencyMs: number | null;
  latencyTotalMs: number;
  latencyCount: number;
  fallbackCount: number;
}

export class AiHealthMonitor {
  private readonly records = new Map<AiProviderSlotId, ProviderMutableHealth>();
  private activeProvider: AiProviderSlotId | null = null;
  private lastGlobalFailure: {
    provider: AiProviderSlotId;
    category: AiErrorCategory;
    timestamp: string;
  } | null = null;
  private totalFallbackEvents = 0;

  private getOrCreate(id: AiProviderSlotId): ProviderMutableHealth {
    let rec = this.records.get(id);
    if (!rec) {
      rec = {
        lastSuccessAt: null,
        lastFailureAt: null,
        lastErrorCategory: null,
        lastLatencyMs: null,
        latencyTotalMs: 0,
        latencyCount: 0,
        fallbackCount: 0,
      };
      this.records.set(id, rec);
    }
    return rec;
  }

  public recordSuccess(id: AiProviderSlotId, latencyMs: number, isFallback: boolean): void {
    const rec = this.getOrCreate(id);
    rec.lastSuccessAt = new Date().toISOString();
    rec.lastErrorCategory = null;
    rec.lastLatencyMs = Math.max(0, Math.round(latencyMs));
    rec.latencyTotalMs += rec.lastLatencyMs;
    rec.latencyCount += 1;
    this.activeProvider = id;
    if (isFallback) {
      rec.fallbackCount += 1;
      this.totalFallbackEvents += 1;
    }
  }

  public recordFailure(id: AiProviderSlotId, category: AiErrorCategory, latencyMs: number): void {
    const rec = this.getOrCreate(id);
    const nowIso = new Date().toISOString();
    rec.lastFailureAt = nowIso;
    rec.lastErrorCategory = category;
    rec.lastLatencyMs = Math.max(0, Math.round(latencyMs));
    this.lastGlobalFailure = {
      provider: id,
      category,
      timestamp: nowIso,
    };
  }

  public resolveStatusLabel(
    slot: ProviderSlotConfig,
    circuitStatus: ReturnType<AiCircuitBreaker['getStatus']>,
  ): AdminProviderStatusLabel {
    if (!slot.configured) {
      return 'Not Configured';
    }
    if (!circuitStatus.authHealthy || circuitStatus.lastErrorCategory === 'auth_error') {
      return 'Authentication Failed';
    }
    if (circuitStatus.state === 'OPEN') {
      if (circuitStatus.lastErrorCategory === 'rate_limit') {
        return 'Rate Limited';
      }
      return 'Temporarily Unavailable';
    }
    if (this.activeProvider === slot.id) {
      return 'Active';
    }
    return 'Available';
  }

  public buildAdminSnapshot(params: {
    slots: ProviderSlotConfig[];
    priorityOrder: AiProviderSlotId[];
    fallbackEnabled: boolean;
    circuitBreaker: AiCircuitBreaker;
    usageTracker: AiUsageTracker;
    nowMs?: number;
  }): AdminAiStatusReport {
    const nowMs = params.nowMs ?? Date.now();
    const slotMap = new Map(params.slots.map((s) => [s.id, s]));
    const orderedIds = Array.from(
      new Set([...params.priorityOrder, ...params.slots.map((s) => s.id)]),
    );

    const providers: ProviderHealthSnapshot[] = [];
    let totalRequests = 0;

    for (const id of orderedIds) {
      const slot = slotMap.get(id);
      if (!slot) continue;
      const health = this.getOrCreate(id);
      const cb = params.circuitBreaker.getStatus(id, nowMs);
      const usage = params.usageTracker.getSnapshot(id);
      totalRequests += usage.totalRequests;

      providers.push({
        id: slot.id,
        label: slot.label,
        family: slot.family,
        model: slot.model,
        configured: slot.configured,
        ...(slot.unconfiguredReason ? { unconfiguredReason: slot.unconfiguredReason } : {}),
        statusLabel: this.resolveStatusLabel(slot, cb),
        circuitState: cb.state,
        cooldownRemainingMs: cb.cooldownRemainingMs,
        lastSuccessAt: health.lastSuccessAt,
        lastFailureAt: health.lastFailureAt,
        consecutiveFailures: cb.consecutiveFailures,
        lastErrorCategory: cb.lastErrorCategory,
        lastLatencyMs: health.lastLatencyMs,
        avgLatencyMs:
          health.latencyCount > 0
            ? Math.round(health.latencyTotalMs / health.latencyCount)
            : null,
        totalRequests: usage.totalRequests,
        successfulRequests: usage.successfulRequests,
        failedRequests: usage.failedRequests,
        fallbackCount: health.fallbackCount,
        promptTokens: usage.promptTokens,
        candidateTokens: usage.candidateTokens,
        totalTokens: usage.totalTokens,
        estimatedCostUsd: usage.estimatedCostUsd,
        supportedCapabilities: Array.from(slot.supportedCapabilities),
      });
    }

    return {
      timestamp: new Date(nowMs).toISOString(),
      fallbackEnabled: params.fallbackEnabled,
      providerPriority: params.priorityOrder,
      activeProvider: this.activeProvider,
      totalRequests,
      totalFallbackEvents: this.totalFallbackEvents,
      lastFailure: this.lastGlobalFailure,
      circuitStoreScope: 'in_memory_process_local',
      providers,
    };
  }
}

import type { AiUsageMetadata } from '../../../../shared/types.js';
import type { AiProviderSlotId } from './aiProviderTypes.js';

export interface ProviderUsagePricing {
  inputPer1MTokensUsd: number;
  outputPer1MTokensUsd: number;
}

interface UsageAccumulator {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  promptTokens: number;
  candidateTokens: number;
  totalTokens: number;
  estimatedCostUsd: number | null;
}

export class AiUsageTracker {
  private readonly usageByProvider = new Map<AiProviderSlotId, UsageAccumulator>();
  private readonly pricingByModel: Record<string, ProviderUsagePricing>;

  constructor(pricingByModel: Record<string, ProviderUsagePricing> = {}) {
    this.pricingByModel = pricingByModel;
  }

  private getOrCreate(id: AiProviderSlotId): UsageAccumulator {
    let acc = this.usageByProvider.get(id);
    if (!acc) {
      acc = {
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        promptTokens: 0,
        candidateTokens: 0,
        totalTokens: 0,
        estimatedCostUsd: null,
      };
      this.usageByProvider.set(id, acc);
    }
    return acc;
  }

  public recordSuccess(
    id: AiProviderSlotId,
    model: string,
    usage?: AiUsageMetadata,
  ): void {
    const acc = this.getOrCreate(id);
    acc.totalRequests += 1;
    acc.successfulRequests += 1;

    if (usage) {
      const prompt = usage.promptTokens ?? 0;
      const cand = usage.candidateTokens ?? 0;
      const total = usage.totalTokens ?? prompt + cand;
      acc.promptTokens += prompt;
      acc.candidateTokens += cand;
      acc.totalTokens += total;

      const pricing = this.pricingByModel[model];
      if (pricing) {
        const delta =
          (prompt / 1_000_000) * pricing.inputPer1MTokensUsd +
          (cand / 1_000_000) * pricing.outputPer1MTokensUsd;
        acc.estimatedCostUsd = Number(((acc.estimatedCostUsd ?? 0) + delta).toFixed(6));
      }
    }
  }

  public recordFailure(id: AiProviderSlotId): void {
    const acc = this.getOrCreate(id);
    acc.totalRequests += 1;
    acc.failedRequests += 1;
  }

  public getSnapshot(id: AiProviderSlotId): UsageAccumulator {
    return { ...this.getOrCreate(id) };
  }
}

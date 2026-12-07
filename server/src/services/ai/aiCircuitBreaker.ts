import type { AiErrorCategory, CircuitState } from './aiProviderTypes.js';

export interface CircuitBreakerOptions {
  failureThreshold: number;
  cooldownMs: number;
  authLockoutMs?: number;
}

interface CircuitRecord {
  state: CircuitState;
  consecutiveFailures: number;
  openedAtMs: number | null;
  cooldownUntilMs: number | null;
  halfOpenProbeInFlight: boolean;
  authHealthy: boolean;
  lastErrorCategory: AiErrorCategory | null;
}

/**
 * In-memory per-process circuit breaker & credential cooldown tracker.
 * Documented limitation: state is local to each Node.js worker/process;
 * deploy with a shared Redis adapter if scaling horizontally across multiple instances.
 */
export class AiCircuitBreaker {
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly authLockoutMs: number;
  private readonly records = new Map<string, CircuitRecord>();

  constructor(options: CircuitBreakerOptions) {
    this.failureThreshold = Math.max(1, options.failureThreshold);
    this.cooldownMs = Math.max(100, options.cooldownMs);
    this.authLockoutMs = Math.max(this.cooldownMs, options.authLockoutMs ?? 10 * 60_000);
  }

  private getOrCreate(id: string): CircuitRecord {
    let rec = this.records.get(id);
    if (!rec) {
      rec = {
        state: 'CLOSED',
        consecutiveFailures: 0,
        openedAtMs: null,
        cooldownUntilMs: null,
        halfOpenProbeInFlight: false,
        authHealthy: true,
        lastErrorCategory: null,
      };
      this.records.set(id, rec);
    }
    return rec;
  }

  public canAttempt(id: string, nowMs: number = Date.now()): {
    allowed: boolean;
    state: CircuitState;
    isHalfOpenProbe: boolean;
    cooldownRemainingMs: number;
  } {
    const rec = this.getOrCreate(id);

    if (rec.state === 'OPEN') {
      const until = rec.cooldownUntilMs ?? (rec.openedAtMs ?? 0) + this.cooldownMs;
      if (nowMs < until) {
        return {
          allowed: false,
          state: 'OPEN',
          isHalfOpenProbe: false,
          cooldownRemainingMs: Math.max(0, until - nowMs),
        };
      }
      // Cooldown elapsed: transition to HALF_OPEN cleanly for a single controlled probe
      rec.state = 'HALF_OPEN';
      rec.halfOpenProbeInFlight = false;
    }

    if (rec.state === 'HALF_OPEN') {
      if (rec.halfOpenProbeInFlight) {
        return {
          allowed: false,
          state: 'HALF_OPEN',
          isHalfOpenProbe: false,
          cooldownRemainingMs: 0,
        };
      }
      rec.halfOpenProbeInFlight = true;
      return {
        allowed: true,
        state: 'HALF_OPEN',
        isHalfOpenProbe: true,
        cooldownRemainingMs: 0,
      };
    }

    return {
      allowed: true,
      state: 'CLOSED',
      isHalfOpenProbe: false,
      cooldownRemainingMs: 0,
    };
  }

  public recordSuccess(id: string): void {
    const rec = this.getOrCreate(id);
    rec.state = 'CLOSED';
    rec.consecutiveFailures = 0;
    rec.openedAtMs = null;
    rec.cooldownUntilMs = null;
    rec.halfOpenProbeInFlight = false;
    rec.authHealthy = true;
    rec.lastErrorCategory = null;
  }

  public recordFailure(
    id: string,
    category: AiErrorCategory,
    retryAfterMs?: number,
    nowMs: number = Date.now(),
  ): void {
    const rec = this.getOrCreate(id);
    rec.halfOpenProbeInFlight = false;
    rec.lastErrorCategory = category;

    if (category === 'cancelled' || category === 'bad_request' || category === 'unsupported_capability') {
      // Request-specific or capability mismatch failures do not poison credential health
      if (rec.state === 'HALF_OPEN') {
        rec.state = 'CLOSED';
      }
      return;
    }

    if (category === 'auth_error') {
      rec.authHealthy = false;
      rec.consecutiveFailures += 1;
      rec.state = 'OPEN';
      rec.openedAtMs = nowMs;
      rec.cooldownUntilMs = nowMs + this.authLockoutMs;
      return;
    }

    rec.consecutiveFailures += 1;

    if (category === 'rate_limit') {
      // Rate-limited credential immediately opens for Retry-After or default cooldown
      const waitMs =
        retryAfterMs && retryAfterMs > 0
          ? Math.min(retryAfterMs, 5 * 60_000)
          : this.cooldownMs;
      rec.state = 'OPEN';
      rec.openedAtMs = nowMs;
      rec.cooldownUntilMs = nowMs + waitMs;
      return;
    }

    if (rec.state === 'HALF_OPEN' || rec.consecutiveFailures >= this.failureThreshold) {
      rec.state = 'OPEN';
      rec.openedAtMs = nowMs;
      rec.cooldownUntilMs = nowMs + this.cooldownMs;
    }
  }

  public releaseHalfOpenProbe(id: string): void {
    const rec = this.records.get(id);
    if (rec && rec.state === 'HALF_OPEN') {
      rec.halfOpenProbeInFlight = false;
    }
  }

  public getStatus(
    id: string,
    nowMs: number = Date.now(),
  ): {
    state: CircuitState;
    consecutiveFailures: number;
    cooldownRemainingMs: number;
    authHealthy: boolean;
    lastErrorCategory: AiErrorCategory | null;
  } {
    const rec = this.getOrCreate(id);
    const until = rec.cooldownUntilMs ?? 0;
    const effectiveState =
      rec.state === 'OPEN' && nowMs >= until ? 'HALF_OPEN' : rec.state;
    return {
      state: effectiveState,
      consecutiveFailures: rec.consecutiveFailures,
      cooldownRemainingMs: effectiveState === 'OPEN' ? Math.max(0, until - nowMs) : 0,
      authHealthy: rec.authHealthy,
      lastErrorCategory: rec.lastErrorCategory,
    };
  }
}

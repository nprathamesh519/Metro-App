import { ProviderExecutionError, type AiErrorCategory } from './aiProviderTypes.js';

export function parseRetryAfterMs(headerValue: string | null | undefined): number | undefined {
  if (!headerValue) {
    return undefined;
  }
  const trimmed = headerValue.trim();
  const numericSeconds = Number(trimmed);
  if (Number.isFinite(numericSeconds) && numericSeconds > 0) {
    return Math.round(numericSeconds * 1000);
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const diff = dateMs - Date.now();
    return diff > 0 ? diff : undefined;
  }
  return undefined;
}

export function extractHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') {
    return undefined;
  }
  const rec = err as { status?: unknown; statusCode?: unknown; code?: unknown };
  if (typeof rec.status === 'number') return rec.status;
  if (typeof rec.statusCode === 'number') return rec.statusCode;
  if (typeof err === 'object' && 'message' in err && typeof rec.status === 'undefined') {
    const msg = String((err as { message?: unknown }).message ?? '');
    const m = /\b(400|401|402|403|404|408|429|500|502|503|504)\b/.exec(msg);
    if (m) return Number(m[1]);
  }
  return undefined;
}

export function classifyProviderError(err: unknown): ProviderExecutionError {
  if (err instanceof ProviderExecutionError) {
    return err;
  }

  const msg = err instanceof Error ? err.message : 'AI provider request failed.';
  const lower = msg.toLowerCase();
  const status = extractHttpStatus(err);

  if (
    err instanceof Error &&
    (err.name === 'AbortError' || lower.includes('cancelled') || lower.includes('caller_aborted'))
  ) {
    return new ProviderExecutionError({
      message: 'AI request was cancelled.',
      category: 'cancelled',
      retryableWithinProvider: false,
    });
  }

  if (status === 401 || status === 403 || /\b(?:invalid api key|unauthorized|permission denied)\b/i.test(msg)) {
    return new ProviderExecutionError({
      message: 'Provider credential rejected.',
      category: 'auth_error',
      statusCode: status ?? 401,
      retryableWithinProvider: false,
    });
  }

  if (status === 429 || /\b(?:rate limit|too many requests|quota exceeded|resource_exhausted)\b/i.test(msg)) {
    return new ProviderExecutionError({
      message: 'Provider rate limit or quota reached.',
      category: 'rate_limit',
      statusCode: 429,
      retryableWithinProvider: false,
    });
  }

  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /\b(?:service unavailable|overloaded|bad gateway|internal server error)\b/i.test(msg)
  ) {
    return new ProviderExecutionError({
      message: 'Provider temporarily unavailable.',
      category: 'temporary_upstream',
      statusCode: status ?? 503,
      retryableWithinProvider: true,
    });
  }

  if (
    status === 408 ||
    /\b(?:timeout|timed out|econnreset|etimedout|enotfound|eai_again|fetch failed|network|socket hang up)\b/i.test(
      lower,
    )
  ) {
    return new ProviderExecutionError({
      message: 'Network or timeout error contacting AI provider.',
      category: 'network_error',
      statusCode: status ?? 504,
      retryableWithinProvider: true,
    });
  }

  if (
    status === 404 ||
    /\b(?:model.*not.*found|does not exist|unavailable for free|not_found)\b/i.test(lower)
  ) {
    return new ProviderExecutionError({
      message: 'Configured model or endpoint is unavailable on this provider.',
      category: 'temporary_upstream',
      statusCode: status ?? 404,
      retryableWithinProvider: false,
    });
  }

  if (status === 400 || status === 422) {
    return new ProviderExecutionError({
      message: 'Provider rejected request parameters or schema.',
      category: 'bad_request',
      statusCode: status,
      retryableWithinProvider: false,
    });
  }

  return new ProviderExecutionError({
    message: msg,
    category: 'temporary_upstream',
    statusCode: status,
    retryableWithinProvider: true,
  });
}

export async function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(
        new ProviderExecutionError({
          message: 'AI request cancelled.',
          category: 'cancelled',
          retryableWithinProvider: false,
        }),
      );
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export class AiRetryManager {
  private readonly maxRetriesPerProvider: number;
  private readonly baseBackoffMs: number;

  constructor(maxRetriesPerProvider = 2, baseBackoffMs = 300) {
    this.maxRetriesPerProvider = Math.max(0, maxRetriesPerProvider);
    this.baseBackoffMs = Math.max(20, baseBackoffMs);
  }

  public async executeWithRetry<T>(params: {
    work: (attempt: number) => Promise<T>;
    signal?: AbortSignal;
    deadlineAtMs: number;
    maxRetriesOverride?: number;
  }): Promise<T> {
    const maxRetries = params.maxRetriesOverride ?? this.maxRetriesPerProvider;
    let lastErr: ProviderExecutionError | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      if (params.signal?.aborted) {
        throw new ProviderExecutionError({
          message: 'AI request cancelled.',
          category: 'cancelled',
          retryableWithinProvider: false,
        });
      }
      if (Date.now() >= params.deadlineAtMs) {
        throw (
          lastErr ??
          new ProviderExecutionError({
            message: 'Total failover request deadline exceeded.',
            category: 'network_error',
            statusCode: 504,
            retryableWithinProvider: false,
          })
        );
      }

      try {
        return await params.work(attempt);
      } catch (rawErr) {
        const classified: ProviderExecutionError = classifyProviderError(rawErr);
        lastErr = classified;

        const retryableCategories: AiErrorCategory[] = ['temporary_upstream', 'network_error'];
        const shouldRetry =
          attempt < maxRetries &&
          classified.retryableWithinProvider &&
          retryableCategories.includes(classified.category);

        if (!shouldRetry) {
          throw classified;
        }

        const remainingBudget = params.deadlineAtMs - Date.now();
        const jitter = Math.floor(Math.random() * 120);
        const delayMs = Math.min(this.baseBackoffMs * 2 ** attempt + jitter, remainingBudget - 50);
        if (delayMs <= 0) {
          throw classified;
        }
        await sleepWithAbort(delayMs, params.signal);
      }
    }

    throw (
      lastErr ??
      new ProviderExecutionError({
        message: 'Provider attempts exhausted.',
        category: 'temporary_upstream',
        retryableWithinProvider: false,
      })
    );
  }
}

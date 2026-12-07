export async function parseApiJsonSafely<T>(
  res: Response,
  fallbackMessage: string,
): Promise<T> {
  const raw = await res.text();
  let parsed: (T & { error?: { message?: string } }) | null = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw) as T & { error?: { message?: string } };
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (res.status === 413) {
      throw new Error(
        'The uploaded photo or audio file is too large. Please capture a smaller or shorter clip and try again.',
      );
    }
    throw new Error(parsed?.error?.message || fallbackMessage || `Request failed (${res.status}).`);
  }

  if (!parsed) {
    throw new Error(fallbackMessage || 'Unexpected response format from server.');
  }
  return parsed;
}

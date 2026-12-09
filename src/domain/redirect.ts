const PROBE_ORIGIN = 'https://redirect-check.invalid';

/**
 * Returns `next` only when it is a same-site path, otherwise `fallback`.
 * Prevents open redirects after sign-in: `//host`, `/\host`, absolute URLs
 * and paths with control characters (which browsers strip) are rejected.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!next || !next.startsWith('/')) return fallback;
  if (next[1] === '/' || next[1] === '\\') return fallback;
  if (/[\u0000-\u001f\u007f]/.test(next)) return fallback;
  try {
    const resolved = new URL(next, PROBE_ORIGIN);
    return resolved.origin === PROBE_ORIGIN ? next : fallback;
  } catch {
    return fallback;
  }
}

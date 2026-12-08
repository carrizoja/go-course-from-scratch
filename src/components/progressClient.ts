/**
 * Client-side save helper with a retry queue (design D6): failed writes are
 * retried with exponential backoff while the page stays open, and the caller
 * shows the "Couldn't save your progress…" warning meanwhile.
 */
export async function saveBlockWithRetry(
  lessonId: string,
  blockId: string,
  onFailure?: () => void,
): Promise<boolean> {
  let delay = 500;
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const res = await fetch('/api/progress/blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, blockId }),
      });
      if (res.ok) return true;
      if (res.status === 401) return false; // signed out mid-lesson: do not spin
    } catch {
      /* fall through to retry */
    }
    onFailure?.();
    await new Promise((r) => setTimeout(r, delay));
    delay = Math.min(delay * 2, 8000);
  }
  return false;
}

export const SAVE_WARNING = "Couldn't save your progress. We'll retry automatically.";

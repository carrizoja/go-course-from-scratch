import { useEffect } from 'react';

/** Persists the learner's time zone in a cookie so SSR reports use local days. */
export default function TzSync() {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const match = document.cookie.match(/(?:^|;\s*)tz=([^;]*)/);
    const current = match ? decodeURIComponent(match[1]) : null;
    if (current !== tz) {
      document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
      window.location.reload();
    }
  }, []);
  return null;
}

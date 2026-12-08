import { useEffect } from 'react';

/** Annotates [data-lesson-status] elements on prerendered pages after sign-in. */
export default function CourseStatus() {
  useEffect(() => {
    let alive = true;
    fetch('/api/progress?course=1')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data) return;
        const statuses: Record<string, string> = data.lessonStatuses ?? {};
        document.querySelectorAll<HTMLElement>('[data-lesson-status]').forEach((el) => {
          const id = el.getAttribute('data-lesson-status');
          if (!id) return;
          const s = statuses[id];
          if (s === 'completed') el.textContent = 'completed';
          else if (s === 'in-progress') el.textContent = 'in progress';
          else if (s) el.textContent = 'not started';
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return null;
}

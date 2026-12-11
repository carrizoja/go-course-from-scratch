import { useEffect, useRef, useState } from 'react';

export default function SettingsPanel() {
  const deleteInputRef = useRef<HTMLInputElement>(null);
  const [hydrated, setHydrated] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [deleteText, setDeleteText] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setHydrated(true);
    const preTyped = deleteInputRef.current?.value;
    if (preTyped) setDeleteText(preTyped);
  }, []);

  const doReset = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/progress/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (res.ok) {
        setResetMsg('Progress reset. Everything is back to 0%.');
        window.location.reload();
      } else {
        setResetMsg('Reset failed. Please try again.');
      }
    } catch {
      setResetMsg('Reset failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/auth/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: deleteText }),
      });
      if (res.ok) {
        window.location.href = '/';
        return;
      }
    } catch {
      /* stay on page */
    }
    setBusy(false);
  };

  return (
    <div className="space-y-8" data-settings-hydrated={hydrated ? 'true' : undefined}>
      <section aria-labelledby="reset-heading">
        <h2 id="reset-heading" className="text-xl font-semibold">Reset progress</h2>
        <p className="mt-1 text-sm">
          Removes all completions, attempts and milestone submissions. Your account stays signed in.
        </p>
        {!confirmReset ? (
          <button type="button" onClick={() => setConfirmReset(true)} className="mt-2 rounded border border-current px-3 py-1.5 text-sm font-semibold">
            Reset progress
          </button>
        ) : (
          <span className="mt-2 flex items-center gap-2">
            <span className="text-sm font-medium">Are you sure?</span>
            <button type="button" onClick={() => void doReset()} disabled={busy} className="rounded bg-red-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
              Yes, reset everything
            </button>
            <button type="button" onClick={() => setConfirmReset(false)} className="text-sm underline">
              Cancel
            </button>
          </span>
        )}
        {resetMsg && <p className="mt-2 text-sm" aria-live="polite">{resetMsg}</p>}
      </section>

      <section aria-labelledby="delete-heading">
        <h2 id="delete-heading" className="text-xl font-semibold">Delete account</h2>
        <p className="mt-1 text-sm">
          Permanently removes your account and all progress, attempts and submissions. Type{' '}
          <code className="font-mono">DELETE</code> to enable the button.
        </p>
        <label className="mt-2 block text-sm font-medium" htmlFor="delete-confirm">
          Type DELETE to confirm
        </label>
        <input
          ref={deleteInputRef}
          id="delete-confirm"
          type="text"
          value={deleteText}
          onChange={(e) => setDeleteText(e.target.value)}
          className="mt-1 rounded border border-slate-400 bg-transparent px-2 py-1.5 font-mono"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => void doDelete()}
          disabled={deleteText !== 'DELETE' || busy}
          className="ml-2 rounded bg-red-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          Delete account
        </button>
      </section>
    </div>
  );
}

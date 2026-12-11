import { useEffect, useRef, useState } from 'react';
import { saveBlockWithRetry, SAVE_WARNING } from './progressClient';

interface Props {
  lessonId: string;
  blockId: string;
  prompt: string;
  blanks: string[][];
  explanation: string;
  signedIn: boolean;
}

export default function Blank({ lessonId, blockId, prompt, blanks, explanation, signedIn }: Props) {
  const authCheckRef = useRef<Promise<boolean> | null>(null);
  const [values, setValues] = useState<string[]>(blanks.map(() => ''));
  const [results, setResults] = useState<boolean[] | null>(null);
  const [saveWarning, setSaveWarning] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(signedIn);
  useEffect(() => {
    const check = fetch('/api/me')
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => {
        const authed = !!d.user;
        setIsSignedIn(authed);
        return authed;
      })
      .catch(() => false);
    authCheckRef.current = check;
  }, []);

  const parts = prompt.split('___');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = values.map((v, i) => (blanks[i] ?? []).some((a) => a.trim() === v.trim()));
    setResults(res);
    if (res.every(Boolean)) {
      const resolveAuth = authCheckRef.current ?? Promise.resolve(isSignedIn);
      void resolveAuth.then((authed) => {
        if (!authed) return;
        return saveBlockWithRetry(lessonId, blockId, () => setSaveWarning(true)).then((ok) => {
          if (ok) setSaveWarning(false);
        });
      });
    }
  };

  const allCorrect = results !== null && results.every(Boolean);

  return (
    <form onSubmit={submit} className="rounded border border-slate-300 p-4 dark:border-slate-700" data-block={blockId}>
      <p className="font-medium">
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < values.length && (
              <span className="mx-1 inline-flex flex-col">
                <input
                  type="text"
                  value={values[i]}
                  onChange={(e) => {
                    const next = [...values];
                    next[i] = e.target.value;
                    setValues(next);
                    setResults(null);
                  }}
                  aria-label={`Blank ${i + 1}`}
                  className={`mx-0.5 inline-block w-48 rounded border bg-transparent px-1 py-0.5 font-mono text-sm ${
                    results !== null
                      ? results[i]
                        ? 'border-green-600 text-green-700 dark:text-green-400'
                        : 'border-red-600 text-red-700 dark:text-red-400'
                      : 'border-slate-400'
                  }`}
                />
                <span aria-live="polite" className="text-xs">
                  {results !== null ? (results[i] ? 'correct' : 'incorrect') : ''}
                </span>
              </span>
            )}
          </span>
        ))}
      </p>
      <button
        type="submit"
        className="mt-3 rounded bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        Check blanks
      </button>
      <div aria-live="polite" role="status" className="mt-2">
        {allCorrect && (
          <p className="font-semibold text-green-700 dark:text-green-400">
            Correct. <span className="font-normal">{explanation}</span>
          </p>
        )}
        {results !== null && !allCorrect && (
          <p className="font-semibold text-red-700 dark:text-red-400">Not quite — check the marked blanks and try again.</p>
        )}
        {saveWarning && allCorrect && (
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">{SAVE_WARNING}</p>
        )}
      </div>
    </form>
  );
}

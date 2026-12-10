import { useEffect, useRef, useState } from 'react';
import { saveBlockWithRetry, SAVE_WARNING } from './progressClient';

interface Props {
  lessonId: string;
  blockId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  signedIn: boolean;
}

export default function Mcq({ lessonId, blockId, prompt, options, correctIndex, explanation, signedIn }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const authCheckRef = useRef<Promise<boolean> | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [saveWarning, setSaveWarning] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(signedIn);
  useEffect(() => {
    setHydrated(true);
    const preChecked = formRef.current?.querySelector<HTMLInputElement>('input[type="radio"]:checked');
    if (preChecked) {
      const idx = Number(preChecked.value);
      if (!Number.isNaN(idx)) setSelected(idx);
    }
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selected === null) return;
    if (selected === correctIndex) {
      setFeedback('correct');
      const resolveAuth = authCheckRef.current ?? Promise.resolve(isSignedIn);
      void resolveAuth.then((authed) => {
        if (!authed) return;
        return saveBlockWithRetry(lessonId, blockId, () => setSaveWarning(true)).then((ok) => {
          if (ok) setSaveWarning(false);
        });
      });
    } else {
      setFeedback('wrong');
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="rounded border border-slate-300 p-4 dark:border-slate-700"
      data-block={blockId}
      data-hydrated={hydrated ? 'true' : undefined}
    >
      <fieldset>
        <legend className="font-medium">{prompt}</legend>
        <div className="mt-2 flex flex-col gap-2">
          {options.map((opt, i) => (
            <label key={i} className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name={`mcq-${blockId}`}
                value={i}
                checked={selected === i}
                onChange={() => {
                  setSelected(i);
                  setFeedback(null);
                }}
                aria-label={opt}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button
        type="submit"
        disabled={selected === null}
        className="mt-3 rounded bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
      >
        Check answer
      </button>
      <div aria-live="polite" role="status" className="mt-2">
        {feedback === 'correct' && (
          <p className="font-semibold text-green-700 dark:text-green-400">
            Correct. <span className="font-normal">{explanation}</span>
          </p>
        )}
        {feedback === 'wrong' && (
          <p className="font-semibold text-red-700 dark:text-red-400">
            Not quite. <span className="font-normal">{explanation}</span>
          </p>
        )}
        {saveWarning && feedback === 'correct' && (
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">{SAVE_WARNING}</p>
        )}
      </div>
    </form>
  );
}

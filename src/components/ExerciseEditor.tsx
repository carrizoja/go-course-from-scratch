import { useEffect, useRef, useState } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import { go } from '@codemirror/lang-go';

interface TestResultView {
  name: string;
  passed: boolean;
  message: string;
}

interface RunResponse {
  output?: string;
  errors?: string;
  vetErrors?: string;
  tests?: TestResultView[];
  passed?: boolean;
  message?: string;
  unavailable?: boolean;
  error?: string;
}

interface Props {
  exerciseId: string;
  lessonId: string;
  blockId: string;
  title: string;
  instructions: string;
  starterCode: string;
}

const UNAVAILABLE = 'The Go Playground is unavailable right now. Your code is safe; try again in a moment.';

export default function ExerciseEditor({ exerciseId, lessonId, blockId, title, instructions, starterCode }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const draftKey = `draft:${exerciseId}`;
  const [busy, setBusy] = useState<'run' | 'check' | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [result, setResult] = useState<RunResponse | null>(null);
  const [saveWarning, setSaveWarning] = useState(false);

  useEffect(() => {
    fetch('/api/me')
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setSignedIn(!!d.user))
      .catch(() => setSignedIn(false));
  }, []);

  useEffect(() => {
    if (!hostRef.current) return;
    let initial = starterCode;
    try {
      const draft = window.localStorage.getItem(draftKey);
      if (draft) initial = draft;
    } catch {
      /* storage unavailable */
    }
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: initial,
        extensions: [
          history(),
          syntaxHighlighting(defaultHighlightStyle),
          go(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          EditorView.lineWrapping,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              try {
                window.localStorage.setItem(draftKey, update.state.doc.toString());
              } catch {
                /* storage unavailable */
              }
            }
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => view.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getCode = () => viewRef.current?.state.doc.toString() ?? starterCode;

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    viewRef.current?.dispatch({
      changes: { from: 0, to: viewRef.current.state.doc.length, insert: starterCode },
    });
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
    setConfirmReset(false);
    setResult(null);
  };

  const runMode = async (mode: 'run' | 'check') => {
    setBusy(mode);
    setResult(null);
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId, lessonId, blockId, mode, code: getCode() }),
      });
      const data = (await res.json().catch(() => ({}))) as RunResponse;
      if (res.status === 401) {
        setSignedIn(false);
        setResult({ message: 'Sign in to run code and save progress' });
        return;
      }
      if (data.unavailable || res.status === 502) {
        setResult({ unavailable: true, message: UNAVAILABLE });
        return;
      }
      if (res.status === 429) {
        setResult({ message: data.message ?? "You're running code too fast. Try again in a few seconds." });
        return;
      }
      if (res.status === 413) {
        setResult({ message: data.message ?? 'Code is too large to run (limit 64 KB).' });
        return;
      }
      setResult(data);
      if (mode === 'check' && data.passed) {
        // The server records the attempt (and completion on pass) atomically
        // via record_attempt; nothing else to save from the client.
        setSaveWarning(false);
      }
    } catch {
      setResult({ unavailable: true, message: UNAVAILABLE });
    } finally {
      setBusy(null);
    }
  };

  const allPassed = result?.tests && result.tests.length > 0 && result.tests.every((t) => t.passed) && result.passed;

  return (
    <section aria-label={`Code exercise: ${title}`} className="rounded border border-slate-300 p-4 dark:border-slate-700" data-block={blockId}>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-sm">{instructions}</p>

      <div
        ref={hostRef}
        className="mt-3 min-h-40 rounded border border-slate-400 bg-white font-mono text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 [&_.cm-editor]:rounded [&_.cm-scroller]:font-mono"
        role="group"
        aria-label="Go code editor"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="rounded border border-current px-3 py-1.5 text-sm font-semibold hover:opacity-80"
        >
          {confirmReset ? 'Confirm reset' : 'Reset'}
        </button>
        {confirmReset && (
          <button type="button" onClick={() => setConfirmReset(false)} className="text-sm underline">
            Cancel reset
          </button>
        )}
        {signedIn === null ? (
          <span className="text-sm opacity-70">Loading editor…</span>
        ) : !signedIn ? (
          <span className="text-sm font-medium">
            <a href="/auth/signin" className="underline">
              Sign in to run code and save progress
            </a>
          </span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => void runMode('run')}
              disabled={busy !== null}
              className="rounded bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
            >
              Run
            </button>
            <button
              type="button"
              onClick={() => void runMode('check')}
              disabled={busy !== null}
              className="rounded bg-green-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
            >
              Check
            </button>
          </>
        )}
      </div>

      <div aria-live="polite" className="mt-3">
        {busy !== null && <p className="text-sm font-medium">Running…</p>}
        {saveWarning && <p className="text-sm text-amber-700 dark:text-amber-400">Couldn't save your progress. We'll retry automatically.</p>}
        {result?.message && !result.unavailable && <p className="text-sm font-medium">{result.message}</p>}
        {result?.unavailable && <p className="text-sm font-medium">{result.message ?? UNAVAILABLE}</p>}
        {result?.errors && (
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-red-50 p-3 font-mono text-sm text-red-800 dark:bg-red-950 dark:text-red-300" data-testid="compiler-errors">
            {result.errors}
          </pre>
        )}
        {result?.vetErrors && (
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-amber-50 p-3 font-mono text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            {result.vetErrors}
          </pre>
        )}
        {result?.output && (
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-slate-100 p-3 font-mono text-sm dark:bg-slate-800" data-testid="run-output">
            {result.output}
          </pre>
        )}
        {result?.tests && result.tests.length > 0 && (
          <div className="mt-2">
            {allPassed ? <p className="font-semibold text-green-700 dark:text-green-400">All tests passed</p> : null}
            <ul className="mt-1 space-y-1">
              {result.tests.map((t) => (
                <li key={t.name} className="text-sm">
                  <span className={t.passed ? 'font-semibold text-green-700 dark:text-green-400' : 'font-semibold text-red-700 dark:text-red-400'}>
                    {t.passed ? 'PASS' : 'FAIL'}
                  </span>{' '}
                  <span className="font-mono">{t.name}</span>
                  {t.message ? <span className="block whitespace-pre-wrap text-red-800 dark:text-red-300">{t.message}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

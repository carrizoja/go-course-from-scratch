import { useState } from 'react';

interface Props {
  label: string;
  text: string;
}

export default function KitCopy({ label, text }: Props) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-label={`Copy ${label}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
        className="rounded border border-current px-2 py-1 text-xs font-semibold hover:opacity-80"
      >
        Copy
      </button>
      <p aria-live="polite" className="mt-1 text-xs">
        {copied ? 'Copied.' : ''}
      </p>
    </div>
  );
}

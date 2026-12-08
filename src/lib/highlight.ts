const KEYWORDS = new Set([
  'package', 'import', 'func', 'var', 'const', 'type', 'struct', 'interface',
  'map', 'chan', 'go', 'defer', 'return', 'if', 'else', 'for', 'range',
  'switch', 'case', 'default', 'break', 'continue', 'fallthrough', 'select',
]);
const TYPES = new Set([
  'string', 'int', 'int64', 'float64', 'bool', 'byte', 'rune', 'error', 'any',
]);

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Tiny Go syntax highlighter for lesson text blocks (server-rendered). */
export function highlightGo(code: string): string {
  const tokenRe = /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|(.)/g;
  let out = '';
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(code)) !== null) {
    const [tok, com, str, num, word] = m;
    if (com) out += `<span class="tok-com">${escapeHtml(com)}</span>`;
    else if (str) out += `<span class="tok-str">${escapeHtml(str)}</span>`;
    else if (num) out += `<span class="tok-num">${escapeHtml(num)}</span>`;
    else if (word) {
      const cls = KEYWORDS.has(word) ? 'tok-kw' : TYPES.has(word) ? 'tok-type' : '';
      out += cls ? `<span class="${cls}">${escapeHtml(word)}</span>` : escapeHtml(word);
    } else {
      out += escapeHtml(tok);
    }
  }
  return out;
}

export interface TextSegment {
  kind: 'paragraph' | 'code';
  text: string;
}

/** Split a lesson text body into paragraphs and fenced code blocks. */
export function splitTextBody(body: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const parts = body.split(/```(?:go)?\n([\s\S]*?)```/);
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      segments.push({ kind: 'code', text: part.replace(/\n$/, '') });
    } else {
      for (const para of part.split(/\n{2,}/)) {
        const text = para.trim();
        if (text) segments.push({ kind: 'paragraph', text });
      }
    }
  });
  return segments;
}

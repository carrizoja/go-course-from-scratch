import { PlaygroundUnavailableError, type CodeRunner, type CompileResult } from '../ports/index.js';

export const PLAYGROUND_URL = 'https://go.dev/_/compile';
export const PLAYGROUND_TIMEOUT_MS = 15_000;

interface PlaygroundResponse {
  Body?: string;
  Events?: { Message: string; Kind: string }[] | null;
  Errors?: string;
  VetErrors?: string;
}

/**
 * Server-side adapter for the Go Playground. The browser can never call the
 * Playground directly (no CORS headers), so all calls go through /api/run.
 */
export class PlaygroundCodeRunner implements CodeRunner {
  constructor(
    private readonly fetchFn: typeof fetch = fetch,
    private readonly url: string = PLAYGROUND_URL,
    private readonly timeoutMs: number = PLAYGROUND_TIMEOUT_MS,
  ) {}

  async compile(body: string): Promise<CompileResult> {
    let res: Response;
    try {
      const form = new URLSearchParams({ body, version: '2', withVet: 'true' });
      res = await this.fetchFn(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new PlaygroundUnavailableError();
    }
    if (!res.ok) throw new PlaygroundUnavailableError();

    let data: PlaygroundResponse;
    try {
      data = (await res.json()) as PlaygroundResponse;
    } catch {
      throw new PlaygroundUnavailableError();
    }
    // Unexpected shape (e.g. an HTML error page proxied as JSON) => unavailable.
    const hasKnownShape =
      typeof data === 'object' &&
      data !== null &&
      ('Events' in data || 'Errors' in data || 'Body' in data);
    if (!hasKnownShape) throw new PlaygroundUnavailableError();

    const output = (data.Events ?? []).map((e) => e.Message).join('') || data.Body || '';
    return {
      output,
      errors: data.Errors ?? '',
      vetErrors: data.VetErrors ?? '',
    };
  }
}

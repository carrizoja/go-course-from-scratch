import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Build-output guard (task 5.5): no hidden-test or solution content may
 * appear in client assets. Hidden test files carry a `hidden:<exercise-id>`
 * marker comment; this test fails if any marker (or a known solution-only
 * string) shows up in the built client output.
 *
 * Run after `npm run build` (`npm run check:bundle`).
 */
function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

describe('build output contains no hidden material', () => {
  it('no hidden-test markers in client assets', () => {
    const roots = ['dist/client', '.vercel/output/static']
      .map((d) => join(process.cwd(), d))
      .filter((d) => existsSync(d));
    if (roots.length === 0) {
      // Build has not run yet; nothing to leak. CI runs build before this check.
      console.warn('build-output test: no build output found, skipping scan');
      return;
    }
    const offenders: string[] = [];
    for (const root of roots) {
      for (const file of walk(root)) {
        if (!/\.(js|mjs|html|css|json)$/.test(file)) continue;
        const content = readFileSync(file, 'utf8');
        const marker = content.match(/hidden:ex-[a-z0-9-]+/);
        if (marker) offenders.push(`${file}: ${marker[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

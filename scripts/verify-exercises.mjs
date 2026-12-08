#!/usr/bin/env node
/**
 * `npm run verify:exercises` — with the local Go toolchain (or Docker golang):
 *  - every solution passes its hidden tests (tests mode) / prints expected output (output mode)
 *  - every starter fails (tests fail or does not compile)
 *  - fixError starters fail to compile
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const useDocker = !spawnSync('which', ['go']).stdout.toString().trim() && !process.env.GO_BIN;
const goBin = process.env.GO_BIN || 'go';
const dockerImage = process.env.GO_DOCKER_IMAGE || 'golang:1.23';
const tmpRoot = join(root, '.tmp-verify');

function runGo(args, hostCwd) {
  if (useDocker) {
    // hostCwd is under root; map to /work
    const rel = hostCwd.replace(root, '') || '/';
    return spawnSync('docker', ['run', '--rm', '-v', `${root}:/work`, '-w', `/work${rel}`, dockerImage, 'go', ...args],
      { encoding: 'utf8', timeout: 180_000 });
  }
  return spawnSync(goBin, args, { cwd: hostCwd, encoding: 'utf8', timeout: 180_000 });
}

function normalize(s) {
  const lines = s.replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/[ \t]+$/, ''));
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

function prepare(dir, files) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'go.mod'), 'module exercise\n\ngo 1.23\n');
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
}

const exercisesDir = join(root, 'exercises');
const ids = readdirSync(exercisesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
const only = process.argv[2];
const failures = [];

for (const id of ids) {
  if (only && id !== only) continue;
  const dir = join(exercisesDir, id);
  const meta = load(readFileSync(join(dir, 'exercise.yaml'), 'utf8'));
  const read = (n) => (existsSync(join(dir, n)) ? readFileSync(join(dir, n), 'utf8') : null);
  const starter = read('starter.go');
  const solution = read('solution.go');
  const hidden = read('hidden_test.go');
  const expected = read('expected_output.txt');

  if (meta.mode === 'tests') {
    // solution must pass hidden tests (with race detector)
    const solDir = join(tmpRoot, `${id}-solution`);
    prepare(solDir, { 'code.go': solution, 'hidden_test.go': hidden });
    let r = runGo(['test', '-race', '-count=1', './...'], solDir);
    if (r.status !== 0) {
      // retry without -race in case gcc is unavailable
      r = runGo(['test', '-count=1', './...'], solDir);
    }
    if (r.status !== 0) failures.push(`${id}: solution does not pass hidden tests:\n${r.stdout}${r.stderr}`);

    // starter must fail
    const stDir = join(tmpRoot, `${id}-starter`);
    prepare(stDir, { 'code.go': starter, 'hidden_test.go': hidden });
    r = runGo(['test', '-count=1', './...'], stDir);
    if (r.status === 0) failures.push(`${id}: starter unexpectedly passes hidden tests`);

    // fixError starters must not compile
    if (meta.fixError) {
      const fDir = join(tmpRoot, `${id}-fix`);
      prepare(fDir, { 'main.go': starter });
      r = runGo(['build', './...'], fDir);
      if (r.status === 0) failures.push(`${id}: fixError starter compiles but should not`);
    }
  } else {
    // output mode
    const solDir = join(tmpRoot, `${id}-solution`);
    prepare(solDir, { 'main.go': solution });
    let r = runGo(['run', '.'], solDir);
    if (r.status !== 0 || normalize(r.stdout) !== normalize(expected ?? '')) {
      failures.push(`${id}: solution output mismatch. status=${r.status}\nstdout:\n${r.stdout}\nstderr:\n${r.stderr}\nexpected:\n${expected}`);
    }
    const stDir = join(tmpRoot, `${id}-starter`);
    prepare(stDir, { 'main.go': starter });
    if (meta.fixError) {
      r = runGo(['build', './...'], stDir);
      if (r.status === 0) failures.push(`${id}: fixError starter compiles but should not`);
    } else {
      r = runGo(['run', '.'], stDir);
      if (r.status === 0 && normalize(r.stdout) === normalize(expected ?? '')) {
        failures.push(`${id}: starter already produces expected output`);
      }
    }
  }
  console.log(`checked ${id} (${meta.mode})`);
}

rmSync(tmpRoot, { recursive: true, force: true });
if (failures.length) {
  console.error(`\nverify:exercises FAILED (${failures.length}):`);
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log(`\nverify:exercises OK for ${ids.length} exercises.`);

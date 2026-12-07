import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

const GUARD = path.join(import.meta.dirname, 'guard.mjs');
let repo;

before(() => {
  repo = mkdtempSync(path.join(tmpdir(), 'guard-test-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' });
  git('init', '-q', '-b', 'main');
  writeFileSync(path.join(repo, 'README.md'), 'x');
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'init');
  git('switch', '-q', '-c', 'feat/x');
});

after(() => rmSync(repo, { recursive: true, force: true }));

function decide(tool, toolInput, branch = 'feat/x') {
  execFileSync('git', ['switch', '-q', branch], { cwd: repo });
  const run = spawnSync(process.execPath, [GUARD], {
    input: JSON.stringify({ tool_name: tool, tool_input: toolInput, cwd: repo }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: repo },
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : 'allow';
}

const bash = (command, branch) => decide('Bash', { command }, branch);

describe('secrets', () => {
  for (const command of ['cat .env', 'cat .env.local', 'Get-Content .env.production', 'cp .env.example .env']) {
    test(`denies: ${command}`, () => assert.equal(bash(command), 'deny'));
  }
  for (const command of ['cat .env.example', 'grep -r import.meta.env src', 'node -e "console.log(process.env.HOME)"', 'echo $env:PATH']) {
    test(`allows: ${command}`, () => assert.equal(bash(command), 'allow'));
  }
  test('denies Write to .env', () => assert.equal(decide('Write', { file_path: path.join(repo, '.env') }), 'deny'));
  test('allows Write to .env.example', () => assert.equal(decide('Write', { file_path: path.join(repo, '.env.example') }), 'allow'));
});

describe('git on main', () => {
  test('denies commit on main', () => assert.equal(bash('git add . && git commit -m x', 'main'), 'deny'));
  test('denies push on main', () => assert.equal(bash('git push', 'main'), 'deny'));
  test('denies pushing to main from a feature branch', () => assert.equal(bash('git push origin HEAD:main'), 'deny'));
  test('allows commit on a feature branch', () => assert.equal(bash('git commit -m "feat(x): y"'), 'allow'));
  test('does not treat git log --grep commit as a commit', () => assert.equal(bash('git log --grep commit', 'main'), 'allow'));
  test('checks the repo given by -C', () => assert.equal(bash(`git -C "${repo}" commit -m x`, 'main'), 'deny'));
});

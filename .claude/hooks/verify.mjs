// `verify.mjs baseline` (UserPromptSubmit) records the code fingerprint at the start of a turn.
// `verify.mjs stop` (Stop) type-checks and lints only if this turn changed the code, so Q&A turns
// and the user's own unfinished edits never trigger it. Lints only changed files because a full
// `eslint src` takes minutes; gives up after MAX_RETRIES consecutive blocks.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const WATCHED = ['src', 'package.json', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'vite.config.ts', 'eslint.config.mjs'];
const LINTABLE = /^src\/.*\.(ts|tsx)$/;
const MAX_RETRIES = 3;
const MAX_SESSIONS = 20;

const mode = process.argv[2];
const input = JSON.parse(await readStdin());
const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const sessionId = input.session_id || 'default';
const stateFile = path.resolve(projectDir, git(['rev-parse', '--git-path', 'claude-verify.json']) || '.git/claude-verify.json');
const state = loadState();
const fingerprint = codeFingerprint();

if (mode === 'baseline') {
  const baselines = Object.entries({ ...state.baselines, [sessionId]: fingerprint }).slice(-MAX_SESSIONS);
  saveState({ ...state, baselines: Object.fromEntries(baselines) });
  process.exit(0);
}

if (state.baselines?.[sessionId] === fingerprint || state.okFingerprint === fingerprint) process.exit(0);

if (!existsSync(path.join(projectDir, 'node_modules', '.bin'))) {
  process.stdout.write(JSON.stringify({ systemMessage: 'Harness: chưa có node_modules (chạy npm install), bỏ qua tự kiểm tra lượt này.' }));
  process.exit(0);
}

const failures = [];
const tsc = run('npx tsc -b');
if (tsc.status !== 0) failures.push(['npx tsc -b', tsc]);

const changed = changedFiles().filter((f) => LINTABLE.test(f) && existsSync(path.join(projectDir, f)));
if (changed.length) {
  const eslint = run(`npx eslint ${changed.map((f) => `"${f}"`).join(' ')}`);
  if (eslint.status !== 0) failures.push(['eslint (file đã đổi)', eslint]);
}

if (!failures.length) {
  saveState({ ...state, okFingerprint: fingerprint, retries: 0 });
  process.exit(0);
}

const retries = input.stop_hook_active ? (state.retries || 0) + 1 : 1;
saveState({ ...state, retries });
const labels = failures.map(([label]) => label).join(', ');
if (retries > MAX_RETRIES) {
  process.stdout.write(JSON.stringify({ systemMessage: `Harness: ${labels} vẫn lỗi sau ${MAX_RETRIES} lần sửa, đã dừng tự kiểm tra. Xem lại thủ công.` }));
  process.exit(0);
}

const details = failures
  .map(([label, r]) => `--- ${label}\n${`${r.stdout || ''}\n${r.stderr || ''}`.trim().split('\n').slice(-50).join('\n')}`)
  .join('\n\n');
process.stderr.write(
  `Chưa được kết thúc: ${labels} thất bại sau thay đổi của lượt này. Sửa lỗi rồi mới báo xong. `
  + 'Nếu lỗi nằm ở file bạn không sửa trong lượt này (thay đổi dở của người dùng), đừng sửa: dừng và báo người dùng.\n\n'
  + `${details}\n`,
);
process.exit(2);

function run(command) {
  return spawnSync(command, { cwd: projectDir, shell: true, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

function changedFiles() {
  const tracked = git(['diff', '--name-only', 'HEAD', '--', 'src']).split('\n');
  const untracked = git(['ls-files', '--others', '--exclude-standard', '--', 'src']).split('\n');
  return [...tracked, ...untracked].filter(Boolean);
}

// Committed content (tree object ids) + uncommitted diff + untracked files, limited to WATCHED,
// so docs-only commits or switching to an identical tree do not force a re-check.
function codeFingerprint() {
  const hash = createHash('sha256');
  hash.update(git(['ls-tree', 'HEAD', '--', ...WATCHED]));
  hash.update(git(['diff', 'HEAD', '--', ...WATCHED]));
  for (const file of git(['ls-files', '--others', '--exclude-standard', '--', ...WATCHED]).split('\n').filter(Boolean)) {
    hash.update(file);
    const abs = path.join(projectDir, file);
    if (existsSync(abs)) hash.update(readFileSync(abs));
  }
  return hash.digest('hex');
}

function git(gitArgs) {
  try {
    return execFileSync('git', gitArgs, { cwd: projectDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }).trim();
  } catch {
    return '';
  }
}

function loadState() {
  try {
    return JSON.parse(readFileSync(stateFile, 'utf8'));
  } catch {
    return {};
  }
}

function saveState(next) {
  try {
    writeFileSync(stateFile, JSON.stringify(next));
  } catch {
    // State is an optimization; losing it only means re-running the check.
  }
}

async function readStdin() {
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  return data || '{}';
}

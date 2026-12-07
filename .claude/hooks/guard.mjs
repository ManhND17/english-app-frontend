// PreToolUse: enforces CLAUDE.md rules that must not depend on the model remembering them.
// A guardrail against mistakes, not a security boundary: shell globs or indirection can bypass it.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const SECRET_PATTERNS = [
  /(^|[\s"'`/\\=<>|;(:])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s"'`;|)&>,])/,
];
const PROTECTED_BRANCHES = new Set(['main', 'master']);
// `git [-C dir | -c key=val]... <commit|push> ...`; group 1 holds the options.
const GIT_WRITE = /\bgit((?:\s+-[Cc]\s+(?:"[^"]*"|'[^']*'|\S+))*)\s+(commit|push)\b([^|;&\n]*)/g;

const input = JSON.parse(await readStdin());
const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const tool = input.tool_name;
const args = input.tool_input || {};

if (tool === 'Bash' || tool === 'PowerShell') checkShell(String(args.command || ''));
if (['Edit', 'Write', 'MultiEdit', 'Grep'].includes(tool)) checkPath(String(args.file_path || args.path || ''), tool);
process.exit(0);

function checkShell(command) {
  if (SECRET_PATTERNS.some((p) => p.test(command))) {
    deny('Lệnh chạm vào file .env* (bí mật cục bộ, không đọc/in/commit). Hỏi người dùng nếu cần giá trị VITE_*; .env.example thì được.');
  }
  for (const [, options, subcommand, rest] of command.matchAll(GIT_WRITE)) {
    const dirOption = /-C\s+("[^"]*"|'[^']*'|\S+)/.exec(options)?.[1]?.replace(/^["']|["']$/g, '');
    const repoDir = path.resolve(input.cwd || projectDir, dirOption || '.');
    const branch = git(['branch', '--show-current'], repoDir);
    if (PROTECTED_BRANCHES.has(branch)) {
      deny(`Đang ở nhánh ${branch}. Không ${subcommand} trực tiếp trên ${branch}: tạo nhánh feat/<tên> hoặc fix/<tên> từ origin/main (git switch --no-track -c <nhánh>; thay đổi chưa commit sẽ đi theo).`);
    }
    if (subcommand === 'push' && /(\s|:)(main|master)(\s|$)/.test(rest)) {
      deny('Không push lên main; main chỉ nhận merge qua PR.');
    }
  }
}

function checkPath(filePath, toolName) {
  if (filePath && SECRET_PATTERNS.some((p) => p.test(filePath.replace(/\\/g, '/')))) {
    deny(`${toolName} vào file .env* bị chặn (bí mật cục bộ).`);
  }
}

function git(gitArgs, cwd) {
  try {
    return execFileSync('git', gitArgs, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function deny(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
  }));
  process.exit(0);
}

async function readStdin() {
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  return data || '{}';
}

// SessionStart: stdout is injected as context so Claude knows the branch state before touching code.
import { execFileSync } from 'node:child_process';

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const branch = git(['branch', '--show-current']) || '(detached HEAD)';
const dirty = git(['status', '--porcelain']).split('\n').filter(Boolean).length;
const behind = git(['rev-list', '--count', 'HEAD..origin/main']);
const backendBranch = git(['-C', '../english-app-backend', 'branch', '--show-current']);

const lines = [`[harness] english-app-frontend · nhánh ${branch} · ${dirty} file chưa commit · sau origin/main ${behind || '?'} commit (theo lần fetch gần nhất)`];
if (branch === 'main' || branch === 'master') {
  lines.push('Đang ở main: trước khi sửa code, tạo nhánh: git fetch origin && git switch --no-track -c feat/<tên>|fix/<tên> origin/main.');
}
if (backendBranch) lines.push(`Backend ../english-app-backend đang ở nhánh ${backendBranch} (tính năng full-stack dùng cùng tên nhánh ở hai repo).`);
lines.push('Hook đang bật: chặn .env*, chặn commit/push trên main, tự chạy tsc -b + eslint file đã đổi khi kết thúc lượt nếu lượt đó đổi src/.');
process.stdout.write(lines.join('\n') + '\n');

function git(args) {
  try {
    return execFileSync('git', args, { cwd: projectDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

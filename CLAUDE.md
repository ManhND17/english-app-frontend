# english-app-frontend (Nexlingo Admin)

Web quản trị cho app học tiếng Anh, dành cho role `ADMIN` và `TEACHER`. Học viên (`STUDENT`) dùng app Flutter (repo khác) — không xây màn hình học viên ở đây.
Backend: `../english-app-backend` (Spring Boot, base `/api/v1`).

## Stack
React 18 · TypeScript (strict) · Vite 5 · react-router-dom 6 · lucide-react. **Không có** UI kit, CSS framework, state manager, data-fetching lib — giữ nguyên, không tự thêm thư viện khi chưa được đồng ý.

## Lệnh
```bash
npm install
npm run dev        # http://localhost:5173, API theo VITE_API_URL
npm run build      # tsc -b && vite build — PHẢI pass trước khi báo xong
```
Chưa có test runner; `npm run build` là cổng kiểm tra kiểu. `npm run lint` (ESLint, chỉ rule về comment) chạy local trước khi báo xong.

## Cấu trúc
| Thư mục | Vai trò |
|---|---|
| `src/pages/` | Màn hình nghiệp vụ (`XxxManagementPage.tsx`, `XxxDetailPage.tsx`) |
| `src/pages/DashboardPage.tsx` | Shell sau đăng nhập: menu theo role (`navGroups`), map URL → page |
| `src/components/<domain>/` | Component theo domain; `components/common/` dùng chung; `components/layout/` khung |
| `src/services/xxxService.ts` | Gọi API theo domain, object `export const xxxService = { ... }` |
| `src/lib/api.ts` | HTTP client duy nhất: gắn token, refresh 401, unwrap `ApiResponse.data`, ném `ApiError` |
| `src/lib/toast.ts` | Thông báo: `toast.success/error/warning/info` |
| `src/types.ts` | Toàn bộ type/contract API (khớp DTO backend) |
| `src/hooks/` | `useAuth`, `useDebouncedSearch` |
| `src/styles/*.css` | CSS theo domain, import trong `src/main.tsx`; token ở `tokens.css` |
| `src/utils/` | Hàm thuần: format, ngày, ảnh |

## Quy chuẩn (chi tiết trong `.claude/rules/`, tự nạp theo file đang sửa)
- UI text tiếng Việt; tên biến/hàm/comment tiếng Anh.
- Comment: **mặc định không viết**; chỉ giải thích vì sao hoặc cảnh báo bẫy, không bắt chước mật độ comment của code cũ (xem `.claude/rules/comments.md`).
- Ẩn/hiện theo role chỉ là UX — backend mới là nơi phân quyền thật.
- Không dùng `any`; type API đặt trong `src/types.ts`.
- Không lưu thêm dữ liệu nhạy cảm vào `localStorage` ngoài session hiện có.
- `.env` không commit; chỉ biến `VITE_*` công khai (không đặt secret vào frontend).

## Git
- Commit message viết tiếng Anh, theo Conventional Commits: `feat|fix|refactor|test|docs|chore(scope): short description` (ví dụ `fix(auth): reject expired OTP`); mỗi commit một mục đích.
- Commit/push chỉ khi người dùng yêu cầu.
- Không làm việc hay commit trực tiếp trên `main`. Trước khi làm chức năng hoặc sửa lỗi, tạo nhánh từ `main` mới nhất: `git fetch origin && git switch --no-track -c <tên-nhánh> origin/main`.
- Luôn thêm `--no-track` khi tạo nhánh từ `origin/main` (không thì `git push` đẩy thẳng vào `main`); lần push đầu dùng `git push -u origin <tên-nhánh>`.
- Tên nhánh theo kebab-case: `feat/<tên>` cho chức năng, `fix/<tên>` cho sửa lỗi. Một nhánh một chức năng; chức năng đụng cả backend và frontend dùng cùng tên nhánh ở hai repo.
- Nếu đang ở `main` (hoặc nhánh không liên quan) mà đã có thay đổi chưa commit: dừng, báo người dùng rồi tạo nhánh mới trước khi commit; thay đổi chưa commit đi theo sang nhánh mới.

## Hooks (`.claude/hooks/`, khai báo trong `.claude/settings.json`)
- `guard.mjs` (PreToolUse): chặn lệnh/công cụ chạm `.env*` (trừ `.env.example`), `git commit`/`push` khi đang ở `main` hoặc push lên `main`. Là rào chống nhầm, không phải ranh giới bảo mật.
- `verify.mjs` (UserPromptSubmit + Stop): nếu lượt đó làm đổi `src/` hoặc config build, chạy `npx tsc -b` + ESLint trên file `.ts/.tsx` đã đổi trước khi Claude kết thúc; lỗi thì phải sửa tiếp (tối đa 3 lần). Lượt chỉ hỏi đáp hoặc cây code đã pass thì bỏ qua. `vite build` vẫn cần chạy trước khi báo xong.
- `session-context.mjs` (SessionStart): báo nhánh hiện tại của frontend và backend, số file chưa commit.
- Test hook: `node --test ".claude/hooks/*.test.mjs"` (chạy lại sau khi sửa hook).

## Skills của repo
- `new-admin-page` — thêm màn hình quản trị mới (type, service, page, CSS, menu).
- `sync-backend-api` — đồng bộ type/service với DTO/controller backend.
- `react-code-review` — review code React/TS theo quy chuẩn dự án.

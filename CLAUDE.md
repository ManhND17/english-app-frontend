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
Chưa có lint/test runner; `npm run build` là cổng kiểm tra kiểu duy nhất.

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

## Quy chuẩn
@CODING_STANDARDS.md

Bổ sung (chi tiết trong `.claude/rules/`):
- UI text tiếng Việt; tên biến/hàm/comment tiếng Anh.
- Comment: chỉ giải thích **vì sao**, không lặp lại code, không JSDoc thừa khi đã có type, không ghi lịch sử thay đổi (xem `.claude/rules/comments.md`).
- Ẩn/hiện theo role chỉ là UX — backend mới là nơi phân quyền thật.
- Không dùng `any`; type API đặt trong `src/types.ts`.
- Không lưu thêm dữ liệu nhạy cảm vào `localStorage` ngoài session hiện có.
- `.env` không commit; chỉ biến `VITE_*` công khai (không đặt secret vào frontend).

## Skills của repo
- `new-admin-page` — thêm màn hình quản trị mới (type, service, page, CSS, menu).
- `sync-backend-api` — đồng bộ type/service với DTO/controller backend.
- `react-code-review` — review code React/TS theo quy chuẩn dự án.

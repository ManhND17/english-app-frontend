---
paths:
  - "src/pages/**/*.tsx"
  - "src/components/**/*.tsx"
  - "src/styles/**/*.css"
  - "src/App.tsx"
---

# Component & styling

## Component
- Function component + hooks. Mỗi component một file, `interface Props`, `export default`.
- Trước khi tạo component mới, kiểm tra `src/components/common/` (Button, Pagination, SelectMenu, CourseSelect, DatePicker, ConfirmDeleteModal, EmptyIllustration, KpiCard, NoticeBanner, Tooltip, ScrollArea…) và `components/<domain>/`.
- Page > ~400 dòng → tách modal, bảng, form, filter bar ra `components/<domain>/`. Không làm page mới phình như `IpaManagementPage.tsx`.
- Không gọi `fetch`/`api()` trực tiếp trong component — qua `src/services/*`.

## Trạng thái màn hình (bắt buộc đủ 4)
1. **Loading** — skeleton/spinner, disable nút khi đang submit (chống double submit).
2. **Empty** — `EmptyIllustration` + câu hướng dẫn.
3. **Error** — `toast.error(err instanceof Error ? err.message : '...')`; message backend đã là tiếng Việt, ưu tiên hiển thị nó.
4. **Success** — dữ liệu + `toast.success(...)` sau thao tác ghi.

## Dữ liệu
- Tìm kiếm: `useDebouncedSearch`, reset `page` về 0 khi đổi filter.
- Phân trang server: `PageResponse<T>` + `Pagination`; không tải toàn bộ rồi lọc client.
- Effect gọi API phải xử lý unmount/race (cờ `cancelled` hoặc `AbortController`) để response cũ không ghi đè response mới.
- Thao tác phá hủy (xóa, khóa tài khoản, từ chối) → `ConfirmDeleteModal`/xác nhận trước.

## Styling
- Không inline style (ngoại lệ: giá trị động tính lúc chạy như `width: 83%`).
- Class đặt trong CSS domain tại `src/styles/<domain>.css`; file CSS mới phải import trong `src/main.tsx`.
- Màu, spacing, radius, shadow dùng biến trong `tokens.css`/`theme.css` — không hardcode hex mới.
- Responsive: kiểm tra màn hẹp (sidebar dạng drawer, bảng → card trên mobile như trang assignments).
- Import `lucide-react` trên **một dòng**.

## Accessibility
- Nút icon-only có `aria-label`/`Tooltip`; input có `<label>`; modal đóng được bằng Esc và trả focus.

---
name: react-code-review
description: Review code React + TypeScript của web admin/teacher (component, page, service, type, CSS) theo quy chuẩn dự án — tính đúng, bảo mật, hiệu năng render, tái sử dụng, UX trạng thái lỗi. Dùng khi người dùng yêu cầu review code, review PR, review thay đổi frontend.
---

# Review code React / TypeScript

## Quy trình
1. Xác định phạm vi: diff hiện tại (`git diff`, `git diff main...HEAD`) hoặc file/PR người dùng chỉ định.
2. Đọc file liên quan: service, type, component dùng chung đang có, CSS domain. Đối chiếu DTO backend (`../english-app-backend`) khi thay đổi đụng API.
3. Đánh giá theo checklist dưới. Chỉ báo vấn đề có căn cứ; không biến sở thích style thành lỗi.
4. Chạy `npm run build` nếu được phép; không tuyên bố đã chạy khi chưa chạy.

## Checklist
**Đúng đắn**
- Type khớp DTO backend; xử lý `null`/mảng rỗng; không `any`, không `as` ép kiểu che lỗi.
- `useEffect`: dependency đúng, cleanup, chống race khi đổi filter/trang nhanh, không vòng lặp setState.
- Form: validate trước submit, disable khi đang gửi, reset state khi đóng modal.
- Phân trang/filter: reset page khi đổi filter; giữ đồng bộ URL nếu trang có dùng query.

**Bảo mật**
- Không `dangerouslySetInnerHTML` với dữ liệu người dùng; URL người dùng nhập (link tài liệu, ảnh) phải kiểm tra scheme `http(s)`.
- Không log token/dữ liệu cá nhân ra console; không secret trong code/`.env` VITE.
- Ẩn nút theo role không thay thế kiểm tra backend — chỉ ra nếu PR dựa vào frontend để "chặn quyền".

**Quy chuẩn dự án** (`.claude/rules/`)
- Không inline style (trừ giá trị động); CSS ở `src/styles/<domain>.css`, dùng token.
- Network qua `src/services/*` + `api()`; không `fetch` trong component.
- Tái dùng `components/common/*`, `useDebouncedSearch`, `toast`; không trùng lặp logic format (dùng `utils/`).
- lucide-react import một dòng; component có `interface Props`, export default.
- Comment thừa: lặp lại code, JSDoc khi đã có type, ghi lịch sử thay đổi, block ngăn cách, code bị comment ra. Chỉ giữ comment giải thích lý do (`.claude/rules/comments.md`). Chỉ xét comment do diff thêm vào. Với mỗi comment mới tự hỏi "bỏ đi thì người đọc có mất thông tin không?"; nếu không thì yêu cầu xóa.

**Hiệu năng & bảo trì**
- Page quá lớn → đề xuất tách component cụ thể.
- Tính toán nặng trong render của list lớn → `useMemo`; callback truyền xuống list → cân nhắc `useCallback` (chỉ khi có lợi đo được/thấy rõ).
- Gọi API thừa (gọi lặp khi mount, không debounce search).

**UX**
- Đủ loading / empty / error / success; message lỗi hiển thị nội dung backend tiếng Việt.
- Xác nhận trước thao tác phá hủy; responsive màn hẹp; `aria-label` cho nút icon.

## Mức độ
Critical (lỗ hổng/mất dữ liệu) · High (lỗi chức năng chắc chắn xảy ra) · Medium (bảo trì, hiệu năng, quy chuẩn quan trọng) · Low (rõ ràng, style nhỏ).

## Định dạng kết quả (tiếng Việt)
1. **Tổng quan** — phạm vi, đánh giá chung, rủi ro chính.
2. **Bảng phát hiện** — ID | Mức độ | Vị trí (`file:line`) | Vấn đề | Tác động | Đề xuất.
3. **Code đề xuất** cho vấn đề quan trọng.
4. **Kiểm chứng** — build/thao tác UI cần thử.
Không có vấn đề có căn cứ → nói rõ. Không bịa số dòng hay kết quả build.

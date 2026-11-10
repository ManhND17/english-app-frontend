# Quy tắc comment

Áp dụng cho mọi code mới hoặc code đang sửa. Code tự giải thích bằng tên rõ ràng; comment chỉ để nói điều code không nói được.

## Không viết comment khi
- Nó lặp lại điều code đã nói: `// set loading`, `// gọi API`, `// render danh sách`.
- JSDoc cho component, props, hook hay hàm mà tên và type TypeScript đã đủ rõ. Type đã là tài liệu; không thêm `@param {string}` khi đã có type.
- Nó mô tả thay đổi vừa làm hoặc lịch sử: `// added for phase 3`, `// fix`, `// mới`. Việc đó thuộc commit message/PR.
- Block ngăn cách: `// ===== Handlers =====`, `{/* Header */}` bao quanh thẻ đã có tên rõ.
- Code bị comment ra. Đã có Git, xóa luôn.
- `TODO`/`FIXME` không có lý do cụ thể.

## Chỉ viết comment khi
- Giải thích **vì sao**: workaround cho trình duyệt/thư viện, quyết định UX có chủ đích, hành vi bất thường của backend, lý do phải tránh một cách làm hiển nhiên (ví dụ chống chạy effect hai lần của StrictMode, token đặt trong body chứ không trong URL).
- Cảnh báo bẫy: thứ tự bắt buộc, race condition, side effect khó thấy, đơn vị đo (giây hay mili-giây).
- Regex hoặc công thức phức tạp: một dòng nói nó khớp/tính cái gì.
- Hằng số thời gian/ngưỡng: nói nguồn hoặc lý do chọn giá trị đó nếu không hiển nhiên.

## Cách làm
- Muốn comment để giải thích đoạn code khó hiểu → đổi tên biến/hàm hoặc tách component/hook trước, comment sau.
- Ngắn: tối đa 1–3 dòng. Cần nhiều hơn thì thường là thiết kế đang phức tạp, nên nói với người dùng.
- Comment code viết tiếng Anh; không dịch hay viết lại comment cũ.
- Không xóa hay sửa comment cũ ở đoạn code mà bạn không động tới; chỉ cập nhật khi chính thay đổi của bạn làm nó sai.

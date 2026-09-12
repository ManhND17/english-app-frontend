# Frontend Coding Standards & Best Practices

Tài liệu này quy định tiêu chuẩn lập trình dành riêng cho dự án `english-app-frontend`.

## 1. Nguyên tắc Styling: Không dùng CSS Inline
- **Không sử dụng:** `style={{ ... }}` bên trong thẻ JSX.
- **Bắt buộc:** Khai báo toàn bộ style trong file CSS tại `src/styles/` với class name rõ ràng, ngữ nghĩa:
  - `src/styles/dashboard.css`: Giao diện Dashboard & Admin / Teacher workspace
  - `src/styles/login.css`: Giao diện trang Đăng nhập
  - `src/styles/feedback.css`: Giao diện thông báo, alert
  - `src/styles/tokens.css`: Design tokens & biến màu dùng chung
- **Ngoại lệ:** Chỉ sử dụng inline style khi bắt buộc phải truyền giá trị tính toán động theo thời gian thực (ví dụ: `width: 83%` của thanh progress bar).

## 2. Nguyên tắc Tái sử dụng: Tách biệt Component dùng chung
- Bất kỳ khối giao diện nào lặp lại hoặc có thể tái sử dụng phải được tạo thành component độc lập trong `src/components/`:
  - `src/components/common/KpiCard.tsx`: Thẻ hiển thị chỉ số số liệu
  - `src/components/common/RoleSwitcher.tsx`: Bộ nút chuyển đổi vai trò người dùng
  - `src/components/common/MessageComponent.tsx`: Khung hiển thị thông báo alert
  - `src/components/layout/Topbar.tsx`: Thanh điều hướng trên cùng
  - `src/components/layout/Sidebar.tsx`: Thanh menu dọc
- Mỗi component phải có file TypeScript riêng, định nghĩa rõ ràng `interface Props` và export mặc định.

## 3. Quy tắc Import Thư viện
- Toàn bộ import từ `lucide-react` hoặc các thư viện tương tự phải được định dạng **trên một dòng duy nhất**.

## 4. Quản lý Trạng thái & API Calls
- Tất cả các request mạng phải thông qua `src/lib/api.ts` hoặc các service file tại `src/services/`.
- Không hardcode API URL hay gọi `fetch()` tự do trong View Component.

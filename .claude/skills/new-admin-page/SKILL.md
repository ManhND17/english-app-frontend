---
name: new-admin-page
description: Thêm màn hình quản trị mới (hoặc tab/chức năng lớn) cho web admin/teacher React — type, service, page, component, CSS, menu và routing. Dùng khi người dùng yêu cầu "thêm trang", "làm màn hình quản lý X", "thêm chức năng X cho admin/teacher" ở frontend.
---

# Thêm màn hình quản trị

Trước tiên mở 1 trang tương tự làm mẫu (danh sách CRUD: `EnrollmentRequestsPage.tsx`, `UserManagementPage.tsx`; chi tiết: `StudentDetailPage.tsx`) và bám theo pattern của nó.

## 1. Hợp đồng API
- Đọc controller + DTO backend tương ứng trong `../english-app-backend/src/main/java/com/example/english_app/` (controller/<domain>, dto/response/<domain>). Không đoán shape JSON.
- Endpoint chưa tồn tại → dừng lại, báo người dùng (hoặc làm backend trước bằng skill `new-endpoint` bên backend nếu được yêu cầu).

## 2. Type → `src/types.ts`
Thêm type response, request, list params, union enum. Đặt gần type cùng domain.

## 3. Service → `src/services/<domain>Service.ts`
Thêm vào service sẵn có nếu cùng domain; tạo file mới nếu domain mới. Theo `.claude/rules/api-and-types.md`.

## 4. Page & component
- `src/pages/<Thing>ManagementPage.tsx` (hoặc `<Thing>DetailPage.tsx`).
- Bảng, form modal, filter bar → `src/components/<domain>/`.
- Đủ 4 trạng thái: loading, empty (`EmptyIllustration`), error (`toast.error`), success (`toast.success`).
- Tái dùng `Button`, `Pagination`, `SelectMenu`, `DatePicker`, `ConfirmDeleteModal`, `KpiCard`, `useDebouncedSearch`.
- Role: nhận `role` qua props nếu UI khác nhau giữa ADMIN/TEACHER.

## 5. CSS
- `src/styles/<domain>.css`, class tiền tố theo domain (vd `.enrollment-...`), dùng biến từ `tokens.css`.
- Import file CSS mới trong `src/main.tsx`.

## 6. Menu & routing
- `src/pages/DashboardPage.tsx`: thêm item vào `navGroups` của đúng role (`{ key, label, icon, apiPath }`), thêm nhánh render `active === '<key>'`. Route có tham số → thêm regex match như `courseRouteMatch`.
- `src/routes/routeConfig.ts`: thêm entry `{ path, label, roles }` nếu trang thuộc menu chính.
- `key` = đoạn URL (`/enrollment-requests` ↔ `key: 'enrollment-requests'`).

## 7. Kiểm tra
- `npm run build` phải pass.
- Nếu có thể chạy backend: `npm run dev`, đăng nhập đúng role, thử luồng chính + lỗi (sai quyền, validate). Nếu không chạy được, nói rõ phần nào chưa kiểm chứng trên UI.

## Checklist
- [ ] Type khớp DTO backend
- [ ] Không `fetch` trong component, không inline style, không `any`
- [ ] Loading / empty / error / success
- [ ] Xác nhận trước thao tác phá hủy; disable nút khi submit
- [ ] Menu đúng role; responsive màn hẹp
- [ ] `npm run build` pass

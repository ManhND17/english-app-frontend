---
name: sync-backend-api
description: Đồng bộ src/types.ts và src/services/* của frontend với controller/DTO/enum backend Spring Boot ở ../english-app-backend. Dùng khi backend vừa thêm/sửa API, khi gặp lỗi lệch dữ liệu (field undefined, enum lạ), hoặc người dùng yêu cầu "cập nhật type theo backend", "sync API".
---

# Đồng bộ hợp đồng API với backend

Backend: `../english-app-backend/src/main/java/com/example/english_app/`.

## 1. Xác định phạm vi
- Người dùng chỉ định domain/endpoint → chỉ làm phần đó.
- Không chỉ định → xem thay đổi gần đây bên backend:
  ```bash
  git -C ../english-app-backend log --oneline -15
  git -C ../english-app-backend diff HEAD~5 --stat -- src/main/java
  ```
  Tập trung `controller/`, `dto/`, `entity/enums/`, `exception/ErrorCode.java`.

## 2. Ánh xạ Java → TypeScript
| Java | TypeScript |
|---|---|
| `Long`, `Integer`, `int`, `Double`, `BigDecimal` | `number` |
| `String`, `LocalDate`, `LocalDateTime`, `UUID` | `string` (ISO) |
| `Boolean`/`boolean` | `boolean` (lưu ý Lombok `isActive` → JSON `isActive` hoặc `active`: kiểm tra getter/`@JsonProperty`) |
| `List<T>`/`Set<T>` | `T[]` |
| `Map<K,V>` | `Record<K, V>` |
| enum | union string literal |
| wrapper có thể null | `T \| null` |
| `PageResponse<T>` | `PageResponse<T>` |

- Controller trả `ApiResponse<T>` → service khai báo `api<T>` (api.ts đã unwrap `data`).
- URL: bỏ prefix `/api/v1` (đã có trong `VITE_API_URL`).

## 3. Cập nhật
- Sửa type trong `src/types.ts`, method trong service tương ứng.
- Field bị đổi tên/xóa → `grep -rn "<fieldCũ>" src` và sửa mọi chỗ dùng.
- Enum có giá trị mới → cập nhật label/màu (`Record<Enum, string>`) và các `switch`.

## 4. Kiểm tra
- `npm run build` pass.
- Báo cáo bảng: Endpoint/DTO | Thay đổi | File frontend đã sửa | Ghi chú (vd UI chưa hiển thị field mới).
- Lệch không thể tự quyết (backend thiếu field UI cần, đổi nghĩa) → liệt kê cho người dùng, không tự bịa field.

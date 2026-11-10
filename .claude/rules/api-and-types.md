---
paths:
  - "src/services/**/*.ts"
  - "src/lib/**/*.ts"
  - "src/types.ts"
  - "src/hooks/**/*.ts"
---

# API client, service & type

## `src/lib/api.ts`
- Là HTTP client duy nhất. Đã lo: base URL `VITE_API_URL`, Bearer token, refresh token khi 401 (single-flight), unwrap `ApiResponse.data`, ném `ApiError` (`status`, `code`, `message`, `data`).
- Không viết client thứ hai, không dùng axios, không đọc token ở chỗ khác.
- Sửa file này ảnh hưởng toàn app → giữ tương thích, giải thích rõ lý do.

## Service
- Mỗi domain một file `src/services/<domain>Service.ts`, export object:
  ```ts
  export const thingService = {
    list: (params: ThingListParams = {}) => api<PageResponse<Thing>>(`/admin/things?${toQuery(params)}`),
    create: (body: ThingRequest) => api<Thing>('/admin/things', { method: 'POST', body: JSON.stringify(body) }),
  }
  ```
- Path tương đối (không `/api/v1`, không host). Query dựng bằng `URLSearchParams`; path param của user phải `encodeURIComponent` nếu là chuỗi.
- Upload: truyền `FormData` (api tự bỏ `Content-Type`).
- Không bắt lỗi trong service — để page xử lý và hiển thị.

## Type (`src/types.ts`)
- Khớp **đúng** DTO backend: tên field, nullable (`field: string | null` hoặc `field?:` theo thực tế JSON), enum dạng union string (`'ACTIVE' | 'PENDING'`).
- Request type: `XxxRequest`; response: tên domain (`Course`, `EnrollmentRequest`); params list: `XxxListParams`.
- Không `any`; dữ liệu chưa rõ dùng `unknown` rồi thu hẹp.
- Khi backend thêm giá trị enum → cập nhật union và mọi `Record<Enum, ...>`/switch để TS báo thiếu.

## Phân biệt lỗi
- `err instanceof ApiError` → dùng `err.code` (ErrorCode backend) để xử lý đặc thù (vd 409 xung đột trạng thái → reload dữ liệu).
- 401 sau refresh thất bại → `api.ts` đã `clearSession()`; page không tự redirect.

# Quy tắc comment

**Mặc định không viết comment.** Tên rõ ràng và type TypeScript là tài liệu. Chỉ comment khi người đọc không thể tự suy ra điều đó từ code.

## Được viết (một dòng là mặc định, tối đa 3)
- **Vì sao**: quyết định UX có chủ đích, workaround trình duyệt/thư viện, hành vi bất thường của backend.
- **Bẫy**: race condition, thứ tự bắt buộc, đơn vị đo (giây hay mili-giây), side effect khó thấy.
- Regex hoặc công thức khó: nó khớp/tính cái gì.

## Không viết
- Nói lại code: `// gọi API`, `// set loading`, `// render danh sách`.
- JSDoc cho component, props, hook, hàm khi tên + type đã đủ; không `@param`/`@returns`.
- Lịch sử thay đổi (`// added for…`, `// fix`, `// mới`), block ngăn cách, code bị comment ra, TODO không lý do.
- Đoạn văn giải thích code khó hiểu: đổi tên hoặc tách component/hook thay vì giải thích.

## Khi dùng AI agent
- Không bắt chước mật độ comment của code xung quanh: code cũ nhiều comment không có nghĩa code mới cũng vậy.
- Không thêm, sửa hay dịch comment ở dòng mình không thay đổi.
- Trước khi báo xong, đọc lại diff và xóa mọi comment mà bỏ đi người đọc không mất thông tin.

## Ví dụ
```ts
// Xấu: nói lại code
// Load users from the API
const loadUsers = useCallback(async () => { ... })

// Tốt: điều code không nói được
// Two setSearchParams calls in one tick do not queue; the second drops the first.
updateParams(params => { params.set('role', value); params.delete('page') })
```

Comment viết tiếng Anh. `npm run lint` bắt code bị comment ra và TODO; phần còn lại do người review (`react-code-review`).

# English App Admin / Teacher Frontend

Base frontend cho hệ thống English App trong `D:\DATN`, dùng cùng hướng tiếp cận với `D:\VTIT\digiworld\dgw-fe`: React 18, TypeScript, Vite, React Router và Lucide icons.

## Chạy dự án

```bash
npm install
copy .env.example .env
npm run dev
```

Backend mặc định chạy ở `http://localhost:8080`. Đổi `VITE_API_URL` trong `.env` nếu khác.

## Cấu trúc thư mục

| Thư mục | Tác dụng | File mẫu |
|---|---|---|
| `src/components` | UI dùng chung: layout, button, modal, table | `AppShell.tsx` |
| `src/pages` | Mỗi màn hình nghiệp vụ theo role | `DashboardPage.tsx` |
| `src/routes` | Khai báo route và guard phân quyền | `routeConfig.ts` |
| `src/services` | Gọi API theo từng domain | `courseService.ts` |
| `src/hooks` | Logic React dùng lại | `useAuth.ts` |
| `src/types` | TypeScript models và API contracts | `index.ts` |
| `src/styles` | Design tokens và CSS module dùng chung | `tokens.css` |
| `src/utils` | Hàm thuần: format, mapping, storage | `format.ts` |
| `src/lib` | Hạ tầng nền: HTTP client | `api.ts` |

## API mapping chính

- Admin: `/api/v1/admin/users`, `/api/v1/admin/courses`, `/api/v1/admin/questions`, `/api/v1/admin/ipa`
- Teacher: `/api/v1/teacher/courses`, `/api/v1/teacher/courses/{courseId}/assignments`
- Dùng chung: `/api/v1/auth`, `/api/v1/users/me`, `/api/v1/courses/{courseId}/syllabus`, `/api/v1/courses/{courseId}/materials`

`App.tsx` hiện là trang mẫu để kiểm tra layout và chuyển role. Khi triển khai thật, thay bằng `RouterProvider` + `AppShell` trong `src/routes`.

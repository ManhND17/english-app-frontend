import type { Role } from '../types'

export const routes = [
  { path: '/dashboard', label: 'Tổng quan', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/courses', label: 'Khóa học', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/chat', label: 'Tin nhắn', roles: ['ADMIN', 'TEACHER', 'STUDENT'] as Role[] },
  { path: '/tutor', label: 'Gia sư AI', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/leaderboard', label: 'Bảng xếp hạng', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/students', label: 'Học viên', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/assignments', label: 'Bài tập & chấm điểm', roles: ['TEACHER'] as Role[] },
  { path: '/users', label: 'Người dùng', roles: ['ADMIN'] as Role[] },
  { path: '/questions', label: 'Ngân hàng câu hỏi', roles: ['ADMIN'] as Role[] },
  { path: '/skill-exercises', label: 'Bài luyện kỹ năng', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/announcements', label: 'Thông báo & nhắc nhở', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/vocabulary-review', label: 'Duyệt từ vựng', roles: ['ADMIN'] as Role[] },
  { path: '/vocabulary-imports', label: 'Nhập từ vựng', roles: ['ADMIN'] as Role[] },
  { path: '/content-sources', label: 'Nguồn học liệu', roles: ['ADMIN', 'TEACHER'] as Role[] },
  { path: '/ipa', label: 'Phát âm IPA', roles: ['ADMIN'] as Role[] },
  { path: '/settings', label: 'Cấu hình hệ thống', roles: ['ADMIN'] as Role[] },
  { path: '/audit-logs', label: 'Nhật ký quản trị', roles: ['ADMIN'] as Role[] },
]

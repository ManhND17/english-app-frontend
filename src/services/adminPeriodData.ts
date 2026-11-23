import type { AdminSubscription, UserProfile } from '../types'
import { adminService } from './adminService'
import { adminSubscriptionService } from './subscriptionPlanService'

/**
 * Dữ liệu thật BE đang có, dùng cho các khối thống kê theo thời gian của admin. Tạm thời tải danh sách về rồi lọc trên
 * giao diện; khi có API GET /admin/dashboard/stats?from&to&granularity thì thay hàm này và bỏ phần lọc phía client.
 */
export const PERIOD_FETCH_LIMIT = 1000

export interface AdminPeriodData {
  subscriptions: AdminSubscription[]
  users: UserProfile[]
  /** Có nhiều bản ghi hơn giới hạn tải: số liệu chỉ tính trên phần mới nhất. */
  subscriptionsTruncated: boolean
  usersTruncated: boolean
}

export async function loadAdminPeriodData(): Promise<AdminPeriodData> {
  const [subs, users] = await Promise.all([
    adminSubscriptionService.list({ page: 0, size: PERIOD_FETCH_LIMIT }),
    adminService.listUsers({ page: 0, size: PERIOD_FETCH_LIMIT }),
  ])
  return {
    // Thanh toán VNPay đã ngừng; các lượt cũ không còn được thống kê.
    subscriptions: (subs.content || []).filter(sub => sub.source !== 'VNPAY'),
    users: users.content || [],
    subscriptionsTruncated: subs.totalElements > (subs.content?.length ?? 0),
    usersTruncated: users.totalElements > (users.content?.length ?? 0),
  }
}

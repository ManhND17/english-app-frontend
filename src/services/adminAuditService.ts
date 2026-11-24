import { api } from '../lib/api'
import type { AdminAuditLog, AdminAuditLogParams, PageResponse } from '../types'

export const adminAuditService = {
  list: (params: AdminAuditLogParams = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 20) })
    if (params.action) query.set('action', params.action)
    if (params.targetType) query.set('targetType', params.targetType)
    if (params.actorId) query.set('actorId', String(params.actorId))
    if (params.from) query.set('from', params.from)
    if (params.to) query.set('to', params.to)
    return api<PageResponse<AdminAuditLog>>(`/admin/audit-logs?${query.toString()}`)
  },
}

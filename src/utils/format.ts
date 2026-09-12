export const formatDate = (value?: string | null) => value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '—'
export const formatNumber = (value: number) => new Intl.NumberFormat('vi-VN').format(value)

import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, RefreshCw, ServerCog } from 'lucide-react'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import ScrollArea from '../components/common/ScrollArea'
import { HEALTH_LABEL, QUEUE_LABEL, formatWait } from '../components/system/systemLabels'
import { adminDashboardService } from '../services/adminDashboardService'
import type { AdminSystemHealth } from '../types'
import { formatNumber } from '../utils/format'

const clock = (iso: string) => new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(iso))

export default function SystemHealthPage() {
  const [data, setData] = useState<AdminSystemHealth | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const latestLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++latestLoad.current
    setLoading(true)
    setError('')
    try {
      const result = await adminDashboardService.systemHealth()
      if (loadId === latestLoad.current) setData(result)
    } catch (err) {
      if (loadId === latestLoad.current) setError(err instanceof Error ? err.message : 'Không tải được tình trạng hệ thống.')
    } finally {
      if (loadId === latestLoad.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    return () => { latestLoad.current += 1 }
  }, [load])

  const push = data?.push

  return (
    <div className="ov-page">
      <section className="sm-card sh-head">
        <div>
          <h2><ServerCog size={18} /> Tình trạng hệ thống</h2>
          <p className="cm-muted">
            {data
              ? <>Cập nhật lúc {clock(data.generatedAt)} · việc chờ hoặc chạy quá {data.stuckMinutes} phút được tính là bị kẹt</>
              : 'Theo dõi các việc chạy nền: sinh lộ trình, gửi thông báo, chấm luyện nói, xóa tài khoản…'}
          </p>
        </div>
        <div className="sh-head-actions">
          {data && <span className={`sh-status sh-status--${data.status.toLowerCase()}`}>{HEALTH_LABEL[data.status]}</span>}
          <Button variant="outline" icon={<RefreshCw size={15} className={loading ? 'cm-spin' : ''} />} disabled={loading} onClick={() => void load()}>
            Làm mới
          </Button>
        </div>
      </section>

      {error && <p className="ps-error" role="alert">{error}</p>}
      {!data && !error && <p className="cm-muted">Đang kiểm tra hệ thống…</p>}

      {data && push && (
        <>
          <div className="ov-kpis">
            <KpiCard label="Gửi push thành công" value={push.successRate === null ? '—' : `${push.successRate}%`}
              sub={`${formatNumber(push.sent)}/${formatNumber(push.deliveries - push.pending)} lượt gửi trong ${push.windowDays} ngày`}
              icon={<BellRing size={18} />} tone={push.successRate !== null && push.successRate < 90 ? 'rose' : 'emerald'}
              progress={push.successRate ?? undefined} />
            <KpiCard label="Push lỗi" value={formatNumber(push.failed)} sub="Không gửi được, không phải do thiết bị gỡ app" icon={<BellRing size={18} />} tone="rose" />
            <KpiCard label="Thiết bị không còn nhận" value={formatNumber(push.invalidTokens)} sub="Gỡ app hoặc token hết hạn" icon={<BellRing size={18} />} tone="amber" />
            <KpiCard label="Push đang chờ" value={formatNumber(push.pending)} sub="Chưa đến lượt gửi" icon={<BellRing size={18} />} tone="blue" />
          </div>

          <section className="sm-card">
            <ScrollArea direction="horizontal" className="sm-table-wrap">
              <table className="sm-table sh-table">
                <thead>
                  <tr>
                    <th>Hàng đợi</th>
                    <th>Đang chờ</th>
                    <th>Đang chạy</th>
                    <th title="Đã lỗi hẳn, cần người xử lý">Lỗi tồn đọng</th>
                    <th>Bị kẹt</th>
                    <th>Chờ lâu nhất</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {data.queues.map(row => (
                    <tr key={row.queue}>
                      <td>
                        <strong>{QUEUE_LABEL[row.queue].label}</strong>
                        <small className="sh-hint">{QUEUE_LABEL[row.queue].hint}</small>
                      </td>
                      <td>{formatNumber(row.waiting)}</td>
                      <td>{formatNumber(row.running)}</td>
                      <td className={row.failed > 0 ? 'sh-warn' : ''}>{formatNumber(row.failed)}</td>
                      <td className={row.stuck > 0 ? 'sh-bad' : ''}>{formatNumber(row.stuck)}</td>
                      <td>{formatWait(row.oldestWaitingMinutes)}</td>
                      <td><span className={`sh-status sh-status--${row.status.toLowerCase()}`}>{HEALTH_LABEL[row.status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          </section>
        </>
      )}
    </div>
  )
}

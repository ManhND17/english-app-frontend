import { useEffect, useState } from 'react'
import EmptyIllustration from '../components/common/EmptyIllustration'
import ScrollArea from '../components/common/ScrollArea'
import ContentSourceList from '../components/content/ContentSourceList'
import { frameworkLevels } from '../components/content/GrammarReferenceSummary'
import { contentSourceService } from '../services/contentSourceService'
import { skillExerciseService } from '../services/skillExerciseService'
import { toast } from '../lib/toast'
import type { GrammarPoint } from '../skillExerciseTypes'
import type { ContentSource } from '../types'

const CONTENT_ORIGINS: { content: string; origin: string }[] = [
  { content: 'Từ vựng', origin: 'Ghi nguồn theo từng trường (CEFR-J, Wiktionary, ipa-dict, Azure TTS…); phần AI đề xuất được gắn cờ và phải qua duyệt.' },
  { content: 'Chủ điểm ngữ pháp', origin: 'Cấp độ đối chiếu với CEFR-J Grammar Profile, kèm cấp độ Core Inventory và English Grammar Profile; phần tóm tắt do đội ngũ biên soạn.' },
  { content: 'Bài luyện kỹ năng', origin: 'Đội ngũ ứng dụng biên soạn (bài tạo tay) hoặc AI hỗ trợ soạn rồi được duyệt (bài sinh bằng AI); audio bài nghe tạo bằng Azure TTS.' },
  { content: 'Câu hỏi kiểm tra xếp lớp', origin: 'Đội ngũ ứng dụng biên soạn và gắn cấp độ CEFR; audio câu hỏi nghe tạo bằng Azure TTS.' },
  { content: 'Kịch bản luyện nói', origin: 'Đội ngũ ứng dụng biên soạn; kịch bản riêng của học viên không thuộc học liệu chung.' },
]

export default function ContentSourcesPage() {
  const [sources, setSources] = useState<ContentSource[]>([])
  const [grammarPoints, setGrammarPoints] = useState<GrammarPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.allSettled([contentSourceService.list(), skillExerciseService.grammarPoints()]).then(([sourceResult, grammarResult]) => {
      if (!active) return
      setSources(sourceResult.status === 'fulfilled' ? sourceResult.value : [])
      setGrammarPoints(grammarResult.status === 'fulfilled' ? grammarResult.value : [])
      const failure = [sourceResult, grammarResult].find(result => result.status === 'rejected')
      if (failure?.status === 'rejected') {
        toast.error(failure.reason instanceof Error ? failure.reason.message : 'Không tải được thông tin nguồn học liệu.')
      }
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  return (
    <div className="sm-page">
      <section className="sm-card cs-section" aria-labelledby="cs-origins-title">
        <h2 id="cs-origins-title" className="cs-title">Nguồn gốc học liệu</h2>
        <p className="cs-muted">
          Khung tham chiếu chỉ dùng để đối chiếu cấp độ CEFR; nội dung bài học không sao chép từ các khung này.
        </p>
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table cs-origin-table">
            <thead>
              <tr><th>Học liệu</th><th>Nguồn</th></tr>
            </thead>
            <tbody>
              {CONTENT_ORIGINS.map(row => (
                <tr key={row.content}><td><strong>{row.content}</strong></td><td>{row.origin}</td></tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      </section>

      <section className="sm-card cs-section" aria-labelledby="cs-grammar-title">
        <h3 id="cs-grammar-title" className="cs-title">Cấp độ chủ điểm ngữ pháp theo khung tham chiếu</h3>
        <p className="cs-muted">
          Cấp độ lấy nguyên văn từ CEFR-J Grammar Profile (ver. 20180315); bộ dữ liệu này ghi kèm cấp độ của British Council – EAQUALS
          Core Inventory và English Grammar Profile cho từng mục.
        </p>
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table cs-grammar-table">
            <thead>
              <tr>
                <th>Chủ điểm</th>
                <th>Cấp độ trong app</th>
                <th>CEFR-J</th>
                <th>Core Inventory</th>
                <th>EGP</th>
                <th>Mục đối chiếu</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="cs-muted">Đang tải…</td></tr>
              ) : grammarPoints.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><EmptyIllustration />
                  <strong>Chưa có chủ điểm ngữ pháp</strong>
                  <span>Danh mục chủ điểm được nạp cùng migration của hệ thống; tải lại trang nếu vừa gặp lỗi mạng.</span>
                </div></td></tr>
              ) : grammarPoints.map(point => {
                const items = point.reference?.items ?? []
                return (
                  <tr key={point.id}>
                    <td>
                      <strong>{point.nameVi}</strong>
                      <div className="cs-sub">{point.nameEn}</div>
                    </td>
                    <td><span className="se-cefr">{point.cefrLevel}</span></td>
                    <td>{frameworkLevels(items, 'cefrj')}</td>
                    <td>{frameworkLevels(items, 'coreInventory')}</td>
                    <td>{frameworkLevels(items, 'egp')}</td>
                    <td>
                      {items.length > 0 ? (
                        <ul className="cs-item-list">
                          {items.map(item => (
                            <li key={item.id} title={item.sentenceType ? `${item.item} (${item.sentenceType})` : item.item}>
                              <code>{item.code}</code>
                            </li>
                          ))}
                        </ul>
                      ) : !point.reference ? (
                        <span className="cs-muted">Chủ điểm của khóa học</span>
                      ) : null}
                      {point.reference?.note && <div className="cs-sub">{point.reference.note}</div>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
      </section>

      <section className="sm-card cs-section" aria-labelledby="cs-sources-title">
        <h3 id="cs-sources-title" className="cs-title">Nguồn dữ liệu & giấy phép</h3>
        {loading ? <p className="cs-muted">Đang tải…</p> : <ContentSourceList sources={sources} />}
      </section>
    </div>
  )
}

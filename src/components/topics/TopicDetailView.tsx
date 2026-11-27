import { FormEvent, useRef } from 'react'
import { ArrowLeft, BookOpen, Check, Hash, Image as ImageIcon, Info, RefreshCw, Upload } from 'lucide-react'
import KpiCard from '../common/KpiCard'
import Button from '../common/Button'
import TopicVocabularyList from './TopicVocabularyList'
import type { Topic, TopicPayload } from '../../types'
import { optimizedImageUrl } from '../../utils/image'
import ContentScopeField from '../common/ContentScopeField'

export interface TopicDetailViewProps {
  topic: Topic | null
  form: TopicPayload
  errors: Partial<Record<'nameEn' | 'nameVi', string>>
  saving: boolean
  uploading: boolean
  canManage: boolean
  onBack: () => void
  onChange: (form: TopicPayload) => void
  onUpload: (file: File) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export default function TopicDetailView({
  topic,
  form,
  errors,
  saving,
  uploading,
  canManage,
  onBack,
  onChange,
  onUpload,
  onSubmit,
}: TopicDetailViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const update = (field: keyof TopicPayload, value: string | boolean) => {
    onChange({ ...form, [field]: value })
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onUpload(file)
    }
    e.target.value = ''
  }


  const hasIcon = Boolean(form.iconUrl?.trim())

  return (
    <div className="tm-detail-page">
      {/* ── Top Header Navigation ─────────────────────────────── */}
      <div className="tm-detail-header">
        <div className="tm-detail-nav">
          <button className="tm-back-button" type="button" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>Danh sách chủ đề</span>
          </button>
          <div className="tm-breadcrumb-divider">/</div>
          <span className="tm-breadcrumb-current">
            {topic ? topic.nameEn : 'Thêm chủ đề mới'}
          </span>
        </div>

        <div className="tm-header-actions">
          {/* Nút Hủy: chỉ hiển thị khi xem/sửa chủ đề cũ, xóa ở trang thêm mới */}
          {topic && (
            <Button
              variant="secondary"
              onClick={onBack}
              disabled={saving || uploading}
            >
              Hủy
            </Button>
          )}
          {canManage && (
            <Button
              variant="primary"
              onClick={() => {
                const formEl = document.getElementById('tm-detail-form') as HTMLFormElement | null
                if (formEl) formEl.requestSubmit()
              }}
              disabled={uploading}
              loading={saving}
              loadingText="Đang lưu..."
              icon={<Check size={16} />}
            >
              Lưu
            </Button>
          )}
        </div>
      </div>

      {/* ── KPI Row nếu là topic đã tồn tại (đã bỏ thẻ Từ đã thành thạo) ─ */}
      {topic && (
        <div className="tm-kpi-grid">
          <KpiCard
            icon={<Hash size={18} />}
            label="Mã chủ đề"
            value={`#${topic.id}`}
            sub="Mã định danh hệ thống"
          />
          <KpiCard
            icon={<BookOpen size={18} />}
            label="Tổng số từ vựng"
            value={topic.vocabularyCount}
            sub="Từ vựng sẵn sàng học"
          />
        </div>
      )}

      {/* ── Form thông tin chi tiết (2 cột) ───────────────────── */}
      <form id="tm-detail-form" className="tm-form" onSubmit={onSubmit} noValidate>
        <div className="tm-form-grid">
          {/* Cột trái: Thông tin cơ bản + Trạng thái phát hành (60%) */}
          <div className="tm-form-main">
            <div className="tm-form-card">
              <div className="tm-card-title-row">
                <h2 className="tm-card-title">Thông tin chủ đề</h2>
                <span className="tm-card-subtitle">
                  {topic ? 'Xem và chỉnh sửa thông tin song ngữ của chủ đề' : 'Nhập thông tin cho chủ đề từ vựng mới'}
                </span>
              </div>

              <div className="tm-field">
                <label className="tm-label" htmlFor="topic-name-en">
                  Tên tiếng Anh <span className="tm-required">*</span>
                </label>
                <input
                  id="topic-name-en"
                  className={`tm-input${errors.nameEn ? ' tm-input--error' : ''}`}
                  maxLength={100}
                  value={form.nameEn}
                  onChange={e => update('nameEn', e.target.value)}
                  placeholder="Ví dụ: Travel, Technology, Business..."
                  disabled={!canManage || saving}
                />
                {errors.nameEn && <small className="tm-field-error">{errors.nameEn}</small>}
              </div>

              <div className="tm-field">
                <label className="tm-label" htmlFor="topic-name-vi">
                  Tên tiếng Việt <span className="tm-required">*</span>
                </label>
                <input
                  id="topic-name-vi"
                  className={`tm-input${errors.nameVi ? ' tm-input--error' : ''}`}
                  maxLength={100}
                  value={form.nameVi}
                  onChange={e => update('nameVi', e.target.value)}
                  placeholder="Ví dụ: Du lịch, Công nghệ, Kinh doanh..."
                  disabled={!canManage || saving}
                />
                {errors.nameVi && <small className="tm-field-error">{errors.nameVi}</small>}
              </div>

              {/* ── Gộp trạng thái phát hành vào trong thẻ thông tin chủ đề ── */}
              <div className="tm-field tm-field-status-box">
                <label className="tm-label">Trạng thái phát hành</label>
                {canManage ? (
                  <div className="tm-status-toggle-container">
                    <label className="tm-toggle-wrap">
                      <input
                        className="tm-toggle-input"
                        type="checkbox"
                        checked={Boolean(form.isActive)}
                        disabled={saving}
                        onChange={e => update('isActive', e.target.checked)}
                      />
                      <span className="tm-toggle" aria-hidden="true" />
                      <span className="tm-toggle-text">
                        {form.isActive ? 'Đang hoạt động' : 'Tạm ngưng'}
                      </span>
                    </label>
                    <p className="tm-toggle-desc">
                      {form.isActive
                        ? 'Chủ đề này đang mở cho toàn bộ học viên học từ vựng.'
                        : 'Chủ đề này đang tạm ẩn với học viên nhưng vẫn lưu trữ an toàn trong hệ thống.'}
                    </p>
                  </div>
                ) : (
                  <div className="tm-status-readonly">
                    <span className={form.isActive ? 'tm-badge-active' : 'tm-badge-inactive'}>
                      {form.isActive ? 'Đang hoạt động' : 'Tạm ngưng'}
                    </span>
                  </div>
                )}
              </div>

              {canManage && (
                <ContentScopeField className="tm-field" value={form.contentScope ?? 'SYSTEM'} disabled={saving}
                  onChange={scope => update('contentScope', scope)} />
              )}

              <div className="tm-form-tip">
                <Info size={16} className="tm-tip-icon" />
                <div className="tm-tip-content">
                  <strong>Gợi ý:</strong> Tên chủ đề ngắn gọn, súc tích sẽ giúp học viên dễ dàng tra cứu và học từ vựng hiệu quả hơn.
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải: Hình ảnh chủ đề & Tải lên (40%) */}
          <div className="tm-form-side">
            <div className="tm-form-card">
              <div className="tm-card-title-row">
                <h2 className="tm-card-title">Hình ảnh chủ đề</h2>
                <span className="tm-card-subtitle">
                  Ảnh minh họa hiển thị cho học viên trên ứng dụng
                </span>
              </div>

              {/* Khung hiển thị ảnh cố định */}
              <div className="tm-large-image-viewer">
                <div className="tm-image-frame">
                  {hasIcon ? (
                    <img className="tm-large-img" src={optimizedImageUrl(form.iconUrl, 'large')} alt="Ảnh chủ đề" decoding="async" />
                  ) : form.nameEn.trim() ? (
                    <div className="tm-large-fallback">
                      <span className="tm-large-fallback-char">{form.nameEn.trim().charAt(0).toUpperCase()}</span>
                      <span className="tm-large-fallback-text">{form.nameEn.trim()}</span>
                    </div>
                  ) : (
                    <div className="tm-large-empty">
                      <ImageIcon size={36} />
                      <span>Chưa có ảnh hiển thị</span>
                    </div>
                  )}
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="tm-file-input-hidden"
                accept="image/jpeg,image/png,image/webp"
                disabled={!canManage || uploading || saving}
                onChange={handleFileChange}
              />

              {canManage && (
                <div
                  className={`tm-dropzone${uploading ? ' tm-dropzone--uploading' : ''}`}
                  onClick={() => {
                    if (!uploading && !saving) fileInputRef.current?.click()
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      if (!uploading && !saving) fileInputRef.current?.click()
                    }
                  }}
                >
                  <div className="tm-dropzone-icon-circle">
                    {uploading ? (
                      <RefreshCw size={20} className="tm-spin" />
                    ) : (
                      <Upload size={20} />
                    )}
                  </div>
                  <div className="tm-dropzone-text">
                    <strong>{uploading ? 'Đang tải ảnh lên máy chủ...' : 'Nhấp để chọn ảnh từ máy tính'}</strong>
                    <span>Hỗ trợ PNG, JPG, JPEG, WEBP, SVG (tối đa 5 MB)</span>
                  </div>
                </div>
              )}

              {/* Nhập link URL dự phòng */}
              <div className="tm-field">
                <label className="tm-label" htmlFor="topic-icon-url">
                  Hoặc dán liên kết URL ảnh <span className="tm-optional">(tuỳ chọn)</span>
                </label>
                <input
                  id="topic-icon-url"
                  className="tm-input"
                  value={form.iconUrl || ''}
                  onChange={e => update('iconUrl', e.target.value)}
                  placeholder="https://..."
                  disabled={!canManage || saving || uploading}
                />
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* ── Bảng thẻ (Card) chuyên biệt danh sách từ vựng thuộc chủ đề ── */}
      <TopicVocabularyList
        topicId={topic?.id}
        topicName={topic?.nameEn || form.nameEn}
        canManage={canManage}
      />
    </div>
  )
}

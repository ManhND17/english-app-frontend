import React, { FormEvent, useEffect, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileCheck,
  Send,
  X,
} from 'lucide-react'
import Button from '../common/Button'
import { assignmentService } from '../../services/assignmentService'
import { courseService } from '../../services/courseService'
import type { AssignmentPayload, Course, SpeakingScenario } from '../../types'

export interface AssignSpeakingScenarioModalProps {
  scenario: SpeakingScenario | null
  isOpen: boolean
  onClose: () => void
  onSuccess: (courseName: string) => void
}

export const AssignSpeakingScenarioModal: React.FC<AssignSpeakingScenarioModalProps> = ({
  scenario,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [courses, setCourses] = useState<Course[]>([])
  const [loadingCourses, setLoadingCourses] = useState(false)
  const [selectedCourseId, setSelectedCourseId] = useState<number | ''>('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadlineAt, setDeadlineAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setLoadingCourses(true)
    courseService
      .listForTeacher({ size: 100 })
      .then((res) => {
        const list = res.content || []
        setCourses(list)
        if (list.length > 0) setSelectedCourseId(list[0].id)
      })
      .catch(() => {
        courseService.listForAdmin({ size: 100 }).then((res) => {
          const list = res.content || []
          setCourses(list)
          if (list.length > 0) setSelectedCourseId(list[0].id)
        })
      })
      .finally(() => setLoadingCourses(false))
  }, [isOpen])

  useEffect(() => {
    if (scenario && isOpen) {
      setTitle(`Luyện nói: ${scenario.titleVi}`)
      setDescription(
        scenario.goalDescription
          ? `Mục tiêu đàm thoại:\n${scenario.goalDescription}`
          : ''
      )
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      setDeadlineAt(nextWeek.toISOString().slice(0, 16))
      setError('')
    }
  }, [scenario, isOpen])

  if (!isOpen || !scenario) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedCourseId) {
      setError('Vui lòng chọn khóa học để giao bài tập.')
      return
    }
    if (!title.trim()) {
      setError('Tiêu đề bài tập không được để trống.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload: AssignmentPayload = {
        title: title.trim(),
        description: description.trim() || undefined,
        moduleType: 'SPEAKING',
        refId: scenario.id,
        deadlineAt: deadlineAt ? new Date(deadlineAt).toISOString() : undefined,
      }

      await assignmentService.create(Number(selectedCourseId), payload)
      const courseName = courses.find((c) => c.id === selectedCourseId)?.name || 'khóa học'
      onSuccess(courseName)
      onClose()
    } catch (err: any) {
      setError(err?.message || 'Không thể giao bài tập cho khóa học.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
      <section
        className="cc-modal cf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sm-assign-title"
        style={{ maxWidth: '640px', width: '100%' }}
      >
        <header className="cf-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BookOpen size={18} style={{ color: 'var(--brand, #e03e00)' }} />
            <h2 id="sm-assign-title" style={{ fontSize: '17px', fontWeight: 700 }}>
              Giao kịch bản luyện nói làm bài tập
            </h2>
          </div>
          <button
            type="button"
            className="cc-modal-close"
            aria-label="Đóng"
            disabled={saving}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="cf-field cf-span-2" style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Kịch bản được giao
              </span>
              <strong style={{ fontSize: '14.5px', color: '#1e293b' }}>
                {scenario.titleVi}
              </strong>
              <span style={{ fontSize: '12.5px', color: '#64748b' }}>
                #SCN-{scenario.id} · Trình độ {scenario.cefrLevel || 'A1'} · Nhân vật: {scenario.aiRoleName}
              </span>
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sm-assign-course">
                Giao cho khóa học / Lớp học <span className="cf-required">*</span>
              </label>
              <select
                id="sm-assign-course"
                className="cf-input"
                value={selectedCourseId}
                disabled={saving || loadingCourses}
                onChange={(e) => setSelectedCourseId(Number(e.target.value))}
              >
                {courses.length === 0 ? (
                  <option value="">
                    {loadingCourses ? 'Đang tải danh sách khóa học...' : 'Chưa có khóa học nào'}
                  </option>
                ) : (
                  courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.cefrTarget ? `(${c.cefrTarget})` : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sm-assign-title-input">
                Tiêu đề bài tập <span className="cf-required">*</span>
              </label>
              <input
                id="sm-assign-title-input"
                className="cf-input"
                value={title}
                maxLength={200}
                placeholder="Ví dụ: Bài tập đàm thoại tuần 3 - Gọi đồ uống"
                disabled={saving}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sm-assign-deadline">
                Hạn nộp bài tập
              </label>
              <input
                id="sm-assign-deadline"
                type="datetime-local"
                className="cf-input"
                value={deadlineAt}
                disabled={saving}
                onChange={(e) => setDeadlineAt(e.target.value)}
              />
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sm-assign-desc">
                Hướng dẫn làm bài cho học viên
              </label>
              <textarea
                id="sm-assign-desc"
                className="cf-input cf-textarea"
                style={{ minHeight: '80px' }}
                value={description}
                maxLength={1000}
                placeholder="Nhập ghi chú hoặc yêu cầu nộp bài cho học viên..."
                disabled={saving}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {error && (
              <div className="cc-modal-error cf-span-2" role="alert">
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>
              Hủy
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={<Send size={15} />}
              loading={saving}
              loadingText="Đang giao bài..."
            >
              Giao bài tập
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}

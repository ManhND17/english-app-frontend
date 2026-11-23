import { type DragEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown, ArrowUp, BarChart3, Calendar, CalendarDays, ChevronDown, Copy, ExternalLink, GripVertical, Map as MapIcon, Pencil, Plus, Send,
  Sparkles, Trash2, Users, Video, X,
} from 'lucide-react'
import Button from '../common/Button'
import ConfirmDeleteModal from '../common/ConfirmDeleteModal'
import EmptyIllustration from '../common/EmptyIllustration'
import MessageComponent from '../MessageComponent'
import ActivityFormModal from './ActivityFormModal'
import { ApplyRecurringLiveModal } from './ApplyRecurringLiveModal'
import { CopyWeekModal } from './CopyWeekModal'
import { LiveAttendanceModal } from './LiveAttendanceModal'
import { SuggestWeekModal } from './SuggestWeekModal'
import {
  ACTIVITY_META, DAY_LABELS, dayDate, defaultWeekStart, shortDate, stripWeekPrefix, toDateInputKey, weekRangeLabel,
} from './weeklyPlanDisplay'
import { canChangeItem } from '../../lib/currentUser'
import { classroomContentService } from '../../services/classroomContentService'
import { courseWeekService } from '../../services/courseWeekService'
import { learningTargetService } from '../../services/learningTargetService'
import type {
  Course, CourseWeek, CourseWeekActivity, CourseWeekDetail, CourseWeekProgress, SpeakingScenario, TeachingMaterial,
  Topic,
} from '../../types'
import { formatDate, formatDateTime } from '../../utils/format'

export interface WeeklyPlanTabProps {
  course: Course
  role: 'ADMIN' | 'TEACHER'
}

type WeekForm = { id?: number; weekNumber: number; startDate: string; title: string; goal: string }
type Deleting = { kind: 'week'; week: CourseWeek } | { kind: 'activity'; activity: CourseWeekActivity } | null

type DragState =
  | { kind: 'week'; weekId: number }
  | { kind: 'activity'; activity: CourseWeekActivity; sourceWeekId: number }
  | null

type DropHint =
  | { kind: 'week'; targetWeekId: number; position: 'before' | 'after' }
  | { kind: 'activity'; targetWeekId: number; targetActivityId: number; position: 'before' | 'after' }
  | { kind: 'week-append'; targetWeekId: number }
  | null

const sortActivities = (activities: CourseWeekActivity[]) =>
  [...activities].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.sortOrder - b.sortOrder || a.id - b.id)

/**
 * Course roadmap accordion matching the learner detail roadmap view, with drag-and-drop reordering across weeks
 * and moving activities between weeks/days.
 */
export default function WeeklyPlanTab({ course, role }: WeeklyPlanTabProps) {
  const courseId = course.id
  const ended = course.status === 'ENDED'
  const [details, setDetails] = useState<CourseWeekDetail[]>([])
  const [openWeeks, setOpenWeeks] = useState<Record<number, boolean>>({})
  const [progressWeekIds, setProgressWeekIds] = useState<Record<number, boolean>>({})
  const [progressMap, setProgressMap] = useState<Record<number, CourseWeekProgress>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [weekForm, setWeekForm] = useState<WeekForm | null>(null)
  const [savingWeek, setSavingWeek] = useState(false)
  const [activityForm, setActivityForm] = useState<{ weekId: number; day: number; activity: CourseWeekActivity | null } | null>(null)
  const [showSuggestModal, setShowSuggestModal] = useState(false)
  const [copyingWeek, setCopyingWeek] = useState<CourseWeek | null>(null)
  const [showRecurringModal, setShowRecurringModal] = useState(false)
  const [attendanceModal, setAttendanceModal] = useState<{ activityId: number; title: string } | null>(null)
  const [deleting, setDeleting] = useState<Deleting>(null)
  const [busyWeekId, setBusyWeekId] = useState<number | null>(null)
  const [reordering, setReordering] = useState(false)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [drag, setDrag] = useState<DragState>(null)
  const [dropHint, setDropHint] = useState<DropHint>(null)
  const [topics, setTopics] = useState<Topic[]>([])
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([])
  const [materials, setMaterials] = useState<TeachingMaterial[]>([])

  const loadRoadmap = useCallback(async (ensureOpenWeekId?: number) => {
    setLoading(true)
    try {
      const list = (await courseWeekService.details(courseId))
        .map(item => ({ week: item.week, activities: sortActivities(item.activities) }))
        .sort((a, b) => a.week.weekNumber - b.week.weekNumber)
      setDetails(list)
      setOpenWeeks(current => {
        const next: Record<number, boolean> = {}
        const hasAnyOpen = list.some(item => current[item.week.id])
        list.forEach((item, index) => {
          const id = item.week.id
          if (ensureOpenWeekId !== undefined && id === ensureOpenWeekId) next[id] = true
          else if (id in current) next[id] = current[id]
          else next[id] = !hasAnyOpen && index === 0
        })
        return next
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải lộ trình.')
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => { void loadRoadmap() }, [loadRoadmap])

  useEffect(() => {
    void Promise.allSettled([
      learningTargetService.listTopics(),
      learningTargetService.listScenarios(),
      classroomContentService.listMaterials(courseId),
    ]).then(([t, s, m]) => {
      if (t.status === 'fulfilled') setTopics(t.value)
      if (s.status === 'fulfilled') setScenarios(s.value)
      if (m.status === 'fulfilled') setMaterials(m.value)
    })
  }, [courseId])

  const weeks = useMemo(() => details.map(item => item.week), [details])
  const busy = reordering || deletingBusy || busyWeekId !== null

  const summary = useMemo(() => {
    const totalWeeks = details.length
    const publishedWeeks = details.filter(item => item.week.status === 'PUBLISHED').length
    const allActivities = details.flatMap(item => item.activities)
    const totalActivities = allActivities.length
    const assignmentCount = allActivities.filter(item => item.assignmentId != null).length
    const liveCount = allActivities.filter(item => item.activityType === 'LIVE_SESSION').length
    const firstWeekStart = details[0]?.week.startDate ?? null
    const lastWeekStart = details[details.length - 1]?.week.startDate
    const lastWeekEnd = lastWeekStart ? toDateInputKey(dayDate(lastWeekStart, 7)) : null
    const publishPercent = totalWeeks > 0 ? Math.round((publishedWeeks / totalWeeks) * 100) : 0
    return {
      totalWeeks, publishedWeeks, totalActivities, assignmentCount, liveCount,
      firstWeekStart, lastWeekEnd, publishPercent,
    }
  }, [details])

  const allExpanded = details.length > 0 && details.every(item => openWeeks[item.week.id])
  const toggleWeek = (weekId: number) =>
    setOpenWeeks(current => ({ ...current, [weekId]: !current[weekId] }))
  const toggleAllWeeks = () => {
    const nextState = !allExpanded
    const updated: Record<number, boolean> = {}
    details.forEach(item => { updated[item.week.id] = nextState })
    setOpenWeeks(updated)
  }

  const openNewWeek = () => {
    const next = (weeks[weeks.length - 1]?.weekNumber ?? 0) + 1
    setWeekForm({ weekNumber: next, startDate: defaultWeekStart(course, next), title: `Tuần ${next}`, goal: '' })
  }

  const saveWeek = async (event: FormEvent) => {
    event.preventDefault()
    if (!weekForm) return
    setSavingWeek(true)
    setError('')
    try {
      const payload = {
        weekNumber: weekForm.weekNumber,
        startDate: weekForm.startDate,
        title: weekForm.title.trim(),
        goal: weekForm.goal.trim() || undefined,
      }
      const saved = weekForm.id
        ? await courseWeekService.update(courseId, weekForm.id, payload)
        : await courseWeekService.create(courseId, payload)
      setWeekForm(null)
      setNotice(weekForm.id ? 'Đã cập nhật tuần học.' : `Đã tạo ${saved.title}.`)
      await loadRoadmap(saved.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu tuần học.')
    } finally {
      setSavingWeek(false)
    }
  }

  const publishWeek = async (week: CourseWeek) => {
    setBusyWeekId(week.id)
    setError('')
    try {
      await courseWeekService.publish(courseId, week.id)
      setNotice(week.status === 'PUBLISHED'
        ? 'Đã xuất bản lại: bài tập đã cập nhật theo kế hoạch.'
        : 'Đã xuất bản: hệ thống đã tạo bài tập cho từng ngày và báo cho học viên.')
      setProgressMap(current => {
        const next = { ...current }
        delete next[week.id]
        return next
      })
      await loadRoadmap(week.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xuất bản tuần học.')
    } finally {
      setBusyWeekId(null)
    }
  }

  const toggleProgress = async (weekId: number) => {
    const currentlyOpen = Boolean(progressWeekIds[weekId])
    if (currentlyOpen) {
      setProgressWeekIds(current => ({ ...current, [weekId]: false }))
      return
    }
    setOpenWeeks(current => ({ ...current, [weekId]: true }))
    setProgressWeekIds(current => ({ ...current, [weekId]: true }))
    try {
      const data = await courseWeekService.progress(courseId, weekId)
      setProgressMap(current => ({ ...current, [weekId]: data }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải tiến độ.')
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeletingBusy(true)
    setError('')
    try {
      if (deleting.kind === 'week') {
        await courseWeekService.remove(courseId, deleting.week.id)
        setNotice(`Đã xóa ${deleting.week.title}.`)
        await loadRoadmap()
      } else {
        await courseWeekService.removeActivity(courseId, deleting.activity.weekId, deleting.activity.id)
        setNotice('Đã xóa hoạt động.')
        await loadRoadmap(deleting.activity.weekId)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa.')
    } finally {
      setDeletingBusy(false)
      setDeleting(null)
    }
  }

  const applyWeekOrder = async (nextWeekIds: number[]) => {
    const currentOrder = details.map(item => item.week.id)
    if (nextWeekIds.length !== currentOrder.length || nextWeekIds.every((id, idx) => id === currentOrder[idx])) {
      return
    }
    setReordering(true)
    setError('')
    try {
      await courseWeekService.reorder(courseId, { weekIds: nextWeekIds })
      setProgressMap({})
      setNotice('Đã cập nhật thứ tự tuần học và đồng bộ lịch bài tập.')
      await loadRoadmap()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể sắp xếp lại tuần học.')
      await loadRoadmap()
    } finally {
      setReordering(false)
    }
  }

  const moveWeekByOffset = async (weekId: number, delta: -1 | 1) => {
    if (ended || busy) return
    const index = details.findIndex(item => item.week.id === weekId)
    const target = index + delta
    if (index < 0 || target < 0 || target >= details.length) return
    const nextIds = details.map(item => item.week.id)
    const [moved] = nextIds.splice(index, 1)
    nextIds.splice(target, 0, moved)
    await applyWeekOrder(nextIds)
  }

  const executeActivityMove = async (
    sourceWeekId: number,
    activity: CourseWeekActivity,
    targetWeekId: number,
    dayOfWeek: number,
    sortOrder?: number,
  ) => {
    setReordering(true)
    setError('')
    try {
      const targetDetail = details.find(item => item.week.id === targetWeekId)
      const sourceDetail = details.find(item => item.week.id === sourceWeekId)
      const previousAssignmentId = activity.assignmentId
      const saved = await courseWeekService.moveActivity(courseId, sourceWeekId, activity.id, {
        targetWeekId,
        dayOfWeek,
        sortOrder,
      })
      setProgressMap(current => {
        const next = { ...current }
        delete next[sourceWeekId]
        delete next[targetWeekId]
        return next
      })
      if (targetWeekId !== sourceWeekId && targetDetail?.week.status === 'PUBLISHED'
        && saved.assignmentId == null
        && saved.activityType !== 'MATERIAL'
        && saved.activityType !== 'LIVE_SESSION') {
        setNotice(`Đã chuyển "${saved.title}" sang Tuần ${targetDetail.week.weekNumber}. Bấm "Xuất bản lại" ở tuần đích để tạo bài tập cho học viên.`)
      } else if (targetWeekId !== sourceWeekId && sourceDetail?.week.status === 'PUBLISHED'
        && targetDetail?.week.status === 'DRAFT' && previousAssignmentId != null) {
        setNotice(`Đã chuyển "${saved.title}" sang Tuần ${targetDetail.week.weekNumber} (Nháp) và thu hồi bài tập chưa nộp.`)
      } else if (targetWeekId !== sourceWeekId || saved.dayOfWeek !== activity.dayOfWeek) {
        setNotice(`Đã chuyển "${saved.title}" sang Tuần ${targetDetail?.week.weekNumber ?? ''} (${DAY_LABELS[saved.dayOfWeek - 1]}).`)
      } else {
        setNotice('Đã cập nhật thứ tự hoạt động.')
      }
      await loadRoadmap(targetWeekId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể di chuyển hoạt động.')
    } finally {
      setReordering(false)
    }
  }

  const handleWeekDragStart = (event: DragEvent<HTMLElement>, weekId: number) => {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', `week:${weekId}`)
    setDrag({ kind: 'week', weekId })
  }

  const handleActivityDragStart = (event: DragEvent<HTMLLIElement>, activity: CourseWeekActivity, weekId: number) => {
    event.stopPropagation()
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', `activity:${activity.id}`)
    setDrag({ kind: 'activity', activity, sourceWeekId: weekId })
  }

  const clearDragState = () => {
    setDrag(null)
    setDropHint(null)
  }

  const handleWeekCardDragOver = (event: DragEvent<HTMLLIElement>, targetWeekId: number) => {
    if (!drag || ended || busy) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (drag.kind === 'week') {
      if (drag.weekId === targetWeekId) {
        setDropHint(null)
        return
      }
      const rect = event.currentTarget.getBoundingClientRect()
      const position: 'before' | 'after' = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
      setDropHint(current =>
        current?.kind === 'week' && current.targetWeekId === targetWeekId && current.position === position
          ? current
          : { kind: 'week', targetWeekId, position })
      return
    }
    if (drag.sourceWeekId !== targetWeekId) {
      setDropHint(current =>
        current?.kind === 'week-append' && current.targetWeekId === targetWeekId
          ? current
          : { kind: 'week-append', targetWeekId })
    } else {
      setDropHint(null)
    }
  }

  const handleWeekCardDrop = (event: DragEvent<HTMLLIElement>, targetWeekId: number) => {
    if (!drag || ended || busy) return
    event.preventDefault()
    event.stopPropagation()
    const currentDrag = drag
    const currentHint = dropHint
    clearDragState()

    if (currentDrag.kind === 'week') {
      if (currentDrag.weekId === targetWeekId) return
      const rect = event.currentTarget.getBoundingClientRect()
      const position: 'before' | 'after' = currentHint?.kind === 'week' && currentHint.targetWeekId === targetWeekId
        ? currentHint.position
        : (event.clientY < rect.top + rect.height / 2 ? 'before' : 'after')
      const ids = details.map(item => item.week.id).filter(id => id !== currentDrag.weekId)
      const targetIndex = ids.indexOf(targetWeekId)
      if (targetIndex < 0) return
      ids.splice(position === 'before' ? targetIndex : targetIndex + 1, 0, currentDrag.weekId)
      void applyWeekOrder(ids)
      return
    }

    if (currentDrag.sourceWeekId !== targetWeekId) {
      void executeActivityMove(
        currentDrag.sourceWeekId,
        currentDrag.activity,
        targetWeekId,
        currentDrag.activity.dayOfWeek,
      )
    }
  }

  const handleActivityDragOver = (
    event: DragEvent<HTMLLIElement>,
    targetWeekId: number,
    targetActivity: CourseWeekActivity,
  ) => {
    if (!drag || drag.kind !== 'activity' || ended || busy) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'move'
    if (drag.activity.id === targetActivity.id) {
      setDropHint(null)
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const position: 'before' | 'after' = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
    setDropHint(current =>
      current?.kind === 'activity'
      && current.targetActivityId === targetActivity.id
      && current.position === position
        ? current
        : { kind: 'activity', targetWeekId, targetActivityId: targetActivity.id, position })
  }

  const handleActivityDrop = (
    event: DragEvent<HTMLLIElement>,
    targetWeekId: number,
    targetActivity: CourseWeekActivity,
    targetWeekActivities: CourseWeekActivity[],
  ) => {
    if (!drag || drag.kind !== 'activity' || ended || busy) return
    event.preventDefault()
    event.stopPropagation()
    const currentDrag = drag
    const currentHint = dropHint
    clearDragState()
    if (currentDrag.activity.id === targetActivity.id) return

    const rect = event.currentTarget.getBoundingClientRect()
    const position: 'before' | 'after' = currentHint?.kind === 'activity' && currentHint.targetActivityId === targetActivity.id
      ? currentHint.position
      : (event.clientY < rect.top + rect.height / 2 ? 'before' : 'after')

    const targetDay = targetActivity.dayOfWeek
    const targetDayItems = targetWeekActivities.filter(item => item.dayOfWeek === targetDay && item.id !== currentDrag.activity.id)
    const targetIdx = targetDayItems.findIndex(item => item.id === targetActivity.id)
    if (targetIdx < 0) return
    const insertIndex = position === 'before' ? targetIdx : targetIdx + 1

    if (currentDrag.sourceWeekId === targetWeekId && currentDrag.activity.dayOfWeek === targetDay) {
      const sameDayAll = targetWeekActivities.filter(item => item.dayOfWeek === targetDay)
      const oldIdx = sameDayAll.findIndex(item => item.id === currentDrag.activity.id)
      if (oldIdx === insertIndex) return
    }

    void executeActivityMove(
      currentDrag.sourceWeekId,
      currentDrag.activity,
      targetWeekId,
      targetDay,
      insertIndex,
    )
  }

  return (
    <section className="cc-form-card cm-section cw-plan">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sd-card-head">
        <h2 className="cm-section-title">
          <MapIcon size={17} /> Lộ trình khóa học
          <span className="sd-count">{summary.publishedWeeks}/{summary.totalWeeks} tuần đã xuất bản</span>
        </h2>
        <div className="cw-plan-head-actions">
          {details.length > 0 && (
            <Button variant="ghost" size="sm" onClick={toggleAllWeeks}>
              {allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}
            </Button>
          )}
          {!ended && (
            <Button
              variant="outline"
              size="sm"
              icon={<Sparkles size={14} />}
              disabled={busy}
              onClick={() => setShowSuggestModal(true)}
            >
              Gợi ý tuần học
            </Button>
          )}
          {!ended && course.requiredPlan === 'PRO_MAX' && (
            <Button
              variant="outline"
              size="sm"
              icon={<Calendar size={14} />}
              disabled={busy || details.length === 0}
              onClick={() => setShowRecurringModal(true)}
            >
              Lịch trực tuyến định kỳ
            </Button>
          )}
          {!ended && (
            <Button variant="primary" size="sm" icon={<Plus size={15} />} disabled={busy} onClick={openNewWeek}>
              Thêm tuần
            </Button>
          )}
        </div>
      </div>

      <div className="sm-progress sm-progress--lg" aria-label="Tỉ lệ tuần đã xuất bản">
        <div className="sm-progress-track"><i style={{ width: `${summary.publishPercent}%` }} /></div>
        <span>{summary.publishPercent}%</span>
      </div>

      <dl className="sd-rm-summary">
        <div>
          <dt><CalendarDays size={13} /> Tuần đầu tiên</dt>
          <dd>{summary.firstWeekStart ? formatDate(summary.firstWeekStart) : '—'}</dd>
        </div>
        <div>
          <dt><CalendarDays size={13} /> Tuần kết thúc</dt>
          <dd>{summary.lastWeekEnd ? formatDate(summary.lastWeekEnd) : '—'}</dd>
        </div>
        <div>
          <dt>Tổng tuần</dt>
          <dd className={summary.totalWeeks > 0 && summary.publishedWeeks === summary.totalWeeks ? 'sd-rm-pace--ok' : undefined}>
            {summary.totalWeeks} tuần · {summary.publishedWeeks} đã xuất bản
          </dd>
        </div>
        <div>
          <dt>Hoạt động</dt>
          <dd>{summary.totalActivities} hoạt động</dd>
        </div>
        <div>
          <dt>Bài tập & trực tuyến</dt>
          <dd>
            {summary.assignmentCount} bài tập
            {summary.liveCount > 0 ? ` · ${summary.liveCount} buổi live` : ''}
          </dd>
        </div>
      </dl>

      {loading && details.length === 0 ? (
        <p className="cm-muted">Đang tải lộ trình…</p>
      ) : details.length === 0 ? (
        <div className="sm-empty">
          <EmptyIllustration />
          <strong>Chưa có tuần học nào</strong>
          <span>{ended ? 'Khóa học đã kết thúc.' : 'Bấm "Thêm tuần" để lập kế hoạch lộ trình theo từng tuần.'}</span>
        </div>
      ) : (
        <ol
          className="sd-rm-weeks"
          onDragLeave={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setDropHint(null)
            }
          }}
        >
          {details.map((item, weekIndex) => {
            const { week, activities } = item
            const open = Boolean(openWeeks[week.id])
            const showingProgress = Boolean(progressWeekIds[week.id])
            const canEditWeek = !ended && canChangeItem(role, week.createdBy)
            const canDragWeek = canEditWeek && !busy && details.length > 1
            const titleSuffix = stripWeekPrefix(week.title)
            const collapseId = `cw-rm-week-${week.id}`
            const isDraggingWeek = drag?.kind === 'week' && drag.weekId === week.id
            const weekDropBefore = dropHint?.kind === 'week' && dropHint.targetWeekId === week.id && dropHint.position === 'before'
            const weekDropAfter = dropHint?.kind === 'week' && dropHint.targetWeekId === week.id && dropHint.position === 'after'
            const weekAppendHint = dropHint?.kind === 'week-append' && dropHint.targetWeekId === week.id

            return (
              <li
                key={week.id}
                className={[
                  'sd-rm-week',
                  'cw-rm-week',
                  week.status === 'PUBLISHED' ? 'sd-rm--completed' : 'sd-rm--available',
                  open ? 'sd-rm-week--open' : '',
                  isDraggingWeek ? 'cw-rm-dragging' : '',
                  weekDropBefore ? 'cw-drop--before' : '',
                  weekDropAfter ? 'cw-drop--after' : '',
                  weekAppendHint ? 'cw-drop--append' : '',
                ].filter(Boolean).join(' ')}
                onDragOver={event => handleWeekCardDragOver(event, week.id)}
                onDrop={event => handleWeekCardDrop(event, week.id)}
              >
                <div
                  className={`sd-rm-week-head cw-rm-week-head${canDragWeek ? ' cw-rm-week-head--draggable' : ''}`}
                  draggable={canDragWeek}
                  onDragStart={event => handleWeekDragStart(event, week.id)}
                  onDragEnd={clearDragState}
                  onClick={() => toggleWeek(week.id)}
                >
                  {canDragWeek ? (
                    <span className="cw-rm-drag-handle" title="Kéo để đổi thứ tự tuần" aria-hidden="true">
                      <GripVertical size={15} />
                    </span>
                  ) : (
                    <span className="cw-rm-drag-spacer" aria-hidden="true" />
                  )}

                  <span className="sd-week-dot" aria-hidden="true">{week.weekNumber}</span>

                  <div className="sd-rm-week-title cw-rm-week-title">
                    <div className="sd-rm-week-line cw-rm-week-line">
                      <strong title={week.title}>
                        Tuần {week.weekNumber}{titleSuffix ? `: ${titleSuffix}` : ''}
                      </strong>
                      <span className="sd-rm-week-dates">
                        <CalendarDays size={12} /> {weekRangeLabel(week.startDate)}
                      </span>
                      <span className="sd-rm-week-count">{activities.length} hoạt động</span>
                      <span className={`sd-rm-status ${week.status === 'PUBLISHED' ? 'sd-rm-status--completed' : 'sd-rm-status--locked'}`}>
                        {week.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Nháp'}
                      </span>
                    </div>
                    {week.goal && <span className="cw-rm-week-goal">{week.goal}</span>}
                  </div>

                  <div className="cw-rm-week-tail" onClick={event => event.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<BarChart3 size={14} />}
                      draggable={false}
                      onDragStart={event => event.preventDefault()}
                      onClick={event => {
                        event.stopPropagation()
                        if (!open) toggleWeek(week.id)
                        void toggleProgress(week.id)
                      }}
                    >
                      {showingProgress ? 'Hoạt động' : 'Tiến độ'}
                    </Button>
                    {!ended && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<Plus size={14} />}
                        disabled={busy}
                        draggable={false}
                        onDragStart={event => event.preventDefault()}
                        onClick={event => {
                          event.stopPropagation()
                          if (!open) toggleWeek(week.id)
                          setActivityForm({ weekId: week.id, day: 1, activity: null })
                        }}
                      >
                        Thêm hoạt động
                      </Button>
                    )}
                    {canEditWeek && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Copy size={14} />}
                          disabled={busy}
                          draggable={false}
                          onDragStart={event => event.preventDefault()}
                          onClick={event => {
                            event.stopPropagation()
                            setCopyingWeek(week)
                          }}
                        >
                          Sao chép
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Pencil size={14} />}
                          disabled={busy}
                          draggable={false}
                          onDragStart={event => event.preventDefault()}
                          onClick={event => {
                            event.stopPropagation()
                            setWeekForm({
                              id: week.id,
                              weekNumber: week.weekNumber,
                              startDate: week.startDate,
                              title: week.title,
                              goal: week.goal ?? '',
                            })
                          }}
                        >
                          Sửa tuần
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="cc-danger-button"
                          icon={<Trash2 size={14} />}
                          disabled={busy}
                          draggable={false}
                          onDragStart={event => event.preventDefault()}
                          onClick={event => {
                            event.stopPropagation()
                            setDeleting({ kind: 'week', week })
                          }}
                        >
                          Xóa tuần
                        </Button>
                      </>
                    )}
                    {!ended && (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Send size={14} />}
                        loading={busyWeekId === week.id}
                        disabled={activities.length === 0 || (busy && busyWeekId !== week.id)}
                        draggable={false}
                        onDragStart={event => event.preventDefault()}
                        onClick={event => {
                          event.stopPropagation()
                          void publishWeek(week)
                        }}
                      >
                        {week.status === 'PUBLISHED' ? 'Xuất bản lại' : 'Xuất bản tuần'}
                      </Button>
                    )}

                    {canEditWeek && details.length > 1 && (
                      <div
                        className="cw-rm-move-btns"
                        onClick={event => event.stopPropagation()}
                        onDragStart={event => event.preventDefault()}
                      >
                        <button
                          type="button"
                          draggable={false}
                          disabled={weekIndex === 0 || busy}
                          title="Đưa lên tuần trước"
                          aria-label={`Đưa Tuần ${week.weekNumber} lên trước`}
                          onClick={event => {
                            event.stopPropagation()
                            void moveWeekByOffset(week.id, -1)
                          }}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          draggable={false}
                          disabled={weekIndex === details.length - 1 || busy}
                          title="Đưa xuống tuần sau"
                          aria-label={`Đưa Tuần ${week.weekNumber} xuống sau`}
                          onClick={event => {
                            event.stopPropagation()
                            void moveWeekByOffset(week.id, 1)
                          }}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      draggable={false}
                      className="sd-rm-chevron cw-rm-chevron-btn"
                      aria-expanded={open}
                      aria-controls={collapseId}
                      aria-label={open ? `Thu gọn Tuần ${week.weekNumber}` : `Mở rộng Tuần ${week.weekNumber}`}
                      onDragStart={event => event.preventDefault()}
                      onClick={event => {
                        event.stopPropagation()
                        toggleWeek(week.id)
                      }}
                    >
                      <ChevronDown size={18} />
                    </button>
                  </div>
                </div>

                <div id={collapseId} className="sd-rm-collapse" aria-hidden={!open}>
                  <div className="cw-rm-week-body">
                    {showingProgress ? (
                      <div className="cw-rm-progress-wrap">
                        <ProgressTable progress={progressMap[week.id] ?? null} />
                      </div>
                    ) : activities.length === 0 ? (
                      <div className="cw-rm-empty-week">
                        <EmptyIllustration />
                        <p>
                          Chưa có hoạt động nào trong tuần này.
                          {!ended ? ' Bấm "Thêm hoạt động" hoặc kéo hoạt động từ tuần khác thả vào đây.' : ''}
                        </p>
                      </div>
                    ) : (
                      <ul className="sd-rm-modules cw-rm-activities">
                        {activities.map(activity => {
                          const meta = ACTIVITY_META[activity.activityType]
                          const canEditActivity = !ended && canChangeItem(role, activity.createdBy)
                          const canDragActivity = canEditActivity && !busy
                          const dayLabel = DAY_LABELS[activity.dayOfWeek - 1] ?? `Ngày ${activity.dayOfWeek}`
                          const dateStr = shortDate(dayDate(week.startDate, activity.dayOfWeek))
                          const isDraggingActivity = drag?.kind === 'activity' && drag.activity.id === activity.id
                          const actDropBefore = dropHint?.kind === 'activity'
                            && dropHint.targetActivityId === activity.id
                            && dropHint.position === 'before'
                          const actDropAfter = dropHint?.kind === 'activity'
                            && dropHint.targetActivityId === activity.id
                            && dropHint.position === 'after'

                          const metaParts = [meta.label]
                          if (activity.activityType === 'LIVE_SESSION' && activity.liveStartsAt) {
                            metaParts.push(`${activity.liveStartsAt.slice(0, 5)} · ${activity.liveDurationMinutes ?? 60} phút`)
                          }
                          if (activity.materialIds && activity.materialIds.length > 0) {
                            metaParts.push(`${activity.materialIds.length} tài liệu đính kèm`)
                          }
                          if (activity.note) {
                            metaParts.push(activity.note)
                          }

                          return (
                            <li
                              key={activity.id}
                              draggable={canDragActivity}
                              onDragStart={event => handleActivityDragStart(event, activity, week.id)}
                              onDragEnd={clearDragState}
                              onDragOver={event => handleActivityDragOver(event, week.id, activity)}
                              onDrop={event => handleActivityDrop(event, week.id, activity, activities)}
                              className={[
                                'sd-rm-module',
                                'cw-rm-activity',
                                canDragActivity ? 'cw-rm-activity--draggable' : '',
                                isDraggingActivity ? 'cw-rm-dragging' : '',
                                actDropBefore ? 'cw-drop--before' : '',
                                actDropAfter ? 'cw-drop--after' : '',
                              ].filter(Boolean).join(' ')}
                            >
                              {canDragActivity ? (
                                <span className="cw-rm-activity-grip" title="Kéo để đổi ngày hoặc chuyển tuần" aria-hidden="true">
                                  <GripVertical size={14} />
                                </span>
                              ) : (
                                <span className="cw-rm-drag-spacer" aria-hidden="true" />
                              )}

                              <span className={`sd-rm-type cw-rm-type cw-rm-type--${activity.activityType.toLowerCase()}`} title={meta.label}>
                                {meta.icon}
                              </span>

                              <div className="sd-rm-module-main">
                                <div className="sd-rm-module-title">
                                  <span className="cw-rm-day-pill">{dayLabel} · {dateStr}</span>
                                  <strong title={activity.title}>{activity.title}</strong>
                                </div>
                                <span className="sd-rm-module-meta">{metaParts.join(' · ')}</span>
                              </div>

                              <span className="cw-rm-activity-status">
                                {activity.assignmentId ? (
                                  <span className="sd-rm-status sd-rm-status--completed">Đã tạo bài tập</span>
                                ) : activity.activityType === 'LIVE_SESSION' ? (
                                  <div className="cw-live-status-group">
                                    {activity.liveStatus === 'LIVE_NOW' ? (
                                      <span className="live-status-pill live-status-pill--now">
                                        <span className="live-pulse-dot" /> Đang diễn ra
                                      </span>
                                    ) : activity.liveStatus === 'COMPLETED' ? (
                                      <span className="live-status-pill live-status-pill--completed">
                                        Đã kết thúc
                                      </span>
                                    ) : (
                                      <span className="live-status-pill live-status-pill--scheduled">
                                        Trực tuyến · {activity.liveStartsAt ? activity.liveStartsAt.slice(0, 5) : ''}
                                      </span>
                                    )}
                                    {activity.rescheduleReason && (
                                      <span className="live-rescheduled-badge" title={`Đã dời lịch: ${activity.rescheduleReason}`}>
                                        Đã dời
                                      </span>
                                    )}
                                  </div>
                                ) : activity.activityType === 'MATERIAL' ? (
                                  <span className="sd-rm-status sd-rm-status--available">Tài liệu</span>
                                ) : week.status === 'PUBLISHED' ? (
                                  <span className="sd-rm-status cw-rm-status--pending" title='Bấm "Xuất bản lại" để tạo bài tập cho hoạt động này'>
                                    Chờ xuất bản lại
                                  </span>
                                ) : (
                                  <span className="sd-rm-status sd-rm-status--locked">Nháp</span>
                                )}
                              </span>

                              <span className="cw-rm-activity-actions" onDragStart={event => event.preventDefault()}>
                                {activity.activityType === 'LIVE_SESSION' && (
                                  <>
                                    <button
                                      type="button"
                                      draggable={false}
                                      className="cw-rm-live-btn"
                                      title="Điểm danh học viên"
                                      aria-label={`Điểm danh ${activity.title}`}
                                      disabled={busy}
                                      onClick={() => setAttendanceModal({ activityId: activity.id, title: activity.title })}
                                    >
                                      <Users size={14} /> Điểm danh
                                    </button>
                                    {activity.liveMeetingUrl && (
                                      <button
                                        type="button"
                                        draggable={false}
                                        className="cw-rm-live-btn cw-rm-live-btn--join"
                                        title="Mở link phòng học"
                                        aria-label="Vào phòng họp"
                                        disabled={busy}
                                        onClick={() => window.open(activity.liveMeetingUrl!, '_blank')}
                                      >
                                        <Video size={14} /> Vào phòng
                                      </button>
                                    )}
                                    {activity.liveRecordingUrl && (
                                      <button
                                        type="button"
                                        draggable={false}
                                        className="cw-rm-live-btn cw-rm-live-btn--rec"
                                        title="Xem lại video ghi hình"
                                        aria-label="Xem video"
                                        disabled={busy}
                                        onClick={() => window.open(activity.liveRecordingUrl!, '_blank')}
                                      >
                                        <ExternalLink size={14} /> Video
                                      </button>
                                    )}
                                  </>
                                )}
                                {canEditActivity && (
                                  <>
                                    <button
                                      type="button"
                                      draggable={false}
                                      title="Sửa hoạt động"
                                      aria-label={`Sửa ${activity.title}`}
                                      disabled={busy}
                                      onClick={() => setActivityForm({ weekId: week.id, day: activity.dayOfWeek, activity })}
                                    >
                                      <Pencil size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      draggable={false}
                                      className="cw-rm-delete-btn"
                                      title="Xóa hoạt động"
                                      aria-label={`Xóa ${activity.title}`}
                                      disabled={busy}
                                      onClick={() => setDeleting({ kind: 'activity', activity })}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </>
                                )}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {weekForm && (
        <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !savingWeek) setWeekForm(null) }}>
          <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="cw-week-title">
            <header className="cf-modal-header">
              <h2 id="cw-week-title">{weekForm.id ? 'Sửa tuần học' : 'Thêm tuần học'}</h2>
              <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={savingWeek} onClick={() => setWeekForm(null)}><X size={18} /></button>
            </header>
            <form onSubmit={saveWeek}>
              <div className="cf-modal-body cf-form">
                <div className="cf-field">
                  <label htmlFor="cw-week-number">Tuần số</label>
                  <input id="cw-week-number" type="number" min={1} className="cf-input" value={weekForm.weekNumber} disabled={savingWeek || Boolean(weekForm.id)}
                    onChange={event => setWeekForm(form => form && ({ ...form, weekNumber: Number(event.target.value), startDate: defaultWeekStart(course, Number(event.target.value) || 1) }))} />
                </div>
                <div className="cf-field">
                  <label htmlFor="cw-week-start">Thứ Hai của tuần</label>
                  <input id="cw-week-start" type="date" className="cf-input" value={weekForm.startDate} disabled={savingWeek}
                    onChange={event => setWeekForm(form => form && ({ ...form, startDate: event.target.value }))} />
                </div>
                <div className="cf-field cf-span-2">
                  <label htmlFor="cw-week-name">Tên tuần</label>
                  <input id="cw-week-name" className="cf-input" value={weekForm.title} maxLength={200} required disabled={savingWeek}
                    onChange={event => setWeekForm(form => form && ({ ...form, title: event.target.value }))} />
                </div>
                <div className="cf-field cf-span-2">
                  <label htmlFor="cw-week-goal">Mục tiêu tuần</label>
                  <textarea id="cw-week-goal" className="cf-input cf-textarea" value={weekForm.goal} disabled={savingWeek}
                    onChange={event => setWeekForm(form => form && ({ ...form, goal: event.target.value }))} />
                </div>
              </div>
              <footer className="cc-modal-footer">
                <Button variant="secondary" disabled={savingWeek} onClick={() => setWeekForm(null)}>Hủy</Button>
                <Button type="submit" variant="primary" loading={savingWeek} disabled={!weekForm.title.trim() || !weekForm.startDate}>
                  {weekForm.id ? 'Lưu' : 'Tạo tuần'}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {activityForm && (
        <ActivityFormModal
          courseId={courseId}
          weekId={activityForm.weekId}
          weeks={weeks}
          dayOfWeek={activityForm.day}
          activity={activityForm.activity}
          allowLive={course.requiredPlan === 'PRO_MAX'}
          contentLocked={false}
          topics={topics}
          scenarios={scenarios}
          materials={materials}
          onClose={() => setActivityForm(null)}
          onSaved={(saved, created) => {
            const oldWeekId = activityForm.weekId
            setActivityForm(null)
            setProgressMap(current => {
              const next = { ...current }
              delete next[oldWeekId]
              delete next[saved.weekId]
              return next
            })
            setNotice(created ? 'Đã thêm hoạt động.' : 'Đã cập nhật hoạt động.')
            void loadRoadmap(saved.weekId)
          }}
        />
      )}

      <ConfirmDeleteModal
        isOpen={deleting !== null}
        title={deleting?.kind === 'week' ? 'Xóa tuần học' : 'Xóa hoạt động'}
        itemName={deleting?.kind === 'week' ? deleting.week.title : deleting?.activity.title || ''}
        isDeleting={deletingBusy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => { if (!deletingBusy) setDeleting(null) }}
      />

      {showRecurringModal && (
        <ApplyRecurringLiveModal
          courseId={courseId}
          weeks={details.map(d => d.week)}
          onSuccess={res => {
            setNotice(
              `Đã tạo thành công ${res.appliedCount} buổi học trực tuyến!${
                res.skippedCount > 0 ? ` (Bỏ qua ${res.skippedCount} buổi do trùng lịch)` : ''
              }`,
            )
            void loadRoadmap()
          }}
          onClose={() => setShowRecurringModal(false)}
        />
      )}

      {attendanceModal && (
        <LiveAttendanceModal
          courseId={courseId}
          activityId={attendanceModal.activityId}
          activityTitle={attendanceModal.title}
          onClose={() => setAttendanceModal(null)}
        />
      )}

      {showSuggestModal && (
        <SuggestWeekModal
          course={course}
          nextWeekNumber={(weeks[weeks.length - 1]?.weekNumber ?? 0) + 1}
          suggestedStartDate={defaultWeekStart(course, (weeks[weeks.length - 1]?.weekNumber ?? 0) + 1)}
          onSuccess={newDetail => {
            setShowSuggestModal(false)
            setNotice(`Đã tạo thành công "${newDetail.week.title}" với ${newDetail.activities.length} hoạt động theo CEFR!`)
            void loadRoadmap(newDetail.week.id)
          }}
          onClose={() => setShowSuggestModal(false)}
        />
      )}

      {copyingWeek && (
        <CopyWeekModal
          courseId={courseId}
          sourceWeek={copyingWeek}
          nextWeekNumber={(weeks[weeks.length - 1]?.weekNumber ?? 0) + 1}
          suggestedStartDate={defaultWeekStart(course, (weeks[weeks.length - 1]?.weekNumber ?? 0) + 1)}
          onSuccess={copiedDetail => {
            const name = copyingWeek.title
            setCopyingWeek(null)
            setNotice(`Đã sao chép thành công từ "${name}" sang "${copiedDetail.week.title}"!`)
            void loadRoadmap(copiedDetail.week.id)
          }}
          onClose={() => setCopyingWeek(null)}
        />
      )}
    </section>
  )
}

/** Students × activities of the week: done, late, not yet, with the score. */
function ProgressTable({ progress }: { progress: CourseWeekProgress | null }) {
  if (!progress) return <p className="cm-muted">Đang tải tiến độ…</p>
  const columns = progress.studentProgressList[0]?.activities ?? []
  if (progress.studentProgressList.length === 0) return <p className="cm-muted">Khóa học chưa có học viên.</p>
  if (columns.length === 0) return <p className="cm-muted">Tuần chưa có bài tập (hãy xuất bản tuần).</p>
  return (
    <div className="cw-progress scroll-area scroll-area--horizontal">
      <table className="sm-table">
        <thead>
          <tr>
            <th>Học viên</th>
            {columns.map(col => <th key={col.activityId} title={col.activityTitle}>{col.activityTitle}</th>)}
            <th>Hoàn thành</th>
          </tr>
        </thead>
        <tbody>
          {progress.studentProgressList.map(student => {
            const done = student.activities.filter(item => item.submitted).length
            return (
              <tr key={student.studentId}>
                <td><strong>{student.studentName}</strong><br /><small className="cm-muted">{student.studentEmail}</small></td>
                {student.activities.map(item => (
                  <td key={item.activityId} className={`cw-cell${item.submitted ? (item.late ? ' cw-cell--late' : ' cw-cell--done') : ''}`}>
                    {item.submitted ? `${item.late ? 'Trễ' : '✓'}${item.score != null ? ` · ${item.score}` : ''}` : '–'}
                  </td>
                ))}
                <td>{done}/{student.activities.length}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

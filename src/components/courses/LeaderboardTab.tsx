import { useCallback, useEffect, useState } from 'react'
import { Award, Calendar, CheckCircle2, Clock, Download, Flame, Medal, RefreshCw, Trophy, User, Users, Zap } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import MessageComponent from '../MessageComponent'
import { courseLeaderboardService } from '../../services/courseLeaderboardService'
import { courseWeekService } from '../../services/courseWeekService'
import type { Course, CourseLeaderboardEntry, CourseLeaderboardMetric, CourseLeaderboardPeriod, CourseLeaderboardResponse, CourseWeek } from '../../types'
import { downloadCsv } from '../../utils/csv'
import { addDays } from '../../utils/dateRange'
import { formatDate } from '../../utils/format'

export interface LeaderboardTabProps {
  course: Course
  role: 'ADMIN' | 'TEACHER'
}

function formatStudyTime(minutes: number): string {
  if (!minutes || minutes <= 0) return '0m'
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`
  if (hours > 0) return `${hours}h`
  return `${mins}m`
}

const METRIC_OPTIONS: Array<{ value: CourseLeaderboardMetric; label: string }> = [
  { value: 'COURSE_POINTS', label: 'Điểm khóa học' },
  { value: 'XP', label: 'XP' },
  { value: 'STUDY_TIME', label: 'Thời gian học' },
]

const METRIC_RULES: Record<CourseLeaderboardMetric, string> = {
  COURSE_POINTS: 'Ưu tiên: 1. Số bài nộp → 2. Điểm trung bình → 3. Thời gian rèn luyện → 4. Hoàn thành sớm hơn',
  XP: 'Xếp theo XP kiếm được trong kỳ, tính từ ngày học viên vào khóa học. Bằng XP thì cùng hạng.',
  STUDY_TIME: 'Xếp theo thời gian học trong kỳ, tính từ ngày học viên vào khóa học. Bằng thời gian thì cùng hạng.',
}

/** Medals and the champion card only go to someone who has a score in the ranked metric. */
function hasScore(entry: CourseLeaderboardEntry, metric: CourseLeaderboardMetric): boolean {
  if (metric === 'XP') return entry.xpEarned > 0
  if (metric === 'STUDY_TIME') return entry.studyMinutes > 0
  return entry.submittedCount > 0
}

function podiumMeta(entry: CourseLeaderboardEntry, metric: CourseLeaderboardMetric): string {
  if (metric === 'XP') return `${entry.xpEarned} XP`
  if (metric === 'STUDY_TIME') return formatStudyTime(entry.studyMinutes)
  return `${entry.submittedCount}/${entry.totalAssignments} bài • ${entry.averageScore.toFixed(1)} đ`
}

export default function LeaderboardTab({ course }: LeaderboardTabProps) {
  const courseId = course.id
  const [metric, setMetric] = useState<CourseLeaderboardMetric>('COURSE_POINTS')
  const [period, setPeriod] = useState<CourseLeaderboardPeriod>('COURSE')
  const [weeks, setWeeks] = useState<CourseWeek[]>([])
  const [selectedWeekId, setSelectedWeekId] = useState<number | undefined>(undefined)
  const [data, setData] = useState<CourseLeaderboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load weeks for week dropdown
  useEffect(() => {
    courseWeekService.list(courseId)
      .then((res: CourseWeek[]) => {
        setWeeks(res)
        if (res.length > 0 && !selectedWeekId) {
          const published = res.filter(w => w.status === 'PUBLISHED')
          setSelectedWeekId(published.length > 0 ? published[published.length - 1].id : res[0].id)
        }
      })
      .catch(() => setWeeks([]))
  }, [courseId])

  const loadLeaderboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const weekParam = period === 'WEEK' ? selectedWeekId : undefined
      const response = await courseLeaderboardService.getCourseLeaderboard(courseId, period, weekParam, metric)
      setData(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng.')
    } finally {
      setLoading(false)
    }
  }, [courseId, period, selectedWeekId, metric])

  const exportCsv = () => {
    const rows = [
      ['Hạng', 'Họ tên', 'Email', 'Số bài nộp', 'Điểm TB', 'XP', 'Phút học'],
      ...(data?.rankings ?? []).map(entry => [
        entry.rank, entry.displayName, entry.email, entry.submittedCount, entry.averageScore, entry.xpEarned, entry.studyMinutes,
      ]),
    ]
    downloadCsv(`bang-xep-hang-${course.id}-${metric.toLowerCase()}.csv`, rows)
  }

  useEffect(() => {
    void loadLeaderboard()
  }, [loadLeaderboard])

  const rankings = data?.rankings ?? []
  const top1 = rankings[0]
  const top2 = rankings[1]
  const top3 = rankings[2]

  return (
    <div className="course-leaderboard-tab">
      {/* Header Bar */}
      <div className="course-leaderboard-header">
        <div className="course-leaderboard-header__info">
          <div className="course-leaderboard-header__title-row">
            <Trophy className="course-leaderboard-header__icon" size={24} />
            <h2 className="course-leaderboard-header__title">Bảng xếp hạng khóa học</h2>
          </div>
          <p className="course-leaderboard-header__subtitle">{METRIC_RULES[metric]}</p>
        </div>

        <div className="course-leaderboard-header__controls">
          <div className="course-leaderboard-toggle-group" role="group" aria-label="Tiêu chí xếp hạng">
            {METRIC_OPTIONS.map(option => (
              <button
                key={option.value}
                type="button"
                aria-pressed={metric === option.value}
                className={`course-leaderboard-toggle-btn ${metric === option.value ? 'course-leaderboard-toggle-btn--active' : ''}`}
                onClick={() => setMetric(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="course-leaderboard-toggle-group">
            <button
              type="button"
              className={`course-leaderboard-toggle-btn ${period === 'COURSE' ? 'course-leaderboard-toggle-btn--active' : ''}`}
              onClick={() => setPeriod('COURSE')}
            >
              Toàn khóa
            </button>
            <button
              type="button"
              className={`course-leaderboard-toggle-btn ${period === 'WEEK' ? 'course-leaderboard-toggle-btn--active' : ''}`}
              onClick={() => setPeriod('WEEK')}
            >
              Theo tuần
            </button>
          </div>

          {period === 'WEEK' && weeks.length > 0 && (
            <select
              className="course-leaderboard-week-select"
              value={selectedWeekId ?? ''}
              onChange={(e) => setSelectedWeekId(e.target.value ? Number(e.target.value) : undefined)}
            >
              {weeks.map((w) => {
                const weekRange = w.startDate ? ` (${formatDate(w.startDate)} – ${formatDate(addDays(w.startDate, 6))})` : ''
                return (
                  <option key={w.id} value={w.id}>
                    Tuần {w.weekNumber}{weekRange}: {w.title} {w.status === 'DRAFT' ? '(Bản nháp)' : ''}
                  </option>
                )
              })}
            </select>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={exportCsv}
            disabled={rankings.length === 0}
            icon={<Download size={14} />}
          >
            Xuất CSV
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={loadLeaderboard}
            loading={loading}
            icon={<RefreshCw size={14} />}
          >
            Làm mới
          </Button>
        </div>
      </div>

      {error && <MessageComponent type="error" message={error} onClose={() => setError('')} />}

      {/* Stats Summary Cards */}
      <div className="course-leaderboard-stats-grid">
        <div className="course-leaderboard-stat-card">
          <div className="course-leaderboard-stat-card__icon course-leaderboard-stat-card__icon--blue">
            <Users size={20} />
          </div>
          <div>
            <div className="course-leaderboard-stat-card__value">{data?.totalActiveStudents ?? 0}</div>
            <div className="course-leaderboard-stat-card__label">Học viên tham gia</div>
          </div>
        </div>

        <div className="course-leaderboard-stat-card">
          <div className="course-leaderboard-stat-card__icon course-leaderboard-stat-card__icon--green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="course-leaderboard-stat-card__value">{data?.totalAssignments ?? 0}</div>
            <div className="course-leaderboard-stat-card__label">Bài tập trong kỳ</div>
          </div>
        </div>

        <div className="course-leaderboard-stat-card">
          <div className="course-leaderboard-stat-card__icon course-leaderboard-stat-card__icon--purple">
            <Calendar size={20} />
          </div>
          <div>
            <div className="course-leaderboard-stat-card__value course-leaderboard-stat-card__value--date">
              {data?.periodStartDate ? formatDate(data.periodStartDate) : '—'} ~ {data?.periodEndDate ? formatDate(data.periodEndDate) : '—'}
            </div>
            <div className="course-leaderboard-stat-card__label">Thời gian xét hạng</div>
          </div>
        </div>

        <div className="course-leaderboard-stat-card">
          <div className="course-leaderboard-stat-card__icon course-leaderboard-stat-card__icon--gold">
            <Award size={20} />
          </div>
          <div>
            <div className="course-leaderboard-stat-card__value course-leaderboard-stat-card__value--name">
              {top1 && hasScore(top1, metric) ? top1.displayName : 'Chưa có'}
            </div>
            <div className="course-leaderboard-stat-card__label">Quán quân (Thủ khoa 👑)</div>
          </div>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      {rankings.length > 0 && top1 && hasScore(top1, metric) && (
        <div className="course-leaderboard-podium">
          {/* 2nd Place */}
          {top2 ? (
            <div className="course-leaderboard-podium__item course-leaderboard-podium__item--silver">
              <div className="course-leaderboard-podium__medal">🥈</div>
              <div className="course-leaderboard-podium__avatar-wrap">
                {top2.avatarUrl ? (
                  <img src={top2.avatarUrl} alt={top2.displayName} className="course-leaderboard-podium__avatar" />
                ) : (
                  <div className="course-leaderboard-podium__avatar course-leaderboard-podium__avatar--placeholder">
                    <User size={24} />
                  </div>
                )}
                <span className="course-leaderboard-podium__rank-pill">#2</span>
              </div>
              <h4 className="course-leaderboard-podium__name">{top2.displayName}</h4>
              <p className="course-leaderboard-podium__meta">
                {podiumMeta(top2, metric)}
              </p>
              <div className="course-leaderboard-podium__study-time">
                <Clock size={12} /> {formatStudyTime(top2.studyMinutes)}
              </div>
              {top2.badge && (
                <span className="course-leaderboard-badge course-leaderboard-badge--silver">{top2.badge}</span>
              )}
            </div>
          ) : (
            <div className="course-leaderboard-podium__item course-leaderboard-podium__item--empty" />
          )}

          {/* 1st Place */}
          <div className="course-leaderboard-podium__item course-leaderboard-podium__item--gold">
            <div className="course-leaderboard-podium__crown">👑</div>
            <div className="course-leaderboard-podium__medal">🥇</div>
            <div className="course-leaderboard-podium__avatar-wrap course-leaderboard-podium__avatar-wrap--gold">
              {top1.avatarUrl ? (
                <img src={top1.avatarUrl} alt={top1.displayName} className="course-leaderboard-podium__avatar" />
              ) : (
                <div className="course-leaderboard-podium__avatar course-leaderboard-podium__avatar--placeholder">
                  <User size={28} />
                </div>
              )}
              <span className="course-leaderboard-podium__rank-pill course-leaderboard-podium__rank-pill--gold">#1</span>
            </div>
            <h4 className="course-leaderboard-podium__name course-leaderboard-podium__name--gold">{top1.displayName}</h4>
            <p className="course-leaderboard-podium__meta">
              {podiumMeta(top1, metric)}
            </p>
            <div className="course-leaderboard-podium__study-time">
              <Clock size={12} /> {formatStudyTime(top1.studyMinutes)}
            </div>
            {top1.badge && (
              <span className="course-leaderboard-badge course-leaderboard-badge--gold">{top1.badge}</span>
            )}
          </div>

          {/* 3rd Place */}
          {top3 ? (
            <div className="course-leaderboard-podium__item course-leaderboard-podium__item--bronze">
              <div className="course-leaderboard-podium__medal">🥉</div>
              <div className="course-leaderboard-podium__avatar-wrap">
                {top3.avatarUrl ? (
                  <img src={top3.avatarUrl} alt={top3.displayName} className="course-leaderboard-podium__avatar" />
                ) : (
                  <div className="course-leaderboard-podium__avatar course-leaderboard-podium__avatar--placeholder">
                    <User size={24} />
                  </div>
                )}
                <span className="course-leaderboard-podium__rank-pill">#3</span>
              </div>
              <h4 className="course-leaderboard-podium__name">{top3.displayName}</h4>
              <p className="course-leaderboard-podium__meta">
                {podiumMeta(top3, metric)}
              </p>
              <div className="course-leaderboard-podium__study-time">
                <Clock size={12} /> {formatStudyTime(top3.studyMinutes)}
              </div>
              {top3.badge && (
                <span className="course-leaderboard-badge course-leaderboard-badge--bronze">{top3.badge}</span>
              )}
            </div>
          ) : (
            <div className="course-leaderboard-podium__item course-leaderboard-podium__item--empty" />
          )}
        </div>
      )}

      {/* Main Leaderboard Table */}
      {rankings.length === 0 ? (
        <div className="course-leaderboard-empty">
          <EmptyIllustration />
          <h3 className="course-leaderboard-empty__title">Chưa có dữ liệu xếp hạng</h3>
          <p className="course-leaderboard-empty__desc">
            Khi học viên hoàn thành bài tập hoặc tích lũy thời gian học tập trong khóa, bảng xếp hạng sẽ tự động cập nhật ngay lập tức.
          </p>
        </div>
      ) : (
        <div className="course-leaderboard-table-card">
          <div className="course-leaderboard-table-responsive">
            <table className="course-leaderboard-table">
              <thead>
                <tr>
                  <th className="course-leaderboard-th--rank">Hạng</th>
                  <th className="course-leaderboard-th--student">Học viên</th>
                  <th className="course-leaderboard-th--progress">Tiến độ bài tập</th>
                  <th className="course-leaderboard-th--score">Điểm TB</th>
                  <th className="course-leaderboard-th--xp">XP</th>
                  <th className="course-leaderboard-th--study">Thời gian học</th>
                  <th className="course-leaderboard-th--badge">Danh hiệu</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((entry: CourseLeaderboardEntry) => {
                  const isTop3 = entry.rank <= 3 && hasScore(entry, metric)
                  return (
                    <tr
                      key={entry.studentId}
                      className={`course-leaderboard-tr ${entry.isCurrentViewer ? 'course-leaderboard-tr--current' : ''}`}
                    >
                      {/* Rank Column */}
                      <td className="course-leaderboard-td--rank">
                        {entry.rank === 1 && hasScore(entry, metric) ? (
                          <span className="course-leaderboard-medal">🥇</span>
                        ) : entry.rank === 2 && hasScore(entry, metric) ? (
                          <span className="course-leaderboard-medal">🥈</span>
                        ) : entry.rank === 3 && hasScore(entry, metric) ? (
                          <span className="course-leaderboard-medal">🥉</span>
                        ) : (
                          <span className="course-leaderboard-rank-num">#{entry.rank}</span>
                        )}
                      </td>

                      {/* Student Column */}
                      <td className="course-leaderboard-td--student">
                        <div className="course-leaderboard-student-cell">
                          {entry.avatarUrl ? (
                            <img src={entry.avatarUrl} alt={entry.displayName} className="course-leaderboard-student-avatar" />
                          ) : (
                            <div className="course-leaderboard-student-avatar course-leaderboard-student-avatar--placeholder">
                              <User size={16} />
                            </div>
                          )}
                          <div className="course-leaderboard-student-meta">
                            <div className="course-leaderboard-student-name">
                              {entry.displayName}
                              {entry.isCurrentViewer && (
                                <span className="course-leaderboard-current-pill">Bạn</span>
                              )}
                            </div>
                            {entry.email && <div className="course-leaderboard-student-email">{entry.email}</div>}
                          </div>
                        </div>
                      </td>

                      {/* Progress Column */}
                      <td className="course-leaderboard-td--progress">
                        <div className="course-leaderboard-progress-cell">
                          <div className="course-leaderboard-progress-text">
                            <span className="course-leaderboard-progress-count">
                              {entry.submittedCount}/{entry.totalAssignments} bài
                            </span>
                            <span className="course-leaderboard-progress-percent">
                              {entry.completionRate.toFixed(0)}%
                            </span>
                          </div>
                          <div className="course-leaderboard-progress-track">
                            <div
                              className="course-leaderboard-progress-bar"
                              style={{ width: `${Math.min(entry.completionRate, 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Average Score Column */}
                      <td className="course-leaderboard-td--score">
                        <span className={`course-leaderboard-score-pill ${entry.averageScore >= 8.0 ? 'course-leaderboard-score-pill--high' : entry.averageScore >= 5.0 ? 'course-leaderboard-score-pill--mid' : 'course-leaderboard-score-pill--low'}`}>
                          {entry.submittedCount > 0 ? entry.averageScore.toFixed(1) : '—'}
                        </span>
                      </td>

                      <td className="course-leaderboard-td--xp">
                        <div className="course-leaderboard-study-cell">
                          <Zap size={14} className="course-leaderboard-study-icon" />
                          <span>{entry.xpEarned}</span>
                        </div>
                      </td>

                      {/* Study Minutes Column */}
                      <td className="course-leaderboard-td--study">
                        <div className="course-leaderboard-study-cell">
                          <Clock size={14} className="course-leaderboard-study-icon" />
                          <span>{formatStudyTime(entry.studyMinutes)}</span>
                        </div>
                      </td>

                      {/* Badge Column */}
                      <td className="course-leaderboard-td--badge">
                        {entry.badge ? (
                          <span className={`course-leaderboard-badge ${isTop3 ? (entry.rank === 1 ? 'course-leaderboard-badge--gold' : entry.rank === 2 ? 'course-leaderboard-badge--silver' : 'course-leaderboard-badge--bronze') : entry.badge === 'CHĂM CHỈ' ? 'course-leaderboard-badge--diligent' : 'course-leaderboard-badge--completed'}`}>
                            {entry.badge === 'CHĂM CHỈ' ? <Flame size={12} /> : <Medal size={12} />}
                            {entry.badge}
                          </span>
                        ) : (
                          <span className="course-leaderboard-no-badge">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

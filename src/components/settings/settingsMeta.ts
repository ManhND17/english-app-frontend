import type { FormulaDef } from './Formula'
import type { SettingFieldError, SettingGroup, SettingValueMap } from '../../types'

export type Draft = Record<string, string>

export interface FieldDef {
  key: string
  label: string
  unit?: string
  min: number
  max: number
}

export interface GroupMeta {
  title: string
  description: string
  /** What a saved change affects; shown under the title so admins know what will not be recomputed. */
  effect: string
  fields: FieldDef[]
  /** Daily goals are one comma-separated list instead of separate numbers. */
  list?: boolean
  formula: (draft: Draft) => FormulaDef
}

const NOT_RECOMPUTED = 'Áp dụng cho XP nhận từ lúc lưu; XP đã nhận không bị tính lại.'

const xp = (key: string, label: string, max = 100): FieldDef => ({ key, label, unit: 'XP', min: 0, max })

/** Shows what the admin is typing, or "?" while a field is empty or not a number yet. */
const shown = (draft: Draft, key: string) => (/^\d+$/.test((draft[key] ?? '').trim()) ? draft[key].trim() : '?')

/** A list the admin is typing, reduced to digits and commas so only numbers reach the formula. */
const listShown = (raw: string | undefined) => {
  const cleaned = (raw ?? '').replace(/[^0-9,]/g, '').replace(/,+/g, ', ').replace(/^, |, $/g, '')
  return cleaned || '?'
}

export const GROUP_ORDER: SettingGroup[] = ['MINIGAME_XP', 'REVIEW_XP', 'PRONUNCIATION_XP', 'SPEAKING_XP', 'DAILY_GOAL', 'LEAGUE']

export const GROUP_META: Record<SettingGroup, GroupMeta> = {
  MINIGAME_XP: {
    title: 'XP mini-game từ vựng',
    description: 'XP mỗi câu trả lời đúng trong một lượt chơi, cộng thưởng nếu trả lời nhanh.',
    effect: NOT_RECOMPUTED,
    fields: [
      xp('matchingFlash', 'Matching Flash'),
      xp('listenChoose', 'Listen & Choose'),
      xp('wordScramble', 'Word Scramble'),
      xp('fillContext', 'Fill Context'),
      xp('speedBonusXp', 'XP thưởng trả lời nhanh'),
      { key: 'fastAnswerSeconds', label: 'Ngưỡng "trả lời nhanh"', unit: 'giây', min: 1, max: 30 },
    ],
    formula: draft => ({
      tex: String.raw`XP = B_{\text{loại}} + \begin{cases} ${shown(draft, 'speedBonusXp')} & t \le ${shown(draft, 'fastAnswerSeconds')} \ 0 & t > ${shown(draft, 'fastAnswerSeconds')} \end{cases}`,
      legend: [
        { tex: String.raw`B_{\text{loại}}`, text: `XP theo loại game: Matching Flash ${shown(draft, 'matchingFlash')} · Listen & Choose ${shown(draft, 'listenChoose')} · Word Scramble ${shown(draft, 'wordScramble')} · Fill Context ${shown(draft, 'fillContext')}` },
        { tex: 't', text: 'thời gian trả lời câu hỏi (giây)' },
      ],
      notes: ['Công thức áp dụng cho câu trả lời đúng; câu sai không nhận XP (XP = 0).'],
    }),
  },
  REVIEW_XP: {
    title: 'XP ôn từ vựng (flashcard)',
    description: 'XP mỗi lần ôn một từ theo mức học viên tự đánh giá.',
    effect: NOT_RECOMPUTED,
    fields: [
      xp('again', 'Quên hẳn (AGAIN)', 50),
      xp('hard', 'Khó nhớ (HARD)', 50),
      xp('fair', 'Tạm được (FAIR)', 50),
      xp('good', 'Nhớ tốt (GOOD)', 50),
      xp('easy', 'Rất dễ (EASY)', 50),
    ],
    formula: draft => ({
      tex: String.raw`XP = \begin{cases} ${shown(draft, 'again')} & \text{AGAIN} \ ${shown(draft, 'hard')} & \text{HARD} \ ${shown(draft, 'fair')} & \text{FAIR} \ ${shown(draft, 'good')} & \text{GOOD} \ ${shown(draft, 'easy')} & \text{EASY} \end{cases}`,
      legend: [{ tex: String.raw`\text{AGAIN}, \dots, \text{EASY}`, text: 'mức học viên tự đánh giá sau khi ôn một từ' }],
      notes: ['XP không giảm khi mức đánh giá tăng. Lịch ôn lại (SM-2) không bị ảnh hưởng.'],
    }),
  },
  PRONUNCIATION_XP: {
    title: 'XP luyện phát âm',
    description: 'XP theo bậc điểm phát âm của một từ, có trần XP mỗi ngày.',
    effect: NOT_RECOMPUTED + ' Nếu đổi giữa ngày, XP các từ đã luyện trong ngày được tính lại theo bậc mới, nhưng không bị trừ.',
    fields: [
      { key: 'minScoreForXp', label: 'Điểm tối thiểu để nhận XP', unit: 'điểm', min: 0, max: 100 },
      { key: 'mediumScore', label: 'Điểm bắt đầu mức trung bình', unit: 'điểm', min: 0, max: 100 },
      { key: 'highScore', label: 'Điểm bắt đầu mức cao', unit: 'điểm', min: 0, max: 100 },
      xp('xpLow', 'XP mức thấp'),
      xp('xpMedium', 'XP mức trung bình'),
      xp('xpHigh', 'XP mức cao'),
      { key: 'dailyXpCap', label: 'Trần XP phát âm mỗi ngày', unit: 'XP', min: 1, max: 1000 },
    ],
    formula: draft => ({
      tex: String.raw`XP_{\text{từ}} = \begin{cases} 0 & s < ${shown(draft, 'minScoreForXp')} \ ${shown(draft, 'xpLow')} & ${shown(draft, 'minScoreForXp')} \le s < ${shown(draft, 'mediumScore')} \ ${shown(draft, 'xpMedium')} & ${shown(draft, 'mediumScore')} \le s < ${shown(draft, 'highScore')} \ ${shown(draft, 'xpHigh')} & s \ge ${shown(draft, 'highScore')} \end{cases} \qquad \sum_{\text{ngày}} XP \le ${shown(draft, 'dailyXpCap')}`,
      legend: [
        { tex: 's', text: 'điểm phát âm tổng thể của từ (0–100)' },
        { tex: String.raw`XP_{\text{từ}}`, text: 'XP của một từ trong ngày' },
      ],
      notes: [`Mỗi từ chỉ nhận phần chênh khi điểm tốt hơn trong ngày; tổng XP phát âm tối đa ${shown(draft, 'dailyXpCap')} mỗi ngày.`],
    }),
  },
  SPEAKING_XP: {
    title: 'XP luyện nói với AI',
    description: 'XP khi hoàn tất một phiên luyện nói; dùng gợi ý càng nhiều thì thưởng càng ít.',
    effect: NOT_RECOMPUTED,
    fields: [
      xp('baseXp', 'XP cơ bản', 200),
      xp('maxHintBonus', 'XP thưởng tối đa (khi không dùng gợi ý)'),
      xp('penaltyPerHint', 'XP trừ mỗi lần dùng gợi ý', 50),
      xp('customScenarioXp', 'XP tình huống học viên tự tạo', 200),
    ],
    formula: draft => ({
      tex: String.raw`XP = ${shown(draft, 'baseXp')} + \max\bigl(0,\; ${shown(draft, 'maxHintBonus')} - n \times ${shown(draft, 'penaltyPerHint')}\bigr)`,
      legend: [{ tex: 'n', text: 'số lần học viên dùng gợi ý trong phiên' }],
      notes: [`Tình huống học viên tự tạo: cố định ${shown(draft, 'customScenarioXp')} XP.`],
    }),
  },
  DAILY_GOAL: {
    title: 'Mục tiêu XP mỗi ngày',
    description: 'Các mức mục tiêu học viên được chọn khi thiết lập lúc làm quen.',
    effect: 'Học viên đã chọn một mức không còn trong danh sách vẫn giữ mục tiêu của mình.',
    fields: [{ key: 'options', label: 'Các mức mục tiêu (XP/ngày)', unit: 'XP', min: 5, max: 500 }],
    list: true,
    formula: draft => ({
      tex: String.raw`G \in \{\, ${listShown(draft.options)} \,\}`,
      legend: [{ tex: 'G', text: 'mục tiêu XP mỗi ngày mà học viên chọn (XP/ngày)' }],
      notes: ['Từ 2 đến 6 mức, tăng dần.'],
    }),
  },
  LEAGUE: {
    title: 'Giải đấu hằng tuần',
    description: 'Quy mô nhóm và điều kiện lên/xuống hạng.',
    effect: 'Áp dụng từ tuần kế tiếp (thứ Hai 00:00), không đổi giữa tuần đang diễn ra.',
    fields: [
      { key: 'cohortSize', label: 'Số người mỗi nhóm', unit: 'người', min: 5, max: 100 },
      { key: 'promoteCount', label: 'Số người đầu nhóm lên hạng', unit: 'người', min: 1, max: 50 },
      { key: 'demoteCount', label: 'Số người cuối nhóm xuống hạng', unit: 'người', min: 0, max: 50 },
      { key: 'minXpToPromote', label: 'XP tối thiểu để được lên hạng', unit: 'XP', min: 0, max: 10000 },
    ],
    formula: draft => ({
      tex: String.raw`\begin{aligned} \text{Lên hạng:} \quad & r \le P \;\text{và}\; XP \ge X_{\min} \ \text{Xuống hạng:} \quad & r > n - D \end{aligned}`,
      legend: [
        { tex: 'r', text: 'thứ hạng của học viên trong nhóm cuối tuần' },
        { tex: String.raw`n = ${shown(draft, 'cohortSize')}`, text: 'số người tối đa mỗi nhóm' },
        { tex: String.raw`P = ${shown(draft, 'promoteCount')}`, text: 'số người đầu nhóm được lên hạng' },
        { tex: String.raw`D = ${shown(draft, 'demoteCount')}`, text: 'số người cuối nhóm bị xuống hạng' },
        { tex: String.raw`X_{\min} = ${shown(draft, 'minXpToPromote')}`, text: 'XP tối thiểu trong tuần để được lên hạng' },
      ],
      notes: ['Nhóm nhỏ hơn thì số người lên/xuống giảm theo tỷ lệ.'],
    }),
  },
}

export function toDraft(group: SettingGroup, value: SettingValueMap[SettingGroup]): Draft {
  if (GROUP_META[group].list) {
    return { options: 'options' in value ? value.options.join(', ') : '' }
  }
  const draft: Draft = {}
  for (const field of GROUP_META[group].fields) {
    draft[field.key] = String((value as Record<string, number>)[field.key] ?? '')
  }
  return draft
}

export type BuiltValue = { value: SettingValueMap[SettingGroup] } | { errors: SettingFieldError[] }

const WHOLE_NUMBER = /^\d+$/

/** Only checks that each box holds a whole number; ranges and cross-field rules are the backend's, shown from its 400. */
export function buildValue(group: SettingGroup, draft: Draft): BuiltValue {
  const meta = GROUP_META[group]
  if (meta.list) {
    const parts = (draft.options ?? '').split(',').map(part => part.trim()).filter(Boolean)
    if (parts.length === 0 || parts.some(part => !WHOLE_NUMBER.test(part))) {
      return { errors: [{ field: 'options', message: 'Nhập các số nguyên, cách nhau bởi dấu phẩy (ví dụ 10, 20, 30, 50)' }] }
    }
    return { value: { options: parts.map(Number) } }
  }
  const errors: SettingFieldError[] = []
  const value: Record<string, number> = {}
  for (const field of meta.fields) {
    const raw = (draft[field.key] ?? '').trim()
    if (!WHOLE_NUMBER.test(raw)) {
      errors.push({ field: field.key, message: 'Nhập một số nguyên từ ' + field.min + ' đến ' + field.max })
    } else {
      value[field.key] = Number(raw)
    }
  }
  return errors.length > 0 ? { errors } : { value: value as SettingValueMap[SettingGroup] }
}

/** The fields that differ between two saved values, as "Label: old → new" lines. */
export function describeChange(group: SettingGroup, before: SettingValueMap[SettingGroup], after: SettingValueMap[SettingGroup]): string[] {
  const oldDraft = toDraft(group, before)
  const newDraft = toDraft(group, after)
  return GROUP_META[group].fields
    .filter(field => oldDraft[field.key] !== newDraft[field.key])
    .map(field => `${field.label}: ${oldDraft[field.key]} → ${newDraft[field.key]}`)
}

export function isDirty(group: SettingGroup, draft: Draft, saved: SettingValueMap[SettingGroup]): boolean {
  const original = toDraft(group, saved)
  return Object.keys(original).some(key => (draft[key] ?? '').trim() !== original[key])
}

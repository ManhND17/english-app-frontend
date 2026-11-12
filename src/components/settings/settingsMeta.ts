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
      lines: [{
        label: 'XP của một câu trả lời đúng',
        tex: String.raw`XP = B_g + \begin{cases} b & t \le T \\ 0 & t > T \end{cases}`,
        substituted: String.raw`XP = B_g + \begin{cases} ${shown(draft, 'speedBonusXp')} & t \le ${shown(draft, 'fastAnswerSeconds')} \\ 0 & t > ${shown(draft, 'fastAnswerSeconds')} \end{cases}`,
      }],
      legend: [
        { tex: String.raw`B_{\text{Matching Flash}}`, text: 'XP cơ bản của Matching Flash', value: String.raw`${shown(draft, 'matchingFlash')}\ \text{XP}` },
        { tex: String.raw`B_{\text{Listen \& Choose}}`, text: 'XP cơ bản của Listen & Choose', value: String.raw`${shown(draft, 'listenChoose')}\ \text{XP}` },
        { tex: String.raw`B_{\text{Word Scramble}}`, text: 'XP cơ bản của Word Scramble', value: String.raw`${shown(draft, 'wordScramble')}\ \text{XP}` },
        { tex: String.raw`B_{\text{Fill Context}}`, text: 'XP cơ bản của Fill Context', value: String.raw`${shown(draft, 'fillContext')}\ \text{XP}` },
        { tex: 'b', text: 'XP thưởng khi trả lời nhanh', value: String.raw`${shown(draft, 'speedBonusXp')}\ \text{XP}` },
        { tex: 'T', text: 'ngưỡng "trả lời nhanh"', value: String.raw`${shown(draft, 'fastAnswerSeconds')}\ \text{s}` },
        { tex: 't', text: 'thời gian học viên trả lời câu hỏi (giây)' },
      ],
      notes: ['Chỉ áp dụng cho câu trả lời đúng; câu sai không nhận XP.'],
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
      lines: [{
        label: 'XP của một lần ôn từ, theo mức học viên tự đánh giá q',
        tex: String.raw`XP = x_q`,
        substituted: String.raw`x_q \in \{ ${shown(draft, 'again')},\ ${shown(draft, 'hard')},\ ${shown(draft, 'fair')},\ ${shown(draft, 'good')},\ ${shown(draft, 'easy')} \}`,
      }],
      legend: [
        { tex: String.raw`x_{\text{AGAIN}}`, text: 'Quên hẳn', value: String.raw`${shown(draft, 'again')}\ \text{XP}` },
        { tex: String.raw`x_{\text{HARD}}`, text: 'Khó nhớ', value: String.raw`${shown(draft, 'hard')}\ \text{XP}` },
        { tex: String.raw`x_{\text{FAIR}}`, text: 'Tạm được', value: String.raw`${shown(draft, 'fair')}\ \text{XP}` },
        { tex: String.raw`x_{\text{GOOD}}`, text: 'Nhớ tốt', value: String.raw`${shown(draft, 'good')}\ \text{XP}` },
        { tex: String.raw`x_{\text{EASY}}`, text: 'Rất dễ', value: String.raw`${shown(draft, 'easy')}\ \text{XP}` },
      ],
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
      lines: [
        {
          label: 'XP của một từ theo điểm phát âm s',
          tex: String.raw`XP_w = \begin{cases} 0 & s < s_1 \\ x_1 & s_1 \le s < s_2 \\ x_2 & s_2 \le s < s_3 \\ x_3 & s \ge s_3 \end{cases}`,
          substituted: String.raw`XP_w = \begin{cases} 0 & s < ${shown(draft, 'minScoreForXp')} \\ ${shown(draft, 'xpLow')} & ${shown(draft, 'minScoreForXp')} \le s < ${shown(draft, 'mediumScore')} \\ ${shown(draft, 'xpMedium')} & ${shown(draft, 'mediumScore')} \le s < ${shown(draft, 'highScore')} \\ ${shown(draft, 'xpHigh')} & s \ge ${shown(draft, 'highScore')} \end{cases}`,
        },
        { label: 'Trần XP phát âm mỗi ngày', tex: String.raw`\sum_{w} XP_w \le C`, substituted: String.raw`\sum_{w} XP_w \le ${shown(draft, 'dailyXpCap')}` },
      ],
      legend: [
        { tex: 's', text: 'điểm phát âm tổng thể của từ (0–100)' },
        { tex: 's_1', text: 'điểm tối thiểu để nhận XP', value: shown(draft, 'minScoreForXp') },
        { tex: 's_2', text: 'điểm bắt đầu mức trung bình', value: shown(draft, 'mediumScore') },
        { tex: 's_3', text: 'điểm bắt đầu mức cao', value: shown(draft, 'highScore') },
        { tex: 'x_1', text: 'XP mức thấp', value: String.raw`${shown(draft, 'xpLow')}\ \text{XP}` },
        { tex: 'x_2', text: 'XP mức trung bình', value: String.raw`${shown(draft, 'xpMedium')}\ \text{XP}` },
        { tex: 'x_3', text: 'XP mức cao', value: String.raw`${shown(draft, 'xpHigh')}\ \text{XP}` },
        { tex: 'C', text: 'trần XP phát âm mỗi ngày', value: String.raw`${shown(draft, 'dailyXpCap')}\ \text{XP}` },
      ],
      notes: ['Mỗi từ chỉ nhận phần chênh khi điểm tốt hơn trong ngày.'],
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
      lines: [{
        label: 'XP của một phiên luyện nói',
        tex: String.raw`XP = a + \max\bigl(0,\; h - p \cdot n\bigr)`,
        substituted: String.raw`XP = ${shown(draft, 'baseXp')} + \max\bigl(0,\; ${shown(draft, 'maxHintBonus')} - ${shown(draft, 'penaltyPerHint')} \cdot n\bigr)`,
      }],
      legend: [
        { tex: 'a', text: 'XP cơ bản', value: String.raw`${shown(draft, 'baseXp')}\ \text{XP}` },
        { tex: 'h', text: 'XP thưởng tối đa (khi không dùng gợi ý)', value: String.raw`${shown(draft, 'maxHintBonus')}\ \text{XP}` },
        { tex: 'p', text: 'XP trừ cho mỗi lần dùng gợi ý', value: String.raw`${shown(draft, 'penaltyPerHint')}\ \text{XP}` },
        { tex: 'n', text: 'số lần học viên dùng gợi ý trong phiên' },
      ],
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
      lines: [{
        label: 'Mục tiêu XP mỗi ngày học viên được chọn',
        tex: String.raw`G \in \{\, g_1, g_2, \dots, g_k \,\}`,
        substituted: String.raw`G \in \{\, ${listShown(draft.options)} \,\}`,
      }],
      legend: [
        { tex: 'G', text: 'mục tiêu XP/ngày mà học viên chọn' },
        { tex: 'g_i', text: 'một mức mục tiêu do admin đặt (XP/ngày)' },
        { tex: 'k', text: 'số mức mục tiêu', value: String.raw`2 \le k \le 6` },
      ],
      notes: ['Các mức phải tăng dần.'],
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
      lines: [
        {
          label: 'Điều kiện lên hạng',
          tex: String.raw`r \le P \;\wedge\; XP \ge X_{\min}`,
          substituted: String.raw`r \le ${shown(draft, 'promoteCount')} \;\wedge\; XP \ge ${shown(draft, 'minXpToPromote')}`,
        },
        {
          label: 'Điều kiện xuống hạng',
          tex: String.raw`r > n - D`,
          substituted: String.raw`r > ${shown(draft, 'cohortSize')} - ${shown(draft, 'demoteCount')}`,
        },
      ],
      legend: [
        { tex: 'r', text: 'thứ hạng của học viên trong nhóm cuối tuần' },
        { tex: 'n', text: 'số người tối đa mỗi nhóm', value: shown(draft, 'cohortSize') },
        { tex: 'P', text: 'số người đầu nhóm được lên hạng', value: shown(draft, 'promoteCount') },
        { tex: 'D', text: 'số người cuối nhóm bị xuống hạng', value: shown(draft, 'demoteCount') },
        { tex: 'X_{\\min}', text: 'XP tối thiểu trong tuần để được lên hạng', value: String.raw`${shown(draft, 'minXpToPromote')}\ \text{XP}` },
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

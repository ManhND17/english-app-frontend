import type { Role } from '../../types'

/** Same rule as the backend's sign-up check: 0 or +84, then a mobile prefix and 8 digits. */
export const PHONE_PATTERN = /^(0|\+84)[35789][0-9]{8}$/
export const PHONE_ERROR = 'Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84).'
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024
export const FULL_NAME_MIN = 2
export const FULL_NAME_MAX = 150

export const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'TEACHER', label: 'Giáo viên' },
  { value: 'STUDENT', label: 'Học viên' },
  { value: 'ADMIN', label: 'Quản trị viên' },
]

export const STATUS_OPTIONS: { value: 'active' | 'locked'; label: string }[] = [
  { value: 'active', label: 'Hoạt động' },
  { value: 'locked', label: 'Đã khóa' },
]

/** The backend's rules for an account's password, checked as the admin types. */
export const PASSWORD_RULES: { label: string; test: (value: string) => boolean }[] = [
  { label: '8–72 ký tự, không khoảng trắng', test: value => value.length >= 8 && value.length <= 72 && !/\s/.test(value) },
  { label: 'Chữ hoa và chữ thường', test: value => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { label: 'Ít nhất 1 chữ số', test: value => /[0-9]/.test(value) },
  { label: 'Ký tự đặc biệt (@#$%^&+=!)', test: value => /[@#$%^&+=!]/.test(value) },
]

export const isPasswordValid = (value: string) => PASSWORD_RULES.every(rule => rule.test(value))

/** A password that satisfies every rule above: one of each character class, then random fill, shuffled. */
export function generatePassword(length = 12) {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%&+=!']
  const all = sets.join('')
  const random = (max: number) => crypto.getRandomValues(new Uint32Array(1))[0] % max
  const chars = sets.map(set => set[random(set.length)])
  while (chars.length < length) chars.push(all[random(all.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

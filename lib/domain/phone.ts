import type { Contact } from '../../types/contracts'
import { APPLICANT_PHONE_DIGITS } from './constants'

/** 숫자만 남기고 국가 번호 82는 0으로: '+82 10-1234-5678' → '01012345678' */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (!digits.startsWith('82')) return digits
  const rest = digits.slice(2)
  return rest.startsWith('0') ? rest : `0${rest}`
}

/** 시즌 문의처, 없으면 서비스 기본 문의처. '@'가 있으면 이메일 */
export function contactOf(seasonContact: string | null, defaultContact: string | null): Contact | null {
  const value = seasonContact?.trim() || defaultContact?.trim()
  if (!value) return null
  if (value.includes('@')) return { kind: 'email', value, href: `mailto:${value}` }
  return { kind: 'phone', value, href: `tel:${value.replace(/[^\d+]/g, '')}` }
}

/** 입력 칸 값 → 저장할 숫자(M-LG-04). +82를 0으로 바꾼 뒤에 11자리로 자른다(먼저 자르면 끝자리가 잘림) */
export function phoneInputDigits(raw: string): string {
  return normalizePhone(raw).slice(0, APPLICANT_PHONE_DIGITS)
}

/** 정규화한 번호가 저장 가능한 모양인가(0으로 시작, 9~11자리). DB check와 같은 범위. 11 = APPLICANT_PHONE_DIGITS */
export function isValidPhone(normalized: string): boolean {
  return /^0\d{8,10}$/.test(normalized)
}

/** 입력 중 하이픈(M-LG-04): '0101234' → '010-1234', '01012345678' → '010-1234-5678'. 숫자 아닌 것은 버린다 */
export function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, '').slice(0, APPLICANT_PHONE_DIGITS)
  if (d.length <= 3) return d
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`
  // 10자리(011-123-4567)는 가운데 3자리, 11자리는 4자리
  const mid = d.length === 11 ? 7 : 6
  return `${d.slice(0, 3)}-${d.slice(3, mid)}-${d.slice(mid)}`
}

/** 운영자 화면 표시용: '01012345678' → '010-****-5678' */
export function maskPhone(phone: string): string {
  return `${phone.slice(0, 3)}-****-${phone.slice(-4)}`
}

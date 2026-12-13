/** 로그인 뒤 돌아갈 곳. 같은 사이트 경로만 받는다(열린 리다이렉트 방지). */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null
  return next
}

/**
 * M-LG-01 콜백 redirect 분기(위에서부터 처음 맞는 것). M-LG-04를 다시 보이지 않는 판단은 onboarded(profiles.onboarded_at).
 * 입력은 했지만 첫 로그인 흐름을 끝내지 않은 사람도 /welcome/applicant로 간다(hasApplicantInput은 분기에 쓰지 않음)
 */
export function loginRedirect(input: {
  newlyMatched: boolean
  onboarded: boolean
  hasApplicantInput: boolean
  next: string | null
}): string {
  if (input.newlyMatched) return '/welcome/application'
  if (!input.onboarded) return '/welcome/applicant'
  return safeNext(input.next) ?? '/home'
}

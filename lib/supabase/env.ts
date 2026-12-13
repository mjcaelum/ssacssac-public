// NEXT_PUBLIC_* 는 빌드 때 글자 그대로 치환되므로 process.env.이름 형태로 직접 읽어야 한다.
export function supabaseUrl(): string {
  return required('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL)
}

export function supabasePublishableKey(): string {
  return required('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
}

export function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`환경 변수 ${name}가 없습니다. .env.local을 확인하세요(.env.example 참고).`)
  return value
}

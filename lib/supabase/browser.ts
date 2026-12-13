import { createBrowserClient as createClient } from '@supabase/ssr'
import type { Database } from '@/types/db'
import { supabasePublishableKey, supabaseUrl } from './env'

// 브라우저에서는 OAuth 시작과 사진 업로드(서명 URL)만 한다. 쓰기 쿼리는 Server Action으로.
export function createBrowserClient() {
  return createClient<Database>(supabaseUrl(), supabasePublishableKey())
}

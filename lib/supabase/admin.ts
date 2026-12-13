import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/db'
import { required, supabaseUrl } from './env'

// service role: RLS를 건너뛴다. 받았어요·매칭·탈퇴·새 소식처럼 02-contracts가 정한 곳에서만 쓴다.
export function createAdminClient() {
  const key = required('SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY)
  return createClient<Database>(supabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

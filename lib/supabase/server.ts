import 'server-only'
import { createServerClient as createClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/db'
import { supabasePublishableKey, supabaseUrl } from './env'

// 요청마다 새로 만든다(서버 컴포넌트, Server Action, Route Handler).
export async function createServerClient() {
  const cookieStore = await cookies()
  return createClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 세션 갱신은 proxy.ts가 맡는다.
        }
      },
    },
  })
}

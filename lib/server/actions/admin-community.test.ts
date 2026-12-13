import { describe, expect, it, vi } from 'vitest'

// 일반 사용자 세션: 로그인은 됐지만 is_admin = false
const rpc = vi.fn(async (name: string) => ({ data: name === 'is_admin' ? false : true, error: null }))
const from = vi.fn()
vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => ({ auth: { getClaims: async () => ({ data: { claims: { sub: 'u1' } } }) }, rpc, from }),
}))

import { adminSetPostHidden } from './admin-community'

describe('운영자 동작 권한', () => {
  it('일반 사용자 세션이면 FORBIDDEN이고 숨기기 RPC·테이블을 건드리지 않는다', async () => {
    const r = await adminSetPostHidden('11111111-1111-4111-8111-111111111111', true)
    expect(r).toMatchObject({ ok: false, code: 'FORBIDDEN' })
    expect(rpc).toHaveBeenCalledWith('is_admin')
    expect(rpc).not.toHaveBeenCalledWith('admin_set_post_hidden', expect.anything())
    expect(from).not.toHaveBeenCalled()
  })
})

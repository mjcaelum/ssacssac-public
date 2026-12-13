import { beforeEach, describe, expect, it, vi } from 'vitest'

// QA FM X1: 계정 삭제가 실패하면 되돌릴 수 없는 사진 삭제가 먼저 일어나면 안 된다
const { calls, deleteUser, removeAllUserFiles } = vi.hoisted(() => ({
  calls: [] as string[],
  deleteUser: vi.fn(),
  removeAllUserFiles: vi.fn(),
}))
vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createServerClient: vi.fn() }))
vi.mock('../queries/regions', () => ({ searchRegions: vi.fn() }))
vi.mock('../storage', () => ({ BUCKET: 'images', removeFiles: vi.fn(), removeOwnFiles: vi.fn(), removeAllUserFiles }))
vi.mock('../session', () => ({
  imageUrl: vi.fn(),
  isAdmin: async () => false,
  userIdOf: vi.fn(),
  userSession: async () => ({
    uid: 'u1',
    supabase: {
      rpc: async () => ({ data: false, error: null }),
      auth: { signOut: async () => { calls.push('signOut') } },
    },
  }),
}))
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: () => ({ select: () => ({ eq: async () => ({ data: [] }) }) }), // 내가 모임장인 모임 없음
    auth: { admin: { deleteUser } },
    storage: { from: () => ({ remove: vi.fn() }) },
  }),
}))

import { deleteAccount } from './account'

beforeEach(() => {
  calls.length = 0
  deleteUser.mockReset().mockImplementation(async () => { calls.push('deleteUser'); return { error: null } })
  removeAllUserFiles.mockReset().mockImplementation(async () => { calls.push('removeFiles'); return 0 })
})

describe('deleteAccount 순서', () => {
  it('세션 끊기 → 계정 삭제 → 사진 삭제 순서다', async () => {
    expect(await deleteAccount()).toEqual({ ok: true })
    expect(calls).toEqual(['signOut', 'deleteUser', 'removeFiles'])
  })

  it('계정 삭제가 실패하면 사진을 지우지 않고 오류를 낸다', async () => {
    deleteUser.mockImplementation(async () => ({ error: { message: 'Database error deleting user' } }))
    await expect(deleteAccount()).rejects.toThrow('deleteAccount')
    expect(removeAllUserFiles).not.toHaveBeenCalled()
  })

  it('계정을 지운 뒤 사진 삭제가 실패해도 탈퇴는 성공이다', async () => {
    removeAllUserFiles.mockImplementation(async () => { throw new Error('list posts: boom') })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await deleteAccount()).toEqual({ ok: true })
  })
})

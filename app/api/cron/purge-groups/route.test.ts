import { beforeEach, describe, expect, it, vi } from 'vitest'

const remove = vi.fn()
const rpc = vi.fn()
vi.mock('server-only', () => ({})) // route가 lib/server/storage.ts의 BUCKET을 쓴다
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ rpc, storage: { from: () => ({ remove }) } }),
}))

import { GET } from './route'

const req = (auth?: string) => new Request('http://x/api/cron/purge-groups', { headers: auth ? { authorization: auth } : {} })

/** rpc('closed_groups_due') → due, rpc('purge_closed_group') → 성공 */
function mockRpc(due: { group_id: string; paths: (string | null)[] }[]) {
  rpc.mockImplementation(async (name: string) => (name === 'closed_groups_due' ? { data: due, error: null } : { data: true, error: null }))
}

describe('purge-groups cron', () => {
  beforeEach(() => {
    process.env.CRON_SECRET = 's'
    rpc.mockReset()
    remove.mockReset()
  })

  it('인증 없으면 401, DB를 부르지 않는다', async () => {
    expect((await GET(req())).status).toBe(401)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('CRON_SECRET이 없으면 500(인증 헤더와 관계없이), DB를 부르지 않는다', async () => {
    delete process.env.CRON_SECRET
    const res = await GET(req('Bearer s'))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: '환경 변수 CRON_SECRET이 없습니다.' })
    expect(rpc).not.toHaveBeenCalled()
  })

  it('파일을 중복·null 없이 먼저 지우고, 그 다음 모임 행을 지운다', async () => {
    mockRpc([{ group_id: 'g1', paths: ['a', 'a', null, 'b'] }])
    remove.mockResolvedValue({ data: [{}, {}], error: null })
    const res = await GET(req('Bearer s'))
    expect(remove).toHaveBeenCalledWith(['a', 'b'])
    expect(rpc).toHaveBeenLastCalledWith('purge_closed_group', { gid: 'g1' })
    expect(await res.json()).toEqual({ groups: 1, purged: 1, failed: 0, removed: 2 })
  })

  it('파일 삭제가 실패한 모임은 행을 지우지 않는다(다음 실행이 다시 경로를 얻는다)', async () => {
    mockRpc([
      { group_id: 'g1', paths: ['a'] },
      { group_id: 'g2', paths: ['b'] },
    ])
    remove.mockResolvedValueOnce({ data: null, error: { message: 'x' } }).mockResolvedValueOnce({ data: [{}], error: null })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const body = await (await GET(req('Bearer s'))).json()
    expect(body).toEqual({ groups: 2, purged: 1, failed: 1, removed: 1 })
    expect(rpc).not.toHaveBeenCalledWith('purge_closed_group', { gid: 'g1' })
    expect(rpc).toHaveBeenCalledWith('purge_closed_group', { gid: 'g2' })
  })

  it('사진이 없는 모임도 행을 지운다', async () => {
    mockRpc([{ group_id: 'g1', paths: [] }])
    expect((await (await GET(req('Bearer s'))).json()).purged).toBe(1)
    expect(remove).not.toHaveBeenCalled()
  })
})

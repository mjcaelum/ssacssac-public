import { beforeEach, describe, expect, it, vi } from 'vitest'

// createPost·updatePost의 식물 결정(내 식물 / 직접 입력 / 없는 종류)을 고정한다. supabase는 표마다 정해 둔 답을 주는 가짜.
type Call = { table: string; ops: [string, unknown[]][] }
let calls: Call[] = []
const db = {
  plants: {} as Record<string, { id: string; nickname: string; custom_species: string | null; plant_species: { name: string } | null }>,
  species: {} as Record<string, { name: string }>,
  plantCount: 0,
  oldPost: null as { plant_id: string | null; plant_name: string; photo_paths: string[] } | null,
  firstMission: [] as unknown[], // profiles.first_mission을 읽을 때마다 앞에서 하나씩(비면 {})
}
const has = (c: Call, op: string) => c.ops.some(([k]) => k === op)
const arg = (c: Call, op: string) => c.ops.find(([k]) => k === op)?.[1]
function respond(c: Call): unknown {
  const eqId = c.ops.find(([k, a]) => k === 'eq' && a[0] === 'id')?.[1][1] as string | undefined
  if (c.table === 'plants' && (arg(c, 'select')?.[1] as { count?: string } | undefined)?.count) return { count: db.plantCount }
  if (c.table === 'plants') return { data: (eqId && db.plants[eqId]) || null }
  if (c.table === 'plant_species') return { data: (eqId && db.species[eqId]) || null }
  if (c.table === 'posts' && has(c, 'insert')) return { data: { id: 'new-post' }, error: null }
  if (c.table === 'posts' && has(c, 'update')) return { data: [{ id: eqId }], error: null }
  if (c.table === 'posts') return { data: db.oldPost }
  if (c.table === 'profiles') return { data: { first_mission: db.firstMission.shift() ?? {} } }
  throw new Error(`unexpected ${c.table}`)
}
function from(table: string) {
  const call: Call = { table, ops: [] }
  calls.push(call)
  const b: object = new Proxy(
    {},
    {
      get(_, k: string) {
        if (k === 'then') return (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(respond(call)).then(ok, ko)
        return (...a: unknown[]) => {
          call.ops.push([k, a])
          return k === 'maybeSingle' || k === 'single' ? Promise.resolve(respond(call)) : b
        }
      },
    },
  )
  return b
}

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('../storage', () => ({ removeOwnFiles: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => ({ auth: { getClaims: async () => ({ data: { claims: { sub: 'u1' } } }) }, from }),
}))

import { createPost, updatePost } from './posts'

const PLANT = '11111111-1111-4111-8111-111111111111'
const SPECIES = '22222222-2222-4222-8222-222222222222'
const POST = '33333333-3333-4333-8333-333333333333'
const base = { photoPaths: ['users/u1/posts/a.jpg'], body: '새싹', isPrivate: false }
const inserted = () => arg(calls.find((c) => c.table === 'posts' && has(c, 'insert'))!, 'insert')?.[0]
const patched = () => arg(calls.find((c) => c.table === 'posts' && has(c, 'update'))!, 'update')?.[0]

beforeEach(() => {
  calls = []
  db.plants = { [PLANT]: { id: PLANT, nickname: '초록이', custom_species: null, plant_species: { name: '바질' } } }
  db.species = { [SPECIES]: { name: '방울토마토' } }
  db.plantCount = 3
  db.oldPost = { plant_id: null, plant_name: '애플민트', photo_paths: ['users/u1/posts/a.jpg'] }
  db.firstMission = []
})

describe('createPost 식물 결정', () => {
  it('내 식물: 별명·종류 이름 스냅숏, 추가 제안 없음', async () => {
    expect(await createPost({ ...base, plant: { kind: 'mine', plantId: PLANT } })).toEqual({ ok: true, id: 'new-post', suggestAddPlant: null })
    expect(inserted()).toMatchObject({ plant_id: PLANT, plant_name: '초록이', species_label: '바질' })
  })
  it('첫 기록 미션: 전에 미완료·뒤에 완료면 missionDone, 이미 완료였으면 없음', async () => {
    db.firstMission = [{}, { completed: { firstRecord: true } }]
    expect(await createPost({ ...base, plant: { kind: 'mine', plantId: PLANT } })).toMatchObject({ ok: true, missionDone: 'firstRecord' })
    db.firstMission = [{ completed: { firstRecord: true } }]
    expect((await createPost({ ...base, plant: { kind: 'mine', plantId: PLANT } })) as object).not.toHaveProperty('missionDone', 'firstRecord')
  })
  it('내 식물이 아니면(없거나 RLS) NOT_FOUND, 글을 쓰지 않는다', async () => {
    db.plants = {}
    expect(await createPost({ ...base, plant: { kind: 'mine', plantId: PLANT } })).toMatchObject({ ok: false, code: 'NOT_FOUND' })
    expect(calls.some((c) => c.table === 'posts')).toBe(false)
  })
  it('직접 입력 + 목록 종류: 종류 이름을 쓰고 "내 식물로 추가할까요?"', async () => {
    const r = await createPost({ ...base, plant: { kind: 'other', speciesId: SPECIES, name: '토마토' } })
    expect(r).toEqual({ ok: true, id: 'new-post', suggestAddPlant: { speciesId: SPECIES, name: '방울토마토' } })
    expect(inserted()).toMatchObject({ plant_id: null, plant_name: '방울토마토', species_label: '방울토마토' })
  })
  it('직접 입력 + 없는 종류: INVALID_INPUT', async () => {
    db.species = {}
    expect(await createPost({ ...base, plant: { kind: 'other', speciesId: SPECIES, name: '토마토' } })).toMatchObject({
      ok: false,
      code: 'INVALID_INPUT',
    })
  })
  it('직접 입력 이름, 식물이 이미 10개면 추가 제안 없음', async () => {
    db.plantCount = 10
    const r = await createPost({ ...base, plant: { kind: 'other', speciesId: null, name: '애플민트' } })
    expect(r).toEqual({ ok: true, id: 'new-post', suggestAddPlant: null })
    expect(inserted()).toMatchObject({ plant_id: null, plant_name: '애플민트', species_label: '애플민트' })
  })
})

describe('updatePost 식물 결정', () => {
  it('내 식물로 바꾸면 새 식물 스냅숏, seed_season_id는 보내지 않는다(트리거가 정함)', async () => {
    expect(await updatePost(POST, { ...base, plant: { kind: 'mine', plantId: PLANT } })).toEqual({ ok: true })
    const p = patched() as Record<string, unknown>
    expect(p).toMatchObject({ plant_id: PLANT, plant_name: '초록이', species_label: '바질' })
    expect('seed_season_id' in p).toBe(false)
  })
  it('직접 입력으로 바꾸면 plant_id·seed_season_id null', async () => {
    db.oldPost = { plant_id: PLANT, plant_name: '초록이', photo_paths: ['users/u1/posts/a.jpg'] }
    expect(await updatePost(POST, { ...base, plant: { kind: 'other', speciesId: SPECIES, name: 'x' } })).toEqual({ ok: true })
    expect(patched()).toMatchObject({ plant_id: null, plant_name: '방울토마토', species_label: '방울토마토', seed_season_id: null })
  })
  it('없는 내 식물 NOT_FOUND, 없는 종류 INVALID_INPUT', async () => {
    db.plants = {}
    db.species = {}
    expect(await updatePost(POST, { ...base, plant: { kind: 'mine', plantId: PLANT } })).toMatchObject({ code: 'NOT_FOUND' })
    expect(await updatePost(POST, { ...base, plant: { kind: 'other', speciesId: SPECIES, name: 'x' } })).toMatchObject({
      code: 'INVALID_INPUT',
    })
  })
  it('식물이 그대로면 식물을 다시 읽지 않고 이름 스냅숏도 두지 않는다', async () => {
    expect(await updatePost(POST, { ...base, plant: { kind: 'other', speciesId: null, name: '애플민트' } })).toEqual({ ok: true })
    expect(calls.some((c) => c.table === 'plants' || c.table === 'plant_species')).toBe(false)
    expect('plant_name' in (patched() as object)).toBe(false)
  })
})

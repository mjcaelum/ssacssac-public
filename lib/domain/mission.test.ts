import { describe, expect, it } from 'vitest'
import { toFirstMission } from './mission'
import { firstMissionPatchSchema } from './schemas'

describe('첫 미션 상태', () => {
  it('빈 jsonb·없는 키·불리언이 아닌 값은 false', () => {
    const none = { registerPlant: false, water: false, firstRecord: false, cheer: false }
    expect(toFirstMission({})).toEqual({ welcomeSeen: false, hidden: false, collapsed: false, celebrated: false, completed: none })
    expect(toFirstMission(null).completed).toEqual(none)
    expect(toFirstMission({ hidden: 'true', completed: { water: true, cheer: 1 } })).toMatchObject({
      hidden: false,
      completed: { ...none, water: true },
    })
  })
  it('patch는 네 값만, completed·빈 patch는 거절', () => {
    expect(firstMissionPatchSchema.safeParse({ celebrated: true, hidden: true }).success).toBe(true)
    expect(firstMissionPatchSchema.safeParse({ completed: { water: true } }).success).toBe(false)
    expect(firstMissionPatchSchema.safeParse({ hidden: true, completed: {} }).success).toBe(false)
    expect(firstMissionPatchSchema.safeParse({}).success).toBe(false)
    expect(firstMissionPatchSchema.safeParse({ hidden: 'yes' }).success).toBe(false)
  })
})

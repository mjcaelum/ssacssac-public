import type { FirstMissionState, MissionId } from '../../types/contracts' // 상대 경로: vitest에 @ 별칭이 없다

export const MISSION_IDS: readonly MissionId[] = ['registerPlant', 'water', 'firstRecord', 'cheer']

/** profiles.first_mission(jsonb) → FirstMissionState. 없는 키·불리언이 아닌 값은 false */
export function toFirstMission(raw: unknown): FirstMissionState {
  const o = isObject(raw) ? raw : {}
  const c = isObject(o.completed) ? o.completed : {}
  return {
    welcomeSeen: o.welcomeSeen === true,
    hidden: o.hidden === true,
    collapsed: o.collapsed === true,
    celebrated: o.celebrated === true,
    completed: Object.fromEntries(MISSION_IDS.map((id) => [id, c[id] === true])) as Record<MissionId, boolean>,
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

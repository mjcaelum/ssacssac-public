import type { Location, TempAlert } from '../../types/contracts'

export type { TempAlert }

type SpeciesTemps = { temp_min: number | null; temp_max: number | null; winter_min: number | null }
type TodayWeather = { tmin: number | null; tmax: number | null }

/**
 * 창가·베란다·실외 식물만. 추움 = 오늘 최저 < 겨울 최저(없으면 적정 하한),
 * 더움 = 오늘 최고 > 적정 상한. 둘 다면 추움만(05 Q7).
 */
export function tempAlert(location: Location, species: SpeciesTemps | null, weather: TodayWeather | null): TempAlert | null {
  if (location === 'indoor' || !species || !weather) return null
  const coldLimit = species.winter_min ?? species.temp_min
  if (coldLimit != null && weather.tmin != null && weather.tmin < coldLimit) {
    return { kind: 'cold', tmin: weather.tmin, limit: coldLimit }
  }
  if (species.temp_max != null && weather.tmax != null && weather.tmax > species.temp_max) {
    return { kind: 'hot', tmax: weather.tmax, limit: species.temp_max }
  }
  return null
}

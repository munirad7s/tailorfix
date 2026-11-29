export type LngLat = { lat: number; lon: number }
export type TravelMode = 'walk' | 'bike' | 'tram'
export type Travel = { mode: TravelMode; minutes: number; km: number }

const WALK_KMH = 4.8
const TRAM_KMH = 18
const DETOUR = 1.3
const MAX_WALK_MINUTES = 25

export function distanceKm(a: LngLat, b: LngLat): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export function estimateTravel(from: LngLat, to: LngLat): Travel {
  const km = distanceKm(from, to)
  const walkMinutes = Math.max(1, Math.round(((km * DETOUR) / WALK_KMH) * 60))
  if (walkMinutes <= MAX_WALK_MINUTES) return { mode: 'walk', minutes: walkMinutes, km }
  const tramMinutes = Math.round(((km * DETOUR) / TRAM_KMH) * 60 + 8)
  return { mode: 'tram', minutes: tramMinutes, km }
}

export const HOME: LngLat & { label: string } = {
  lat: 49.4423,
  lon: 11.0839,
  label: 'Wölckernstraße 18, 90459 Nürnberg',
}

import type { LngLat } from './geo'

export type Route = { coordinates: Array<[number, number]>; minutes: number; km: number }

const cache = new Map<string, Promise<Route | null>>()
const PROFILE = { walk: 'routed-foot', bike: 'routed-bike' } as const

export function fetchRoute(from: LngLat, to: LngLat, mode: 'walk' | 'bike' = 'walk'): Promise<Route | null> {
  const key = `${mode}:${from.lon.toFixed(5)},${from.lat.toFixed(5)};${to.lon.toFixed(5)},${to.lat.toFixed(5)}`
  const cached = cache.get(key)
  if (cached) return cached
  const url = `https://routing.openstreetmap.de/${PROFILE[mode]}/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`
  const request = fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .then((json) => {
      const route = json?.routes?.[0]
      if (!route) return null
      return {
        coordinates: route.geometry.coordinates as Array<[number, number]>,
        minutes: Math.round(route.duration / 60),
        km: route.distance / 1000,
      }
    })
    .catch(() => null)
  cache.set(key, request)
  return request
}

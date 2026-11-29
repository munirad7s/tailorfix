import { places, sessions, tailorOffer, type Place, type TailorOffer } from '../data/places'
import { estimateTravel, type LngLat } from './geo'

export function tailorOffers(origin: LngLat, now: Date): Array<TailorOffer & { travel: ReturnType<typeof estimateTravel> }> {
  return places
    .filter((p) => p.kind === 'tailor')
    .map((p) => ({ ...tailorOffer(p, now), travel: estimateTravel(origin, p) }))
}

export function fastestTailor(origin: LngLat, now: Date) {
  const offers = tailorOffers(origin, now).filter((o) => o.readyBy && o.travel.mode === 'walk')
  offers.sort((a, b) => a.readyBy!.getTime() - b.readyBy!.getTime() || a.travel.minutes - b.travel.minutes)
  return offers[0] ?? null
}

export function diyPlaces(kind: 'repair' | 'class'): Place[] {
  return places.filter((p) => (kind === 'repair' ? p.kind === 'repair' || p.kind === 'workshop' : p.kind === 'class'))
}

export function nextSession(kind: 'repair' | 'class', now: Date) {
  return diyPlaces(kind)
    .map((p) => sessions(p, now)[0])
    .filter(Boolean)
    .sort((a, b) => a.start.getTime() - b.start.getTime())[0]
}

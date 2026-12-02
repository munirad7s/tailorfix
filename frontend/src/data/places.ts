import raw from './places.json'
import { weekHours, isOpenAt, type WeekHours } from '../lib/hours'
import { seededBetween, seededRandom } from '../lib/rng'
import { addDays, startOfDay } from '../lib/format'

export type PlaceKind = 'tailor' | 'repair' | 'workshop' | 'class'

type Rule =
  | { type: 'weekly'; days: number[]; start: string; end: string; until?: string }
  | { type: 'monthly'; nth: number; day: number; start: string; end: string; months?: number[] }
  | { type: 'dates'; dates: string[]; start: string; end: string }
  | { type: 'biweekly'; day: number; anchor: string; start: string; end: string }

export type Place = {
  id: string
  kind: PlaceKind
  name: string
  city: string
  address: string
  lat: number
  lon: number
  hours?: string | null
  phone?: string | null
  website?: string | null
  rules?: Rule[]
  price?: { en: string; de: string }
  priceEur?: number | null
  access?: 'walkIn' | 'register'
  closed?: Array<[string, string]>
}

export const places = raw as Place[]

export function placeById(id: string): Place | undefined {
  return places.find((p) => p.id === id)
}

export function tailorPriceFactor(place: Place): number {
  return Math.round(seededBetween(`${place.id}:price`, 0.85, 1.2) * 20) / 20
}

export function tailorTurnaroundDays(place: Place): number {
  return Math.round(seededBetween(`${place.id}:turnaround`, 1, 8))
}

export type Slot = { start: Date; free: boolean }

const SLOT_MINUTES = 30

export function tailorHours(place: Place): WeekHours {
  return weekHours(place.hours)
}

export function tailorSlots(place: Place, now: Date, days = 10): Slot[] {
  const hours = tailorHours(place)
  const busy = seededBetween(`${place.id}:busy`, 0.45, 0.85)
  const earliest = new Date(now.getTime() + 60 * 60 * 1000)
  const slots: Slot[] = []
  for (let d = 0; d < days; d++) {
    const day = addDays(startOfDay(now), d)
    for (const [from, to] of hours[day.getDay()]) {
      for (let m = from; m + SLOT_MINUTES <= to; m += SLOT_MINUTES) {
        const start = new Date(day.getTime() + m * 60 * 1000)
        if (start < earliest) continue
        const roll = seededRandom(`${place.id}:${start.toISOString()}`)()
        slots.push({ start, free: roll > busy })
      }
    }
  }
  return slots
}

export function addWorkingDays(date: Date, days: number): Date {
  let result = startOfDay(date)
  let added = 0
  while (added < days) {
    result = addDays(result, 1)
    if (result.getDay() !== 0) added++
  }
  return result
}

export type TailorOffer = {
  place: Place
  nextSlot: Date | null
  readyBy: Date | null
  openNow: boolean
  factor: number
}

export function readyDate(place: Place, from: Date): Date {
  const hours = tailorHours(place)
  let day = addWorkingDays(from, tailorTurnaroundDays(place))
  for (let i = 0; i < 7 && hours[day.getDay()].length === 0; i++) day = addDays(day, 1)
  return day
}

export function tailorOffer(place: Place, now: Date): TailorOffer {
  const next = tailorSlots(place, now).find((s) => s.free)?.start ?? null
  return {
    place,
    nextSlot: next,
    readyBy: next ? readyDate(place, next) : null,
    openNow: isOpenAt(tailorHours(place), now),
    factor: tailorPriceFactor(place),
  }
}

export type Session = { start: Date; end: Date; seatsLeft: number | null }

export function isWalkIn(place: Place): boolean {
  return place.access === 'walkIn'
}

function isClosed(place: Place, day: Date): boolean {
  return (place.closed ?? []).some(([from, to]) => day >= parseDay(from) && day <= parseDay(to))
}

function atTime(day: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number)
  const d = new Date(day)
  d.setHours(h, m, 0, 0)
  return d
}

function nthWeekdayOfMonth(year: number, month: number, weekday: number, nth: number): Date {
  const first = new Date(year, month, 1)
  const offset = (weekday - first.getDay() + 7) % 7
  return new Date(year, month, 1 + offset + (nth - 1) * 7)
}

function parseDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function sessions(place: Place, now: Date, horizonDays = 75): Session[] {
  const out: Array<{ start: Date; end: Date }> = []
  const today = startOfDay(now)
  const horizon = addDays(today, horizonDays)
  for (const rule of place.rules ?? []) {
    if (rule.type === 'dates') {
      for (const iso of rule.dates) {
        const day = parseDay(iso)
        out.push({ start: atTime(day, rule.start), end: atTime(day, rule.end) })
      }
    } else if (rule.type === 'weekly' || rule.type === 'biweekly') {
      const until = rule.type === 'weekly' && rule.until ? parseDay(rule.until) : horizon
      const days = rule.type === 'weekly' ? rule.days : [rule.day]
      for (let d = today; d <= horizon && d <= until; d = addDays(d, 1)) {
        if (!days.includes(d.getDay())) continue
        if (rule.type === 'biweekly') {
          const weeks = Math.round((d.getTime() - parseDay(rule.anchor).getTime()) / (7 * 86400000))
          if (weeks % 2 !== 0) continue
        }
        out.push({ start: atTime(d, rule.start), end: atTime(d, rule.end) })
      }
    } else if (rule.type === 'monthly') {
      for (let i = 0; i < 4; i++) {
        const month = new Date(today.getFullYear(), today.getMonth() + i, 1)
        if (rule.months && !rule.months.includes(month.getMonth() + 1)) continue
        const day = nthWeekdayOfMonth(month.getFullYear(), month.getMonth(), rule.day, rule.nth)
        out.push({ start: atTime(day, rule.start), end: atTime(day, rule.end) })
      }
    }
  }
  return out
    .filter((s) => s.start > now && s.start <= horizon && !isClosed(place, startOfDay(s.start)))
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, 8)
    .map((s) => ({
      ...s,
      seatsLeft: place.kind === 'class' ? Math.max(2, Math.round(seededBetween(`${place.id}:${s.start.toISOString()}`, 0, 7))) : null,
    }))
}

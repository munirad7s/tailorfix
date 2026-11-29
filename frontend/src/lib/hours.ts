export type DayRanges = Array<[number, number]>
export type WeekHours = DayRanges[]

const DAY_CODES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const DEFAULT_HOURS = 'Mo-Fr 09:00-18:00; Sa 10:00-14:00'

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function expandDays(spec: string): number[] {
  const days: number[] = []
  for (const part of spec.split(',')) {
    const [from, to] = part.trim().split('-')
    const start = DAY_CODES.indexOf(from)
    if (start < 0) continue
    if (!to) {
      days.push(start)
      continue
    }
    const end = DAY_CODES.indexOf(to)
    if (end < 0) continue
    for (let d = start; ; d = (d + 1) % 7) {
      days.push(d)
      if (d === end) break
    }
  }
  return days
}

function parse(raw: string): WeekHours | null {
  const week: WeekHours = Array.from({ length: 7 }, () => [])
  let matched = false
  for (const rule of raw.split(/;|(?<=\d),\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)\b)/).filter(Boolean)) {
    const match = rule.trim().match(/^([A-Za-z,\- ]+?)\s+(off|closed|[\d:,\- ]+)$/)
    if (!match) continue
    const days = expandDays(match[1].replace(/\s/g, '').replace(/,?PH/, ''))
    if (match[2] === 'off' || match[2] === 'closed') {
      for (const d of days) week[d] = []
      continue
    }
    const ranges = match[2]
      .split(',')
      .map((r) => r.trim().split('-'))
      .filter((r) => r.length === 2)
      .map(([a, b]) => [toMinutes(a), toMinutes(b)] as [number, number])
    for (const d of days) week[d] = [...week[d], ...ranges]
    matched = matched || ranges.length > 0
  }
  return matched ? week : null
}

export function weekHours(raw: string | null | undefined): WeekHours {
  return (raw && parse(raw)) || parse(DEFAULT_HOURS)!
}

export function isOpenAt(hours: WeekHours, date: Date): boolean {
  const minutes = date.getHours() * 60 + date.getMinutes()
  return hours[date.getDay()].some(([a, b]) => minutes >= a && minutes < b)
}

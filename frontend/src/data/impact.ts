export const CO2_KG_PER_FIX = 1.2
export const MINUTES_PER_FIX = 40

export type Equivalent = {
  id: 'phone' | 'car' | 'coffee' | 'shower'
  gramsPerUnit: number
  digits: number
  unit: { en: string; de: string }
}

export const equivalents: Equivalent[] = [
  { id: 'phone', gramsPerUnit: 8, digits: 0, unit: { en: 'phone charges', de: 'Handy-Ladungen' } },
  { id: 'car', gramsPerUnit: 231, digits: 1, unit: { en: 'km by car', de: 'km mit dem Auto' } },
  { id: 'coffee', gramsPerUnit: 95, digits: 0, unit: { en: 'cups of coffee', de: 'Tassen Kaffee' } },
  { id: 'shower', gramsPerUnit: 100, digits: 0, unit: { en: 'minutes of showering', de: 'Minuten Duschen' } },
]

export function impactFor(fixes: number) {
  return {
    co2Kg: fixes * CO2_KG_PER_FIX,
    minutes: fixes * MINUTES_PER_FIX,
    clothes: fixes,
  }
}

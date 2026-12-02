import type { Category } from './catalog'

export type Alteration = {
  id: string
  label: { en: string; de: string }
  price: number
  guide: string
}

const A = (id: string, en: string, de: string, price: number, guide: string): Alteration => ({
  id,
  label: { en, de },
  price,
  guide,
})

export const alterationsByCategory: Record<Category, Alteration[]> = {
  jeans: [
    A('shorten', 'Shorten', 'Kürzen', 15, 'jeans_shorten'),
    A('waist', 'Take in waist', 'Bund enger', 18, 'waist_take_in'),
    A('taper', 'Narrow the legs', 'Beine schmaler', 20, 'legs_taper'),
  ],
  trousers: [
    A('shorten', 'Shorten', 'Kürzen', 14, 'trousers_shorten'),
    A('waist', 'Take in waist', 'Bund enger', 18, 'waist_take_in'),
    A('taper', 'Narrow the legs', 'Beine schmaler', 18, 'legs_taper'),
  ],
  dress: [
    A('shorten', 'Shorten', 'Kürzen', 22, 'dress_shorten'),
    A('waist', 'Take in at the waist', 'Taille enger', 20, 'dress_waist'),
    A('straps', 'Shorten straps', 'Träger kürzen', 15, 'straps_shorten'),
  ],
  blazer: [
    A('sleeves', 'Shorten sleeves', 'Ärmel kürzen', 35, 'sleeves_shorten'),
    A('sides', 'Take in at the sides', 'Seiten enger', 29, 'sides_take_in'),
    A('button', 'Move a button', 'Knopf versetzen', 4, 'button_move'),
  ],
  coat: [
    A('sleeves', 'Shorten sleeves', 'Ärmel kürzen', 30, 'sleeves_shorten'),
    A('sides', 'Take in at the sides', 'Seiten enger', 34, 'sides_take_in'),
    A('button', 'Move a button', 'Knopf versetzen', 4, 'button_move'),
  ],
  shoes: [],
}

export const ZALANDO_COVERS = 20

export function alterationTotal(category: Category, ids: string[], factor = 1): number {
  return alterationsByCategory[category]
    .filter((a) => ids.includes(a.id))
    .reduce((sum, a) => sum + Math.round(a.price * factor), 0)
}

export function split(total: number) {
  const covered = Math.min(total, ZALANDO_COVERS)
  return { total, covered, youPay: Math.max(0, total - covered) }
}

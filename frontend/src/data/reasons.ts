export type Reason = {
  id: string
  label: { en: string; de: string }
  fixable: boolean
}

// Wording and order as in Zalando's return-reason picker (captured 2026-11-29).
export const reasons: Reason[] = [
  { id: 'not_as_described', label: { en: 'The item isn’t as described', de: 'Artikel nicht wie beschrieben' }, fixable: false },
  { id: 'wrong_item', label: { en: 'I received the wrong item', de: 'Falscher Artikel geliefert' }, fixable: false },
  { id: 'dislike', label: { en: 'I don’t like this item', de: 'Gefällt mir nicht' }, fixable: false },
  { id: 'too_big', label: { en: 'Item too big', de: 'Artikel zu groß' }, fixable: true },
  { id: 'damaged', label: { en: 'The item is damaged', de: 'Der Artikel ist defekt' }, fixable: false },
  { id: 'too_late', label: { en: 'The item arrived too late', de: 'Die Lieferung war zu spät' }, fixable: false },
  { id: 'too_small', label: { en: 'The item is too small', de: 'Der Artikel ist zu klein' }, fixable: false },
  { id: 'too_expensive', label: { en: 'The item is too expensive', de: 'Der Artikel ist zu teuer' }, fixable: false },
  { id: 'no_details', label: { en: 'No details', de: 'Keine Angabe' }, fixable: false },
]

export function reasonById(id: string | undefined): Reason | undefined {
  return reasons.find((r) => r.id === id)
}

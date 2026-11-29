import type { Category } from '../../data/catalog'

const TROUSERS = 'M15 6h18l2.5 36H27l-3-23-3 23h-8.5L15 6Z'
const DRESS = 'M19 9l-1.5 9L11 42h26l-6.5-24L29 9M19 9c1.5 2 3 3 5 3s3.5-1 5-3M19 9V4m10 5V4'
const JACKET =
  'M17 6l-7 4-4 26h6l2-14v20h20V22l2 14h6l-4-26-7-4M17 6l7 12 7-12M24 18v24'

const garment: Record<Category, string> = {
  jeans: TROUSERS,
  trousers: TROUSERS,
  dress: DRESS,
  blazer: JACKET,
  coat: JACKET,
  shoes: '',
}

const accents: Record<string, Record<string, string>> = {
  trousers: {
    shorten: 'M12 37h24M20 31v-5m-2 2 2-2 2 2M28 31v-5m-2 2 2-2 2 2',
    waist: 'M7 9h5m-2-2 2 2-2 2M41 9h-5m2-2-2 2 2 2',
    taper: 'M8 34h4m-1.5-1.5L12 34l-1.5 1.5M40 34h-4m1.5-1.5L36 34l1.5 1.5',
  },
  dress: {
    shorten: 'M12 36h24M20 31v-5m-2 2 2-2 2 2M28 31v-5m-2 2 2-2 2 2',
    waist: 'M8 18h6m-2-2 2 2-2 2M40 18h-6m2-2-2 2 2 2',
    straps: 'M15 8V3m-2 2 2-2 2 2M33 8V3m-2 2 2-2 2 2',
  },
  jacket: {
    sleeves: 'M5 31h8M35 31h8M8 27v-4m-1.5 1.5L8 23l1.5 1.5M40 27v-4m-1.5 1.5L40 23l1.5 1.5',
    sides: 'M9 30h4m-1.5-1.5L13 30l-1.5 1.5M39 30h-4m1.5-1.5L35 30l1.5 1.5',
    button: 'M27 28a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0Zm-4 0h-4m1.5-1.5L19 28l1.5 1.5',
  },
}

function familyOf(category: Category) {
  if (category === 'dress') return 'dress'
  if (category === 'blazer' || category === 'coat') return 'jacket'
  return 'trousers'
}

export function AlterationGlyph({ category, id }: { category: Category; id: string }) {
  const accent = accents[familyOf(category)]?.[id] ?? ''
  return (
    <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true" className="glyph">
      <path d={garment[category]} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" className="glyph__garment" />
      <path d={accent} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="glyph__accent" />
    </svg>
  )
}

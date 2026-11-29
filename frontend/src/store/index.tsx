import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PlaceKind } from '../data/places'

export type FixMethod = PlaceKind | 'video'

export type Booking = {
  id: string
  itemId: string
  method: FixMethod
  placeId?: string
  start?: string
  end?: string
  readyBy?: string
  alterations: string[]
  total: number
  covered: number
  voucher: string
  createdAt: string
}

export type ReturnEntry = {
  id: string
  orderId: string
  itemIds: string[]
  reasons: Record<string, string>
  method: 'qr' | 'label'
  carrier: string
  createdAt: string
}

export type ItemState =
  | { status: 'delivered' }
  | { status: 'fixing'; bookingId: string }
  | { status: 'fixed'; bookingId?: string }
  | { status: 'returning'; returnId: string }

type Persisted = {
  items: Record<string, ItemState>
  bookings: Booking[]
  returns: ReturnEntry[]
  fixes: number
}

const STATE_KEY = 'tfx-state-v1'
const NUDGE_KEY = 'tfx-nudge'

const SEED: Persisted = {
  items: { trousers: { status: 'fixed' }, coat: { status: 'fixed' } },
  bookings: [],
  returns: [],
  fixes: 2,
}

function load(): Persisted {
  const params = new URLSearchParams(window.location.search)
  if (params.has('reset')) localStorage.removeItem(STATE_KEY)
  try {
    const raw = localStorage.getItem(STATE_KEY)
    return raw ? { ...SEED, ...JSON.parse(raw) } : SEED
  } catch {
    return SEED
  }
}

function initialNudge(): 'strong' | 'soft' {
  const param = new URLSearchParams(window.location.search).get('nudge')
  if (param === 'soft' || param === 'strong') sessionStorage.setItem(NUDGE_KEY, param)
  return sessionStorage.getItem(NUDGE_KEY) === 'soft' ? 'soft' : 'strong'
}

function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

function voucherCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const part = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
  return `ZFX-${part()}-${part()}`
}

type Store = Persisted & {
  nudge: 'strong' | 'soft'
  itemState: (id: string) => ItemState
  book: (booking: Omit<Booking, 'id' | 'voucher' | 'createdAt'>) => Booking
  completeDiy: (itemId: string, alterations: string[]) => Booking
  registerReturn: (entry: Omit<ReturnEntry, 'id' | 'createdAt'>) => ReturnEntry
  bookingById: (id: string) => Booking | undefined
  returnById: (id: string) => ReturnEntry | undefined
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load)
  const [nudge] = useState(initialNudge)

  useEffect(() => {
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
  }, [state])

  const book = useCallback<Store['book']>((input) => {
    const booking: Booking = { ...input, id: newId('b'), voucher: voucherCode(), createdAt: new Date().toISOString() }
    setState((s) => ({
      ...s,
      bookings: [...s.bookings, booking],
      items: { ...s.items, [booking.itemId]: { status: 'fixing', bookingId: booking.id } },
      fixes: s.fixes + (s.items[booking.itemId]?.status === 'fixing' ? 0 : 1),
    }))
    return booking
  }, [])

  const completeDiy = useCallback<Store['completeDiy']>((itemId, alterations) => {
    const booking: Booking = {
      id: newId('b'),
      itemId,
      method: 'video',
      alterations,
      total: 0,
      covered: 0,
      voucher: voucherCode(),
      createdAt: new Date().toISOString(),
    }
    setState((s) => ({
      ...s,
      bookings: [...s.bookings, booking],
      items: { ...s.items, [itemId]: { status: 'fixed', bookingId: booking.id } },
      fixes: s.fixes + (s.items[itemId]?.status === 'fixing' || s.items[itemId]?.status === 'fixed' ? 0 : 1),
    }))
    return booking
  }, [])

  const registerReturn = useCallback<Store['registerReturn']>((input) => {
    const entry: ReturnEntry = { ...input, id: newId('r'), createdAt: new Date().toISOString() }
    setState((s) => {
      const items = { ...s.items }
      for (const id of entry.itemIds) items[id] = { status: 'returning', returnId: entry.id }
      return { ...s, returns: [...s.returns, entry], items }
    })
    return entry
  }, [])

  const value = useMemo<Store>(
    () => ({
      ...state,
      nudge,
      itemState: (id) => state.items[id] ?? { status: 'delivered' },
      book,
      completeDiy,
      registerReturn,
      bookingById: (id) => state.bookings.find((b) => b.id === id),
      returnById: (id) => state.returns.find((r) => r.id === id),
    }),
    [state, nudge, book, completeDiy, registerReturn],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore outside provider')
  return ctx
}

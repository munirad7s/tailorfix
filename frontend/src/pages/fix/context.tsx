import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { HOME, distanceKm, type LngLat } from '../../lib/geo'
import { orderById, orderDates, type Item } from '../../data/catalog'
import type { useStore } from '../../store'

export function fixGuard(store: ReturnType<typeof useStore>, item: Item, now: Date): string | null {
  const state = store.itemState(item.id)
  if (state.status === 'fixing') return `/fix/${item.id}/done/${state.bookingId}`
  const order = orderById(item.orderId)
  if (state.status !== 'delivered' || !order || !orderDates(order, now).returnOpen) return `/myaccount/orders/${item.orderId}`
  return null
}

export function diyGuard(store: ReturnType<typeof useStore>, item: Item, now: Date): string | null {
  const state = store.itemState(item.id)
  if (state.status === 'fixing' && store.bookingById(state.bookingId)?.method !== 'tailor') return null
  return fixGuard(store, item, now)
}

type FixState = {
  alterations: Record<string, string[]>
  setAlterations: (itemId: string, ids: string[]) => void
  origin: LngLat & { label?: string; live?: boolean }
  locate: () => Promise<boolean>
  locating: boolean
}

const KEY = 'tfx-fix'
const FixContext = createContext<FixState | null>(null)

function load(): Record<string, string[]> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

export function FixProvider({ children }: { children: ReactNode }) {
  const [alterations, setAll] = useState<Record<string, string[]>>(load)
  const [origin, setOrigin] = useState<FixState['origin']>(HOME)
  const [locating, setLocating] = useState(false)

  const setAlterations = useCallback((itemId: string, ids: string[]) => {
    setAll((prev) => {
      const next = { ...prev, [itemId]: ids }
      sessionStorage.setItem(KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const locate = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        if (!navigator.geolocation) return resolve(false)
        setLocating(true)
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLocating(false)
            const here = { lat: pos.coords.latitude, lon: pos.coords.longitude }
            if (distanceKm(here, HOME) > 60) return resolve(false)
            setOrigin({ ...here, live: true })
            resolve(true)
          },
          () => {
            setLocating(false)
            resolve(false)
          },
          { enableHighAccuracy: true, timeout: 8000 },
        )
      }),
    [],
  )

  const value = useMemo(() => ({ alterations, setAlterations, origin, locate, locating }), [alterations, setAlterations, origin, locate, locating])
  return <FixContext.Provider value={value}>{children}</FixContext.Provider>
}

export function useFix(): FixState {
  const ctx = useContext(FixContext)
  if (!ctx) throw new Error('useFix outside provider')
  return ctx
}

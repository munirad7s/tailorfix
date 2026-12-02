import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { useStore } from '../../store'
import type { StringKey } from '../../i18n/strings'
import { itemById } from '../../data/catalog'
import { alterationTotal, split } from '../../data/alterations'
import { sessions, type Place, type PlaceKind } from '../../data/places'
import { diyPlaces, tailorOffers } from '../../lib/offers'
import { estimateTravel, type Travel } from '../../lib/geo'
import { fetchRoute } from '../../lib/route'
import { money, relativeDay, shortDate, time } from '../../lib/format'
import { FlowBar } from '../../components/Layout'
import { MapView, type MapPoint } from '../../components/MapView'
import { Icon } from '../../components/Icon'
import { TravelLabel } from '../../components/Travel'
import { fixGuard, useFix } from './context'

type Mode = 'tailor' | 'repair' | 'class'

type Row = {
  place: Place
  travel: Travel
  primary: string
  secondary: string
  priceLabel: string
  free: boolean
  sortSoon: number
  openNow?: boolean
}

const TITLE: Record<Mode, StringKey> = { tailor: 'places.tailor', repair: 'places.repair', class: 'places.class' }
const KIND_LABEL: Record<PlaceKind, StringKey> = {
  tailor: 'places.tailor',
  repair: 'places.kind.repair',
  workshop: 'places.kind.workshop',
  class: 'places.kind.class',
}

export function FixPlaces({ mode }: { mode: Mode }) {
  const { itemId = '' } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  const { t, l, lang } = useI18n()
  const { alterations, origin, locate, locating } = useFix()
  const item = itemById(itemId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [sort, setSort] = useState<'soon' | 'near'>('soon')
  const [openOnly, setOpenOnly] = useState(false)
  const [route, setRoute] = useState<Array<[number, number]> | null>(null)
  const [routed, setRouted] = useState<Record<string, number>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const now = useMemo(() => new Date(), [])

  const chosen = item ? alterations[item.id] ?? [] : []

  const rows = useMemo<Row[]>(() => {
    if (!item) return []
    if (mode === 'tailor') {
      return tailorOffers(origin, now)
        .filter((o) => o.readyBy && o.nextSlot)
        .map((o) => {
          const total = alterationTotal(item.category, chosen, o.factor)
          const s = split(total)
          return {
            place: o.place,
            travel: o.travel,
            primary: t('card.ready', { date: shortDate(o.readyBy!, lang) }),
            secondary: t('card.fitting', { date: relativeDay(o.nextSlot!, now, lang), time: time(o.nextSlot!, lang) }),
            priceLabel: s.youPay ? t('fix.youPay', { amount: money(s.youPay, lang) }) : t('fix.freeForYou'),
            free: s.youPay === 0,
            sortSoon: o.readyBy!.getTime(),
            openNow: o.openNow,
          }
        })
    }
    return diyPlaces(mode)
      .map((place) => ({ place, next: sessions(place, now)[0] }))
      .filter((x) => x.next)
      .map(({ place, next }) => {
        const covered = place.priceEur ? split(place.priceEur) : null
        return {
          place,
          travel: estimateTravel(origin, place),
          primary: t('card.next', { date: relativeDay(next.start, now, lang), time: time(next.start, lang) }),
          secondary:
            next.seatsLeft !== null
              ? t('card.seats', { count: next.seatsLeft })
              : place.access === 'walkIn'
                ? t('card.dropIn')
                : place.access === 'register'
                  ? t('card.register')
                  : '',
          priceLabel: covered ? (covered.youPay ? t('fix.youPay', { amount: money(covered.youPay, lang) }) : t('fix.freeForYou')) : l(place.price!),
          free: !covered || covered.youPay === 0,
          sortSoon: next.start.getTime(),
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, mode, origin, lang, chosen.join(',')])

  const visible = useMemo(() => {
    const list = rows.filter((r) => !openOnly || r.openNow)
    const day = 86400000
    const soonScore = (r: Row) => Math.floor(r.sortSoon / day) + (r.travel.minutes > 40 ? 2 : 0)
    list.sort((a, b) =>
      sort === 'near'
        ? a.travel.km - b.travel.km
        : mode === 'tailor'
          ? soonScore(a) - soonScore(b) || a.travel.minutes - b.travel.minutes
          : a.sortSoon - b.sortSoon || a.travel.km - b.travel.km,
    )
    return list
  }, [rows, sort, openOnly])

  const points = useMemo<MapPoint[]>(
    () => visible.map((r) => ({ id: r.place.id, lat: r.place.lat, lon: r.place.lon, kind: r.place.kind, label: r.place.name })),
    [visible],
  )

  const selected = visible.find((r) => r.place.id === selectedId) ?? null

  useEffect(() => {
    setRoute(null)
    if (!selected || selected.travel.mode !== 'walk') return
    let alive = true
    fetchRoute(origin, selected.place, 'walk').then((r) => {
      if (!alive || !r) return
      setRoute(r.coordinates)
      setRouted((m) => ({ ...m, [selected.place.id]: Math.max(1, r.minutes) }))
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, origin])

  if (!item) return <Navigate to="/myaccount/orders" replace />
  const guard = fixGuard(store, item, new Date())
  if (guard) return <Navigate to={guard} replace />
  if (mode === 'tailor' && !chosen.length) return <Navigate to={`/fix/${item.id}`} replace />

  const select = (id: string, fromMap: boolean) => {
    setSelectedId(id)
    if (fromMap) {
      const el = listRef.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)
      if (el && window.matchMedia('(min-width: 64rem)').matches) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    } else if (!window.matchMedia('(min-width: 64rem)').matches) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const choose = (id: string) => navigate(`/fix/${item.id}/book/${id}`)
  const travelFor = (r: Row): Travel => (routed[r.place.id] ? { ...r.travel, minutes: routed[r.place.id] } : r.travel)

  return (
    <div className="flow flow--map">
      <FlowBar title={t(TITLE[mode])} progress={mode === 'tailor' ? 0.6 : 0.65} />
      <div className="places">
        <div className="places__map">
          <MapView
            points={points}
            origin={origin}
            selectedId={selectedId}
            route={route}
            onSelect={(id) => select(id, true)}
            onLocate={() =>
              void locate().then((ok) => {
                setNotice(ok ? t('places.locateOk') : t('places.locateFailed'))
                window.setTimeout(() => setNotice(null), 3200)
              })
            }
            zoomLabels={[t('a11y.zoomIn'), t('a11y.zoomOut')]}
            locateLabel={locating ? '…' : t('places.locate')}
            fitOrigin={selected?.travel.mode === 'tram'}
          />
          {notice && <div className="map-notice">{notice}</div>}
          {selected && (
            <div className="map-card">
              <div className="map-card__text">
                <p className="map-card__name">{selected.place.name}</p>
                <p className="map-card__line">
                  <TravelLabel travel={travelFor(selected)} />
                  <span className="dot" />
                  <span>{selected.primary}</span>
                </p>
              </div>
              <button className="btn btn--primary btn--hug" onClick={() => choose(selected.place.id)}>
                {t('card.choose')}
              </button>
            </div>
          )}
        </div>
        <div className="places__panel" ref={listRef}>
          <div className="places__head">
            <h1 className="h3">{t(TITLE[mode])}</h1>
            <p className="muted small">{t('places.count', { count: visible.length })}</p>
          </div>
          <div className="chip-row places__chips">
            <button className={`chip${sort === 'soon' ? ' is-active' : ''}`} onClick={() => setSort('soon')}>
              {mode === 'tailor' ? t('places.sort.soonest') : t('places.sort.next')}
            </button>
            <button className={`chip${sort === 'near' ? ' is-active' : ''}`} onClick={() => setSort('near')}>
              {t('places.sort.nearest')}
            </button>
            {mode === 'tailor' && (
              <button className={`chip${openOnly ? ' is-active' : ''}`} onClick={() => setOpenOnly((v) => !v)}>
                {t('places.filter.open')}
              </button>
            )}
          </div>
          <ul className="place-list">
            {visible.map((r, index) => {
              const on = r.place.id === selectedId
              return (
                <li key={r.place.id} data-id={r.place.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    className={`place-card${on ? ' is-selected' : ''}`}
                    onClick={() => (on ? choose(r.place.id) : select(r.place.id, false))}
                    onKeyDown={(e) => e.key === 'Enter' && (on ? choose(r.place.id) : select(r.place.id, false))}
                    style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
                  >
                    <div className="place-card__top">
                      <div>
                        {mode !== 'tailor' && <p className="place-card__kind">{t(KIND_LABEL[r.place.kind])}</p>}
                        <p className="place-card__name">{r.place.name}</p>
                        <p className="place-card__address">{r.place.address}</p>
                      </div>
                      <span className={`price-tag${r.free ? ' price-tag--free' : ''}`}>{r.priceLabel}</span>
                    </div>
                    <div className="place-card__facts">
                      <span className="place-card__primary">
                        <Icon name={mode === 'tailor' ? 'clock' : 'calendar'} size={16} />
                        {r.primary}
                      </span>
                      <TravelLabel travel={travelFor(r)} />
                    </div>
                    {r.secondary && <p className="place-card__secondary">{r.secondary}</p>}
                    {on && (
                      <button
                        className="btn btn--primary btn--block place-card__cta"
                        onClick={(e) => {
                          e.stopPropagation()
                          choose(r.place.id)
                        }}
                      >
                        {t('card.choose')}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

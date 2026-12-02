import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { itemById } from '../../data/catalog'
import { alterationsByCategory, split } from '../../data/alterations'
import {
  isWalkIn,
  placeById,
  readyDate,
  sessions,
  tailorPriceFactor,
  tailorSlots,
} from '../../data/places'
import { estimateTravel } from '../../lib/geo'
import { addDays, money, relativeDay, shortDate, startOfDay, time, weekdayShort } from '../../lib/format'
import { useStore } from '../../store'
import { FlowBar } from '../../components/Layout'
import { ItemThumb } from '../../components/ItemCard'
import { Icon } from '../../components/Icon'
import { fixGuard, useFix } from './context'
import { TravelLabel } from '../../components/Travel'
import { TermsSheet } from '../../components/TermsSheet'
import { PrepLinks } from './PrepLinks'

export function FixBook() {
  const { itemId = '', placeId = '' } = useParams()
  const navigate = useNavigate()
  const { t, l, lang } = useI18n()
  const { alterations, origin } = useFix()
  const store = useStore()
  const item = itemById(itemId)
  const place = placeById(placeId)
  const now = useMemo(() => new Date(), [])

  const slots = useMemo(() => (place?.kind === 'tailor' ? tailorSlots(place, now, 8) : []), [place, now])
  const days = useMemo(() => {
    const out: Date[] = []
    for (let d = 0; d < 8; d++) {
      const day = addDays(startOfDay(now), d)
      if (slots.some((s) => s.free && startOfDay(s.start).getTime() === day.getTime())) out.push(day)
    }
    return out
  }, [slots, now])
  const diySessions = useMemo(() => (place && place.kind !== 'tailor' ? sessions(place, now) : []), [place, now])

  const [day, setDay] = useState<Date | null>(() => days[0] ?? null)
  const [slot, setSlot] = useState<Date | null>(null)
  const [sessionIndex, setSessionIndex] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)

  if (!item || !place) return <Navigate to="/myaccount/orders" replace />
  const guard = fixGuard(store, item, now)
  if (guard) return <Navigate to={guard} replace />
  const isTailor = place.kind === 'tailor'
  const walkIn = isWalkIn(place)
  const reserve = place.kind === 'class' || place.access === 'register'
  const chosen = alterations[item.id] ?? []
  if (isTailor && !chosen.length) return <Navigate to={`/fix/${item.id}`} replace />
  const factor = isTailor ? tailorPriceFactor(place) : 1
  const lines = isTailor
    ? alterationsByCategory[item.category].filter((a) => chosen.includes(a.id)).map((a) => ({ label: l(a.label), amount: Math.round(a.price * factor) }))
    : place.priceEur
      ? [{ label: l(place.price!), amount: place.priceEur }]
      : []
  const total = lines.reduce((s, x) => s + x.amount, 0)
  const s = split(total)
  const readyBy = isTailor && slot ? readyDate(place, slot) : null
  const session = diySessions[sessionIndex]
  const daySlots = day ? slots.filter((x) => x.free && startOfDay(x.start).getTime() === day.getTime()) : []
  const ready = (isTailor ? !!slot : !!session) && agreed

  const confirm = () => {
    const start = isTailor ? slot! : session.start
    const end = isTailor ? new Date(slot!.getTime() + 30 * 60000) : session.end
    const booking = store.book({
      itemId: item.id,
      method: place.kind,
      placeId: place.id,
      start: start.toISOString(),
      end: end.toISOString(),
      readyBy: readyBy?.toISOString(),
      alterations: chosen,
      total,
      covered: s.covered,
    })
    navigate(`/fix/${item.id}/done/${booking.id}`, { replace: true })
  }

  const cta = isTailor ? t('book.cta') : reserve ? t('book.ctaDiy') : t('book.ctaRepair')
  const title = isTailor ? t('book.title') : reserve ? t('book.titleDiy') : t('book.titleVisit')
  const accessHint = place.kind === 'class' ? null : walkIn ? t('book.walkIn') : place.access === 'register' ? t('book.register') : null

  return (
    <div className="flow">
      <FlowBar title={title} progress={0.8} />
      <div className="flow__body flow__body--split">
        <div className="book-main">
          <div className="place-head">
            <span className="place-head__icon">
              <Icon name={isTailor ? 'scissors' : place.kind === 'repair' ? 'heartHand' : 'needle'} />
            </span>
            <div>
              <h1 className="h3">{place.name}</h1>
              <p className="muted small">{place.address}</p>
              <TravelLabel travel={estimateTravel(origin, place)} />
            </div>
          </div>

          {isTailor ? (
            <>
              <h2 className="h4 book-label">{t('book.when')}</h2>
              <div className="day-strip">
                {days.map((d) => {
                  const on = day?.getTime() === d.getTime()
                  return (
                    <button
                      key={d.toISOString()}
                      className={`day-pill${on ? ' is-active' : ''}`}
                      aria-pressed={on}
                      onClick={() => {
                        setDay(d)
                        setSlot(null)
                      }}
                    >
                      <span>{weekdayShort(d, lang)}</span>
                      <strong>{d.getDate()}</strong>
                    </button>
                  )
                })}
              </div>
              {daySlots.length ? (
                <div className="slot-grid">
                  {daySlots.map((x) => {
                    const on = slot?.getTime() === x.start.getTime()
                    return (
                      <button key={x.start.toISOString()} className={`slot${on ? ' is-active' : ''}`} aria-pressed={on} onClick={() => setSlot(x.start)}>
                        {time(x.start, lang)}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="muted">{t('book.noSlots')}</p>
              )}
              {readyBy && (
                <p className="ready-line">
                  <Icon name="check" size={18} />
                  {t('book.readyBy', { date: shortDate(readyBy, lang) })}
                </p>
              )}
            </>
          ) : (
            <>
              <h2 className={`h4 book-label${accessHint ? ' book-label--tight' : ''}`}>{reserve ? t('book.session') : t('book.sessionVisit')}</h2>
              {accessHint && <p className="muted small book-walkin">{accessHint}</p>}
              <div className="choice-list">
                {diySessions.map((x, i) => (
                  <label key={x.start.toISOString()} className={`choice-row${i === sessionIndex ? ' is-checked' : ''}`}>
                    <input type="radio" name="session" checked={i === sessionIndex} onChange={() => setSessionIndex(i)} />
                    <span>
                      <span className="block strong">
                        {relativeDay(x.start, now, lang)} · {time(x.start, lang)}–{time(x.end, lang)}
                      </span>
                      {x.seatsLeft !== null && <span className="block muted small">{t('card.seats', { count: x.seatsLeft })}</span>}
                    </span>
                    {i === sessionIndex && <Icon name="check" size={20} />}
                  </label>
                ))}
              </div>
              <h2 className="h4 book-label">{t('done.prepare')}</h2>
              <PrepLinks itemId={item.id} />
            </>
          )}
        </div>

        <aside className="book-summary">
          <h2 className="h4">{t('book.summary')}</h2>
          <div className="book-summary__item">
            <ItemThumb item={item} size="s" />
            <div>
              <p className="item-info__brand">{item.brand}</p>
              <p className="item-info__name">{l(item.name)}</p>
              {!isTailor && <p className="item-info__meta">{t('book.bring', { item: l(item.name) })}</p>}
            </div>
          </div>
          {lines.length > 0 && (
            <dl className="book-summary__lines">
              {lines.map((line) => (
                <div key={line.label}>
                  <dt>{line.label}</dt>
                  <dd>{money(line.amount, lang)}</dd>
                </div>
              ))}
              <div className="is-covered">
                <dt>{t('book.zalando')}</dt>
                <dd>−{money(s.covered, lang)}</dd>
              </div>
              <div className="is-total">
                <dt>{t('book.youPay')}</dt>
                <dd>{money(s.youPay, lang)}</dd>
              </div>
            </dl>
          )}
          <label className="check-row-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span className="checkbox checkbox--sm" />
            <span>
              {t('book.notice')}{' '}
              <button
                type="button"
                className="text-link terms-link"
                onClick={(e) => {
                  e.preventDefault()
                  setTermsOpen(true)
                }}
              >
                {t('book.terms')}
              </button>
            </span>
          </label>
          <button className="btn btn--primary btn--block btn--fit" disabled={!ready} onClick={confirm}>
            {cta}
          </button>
        </aside>
      </div>
      <TermsSheet open={termsOpen} onClose={() => setTermsOpen(false)} />
    </div>
  )
}

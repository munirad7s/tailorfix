import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useI18n } from '../i18n'
import { isFixable, itemById, orderById, orderDates, orders } from '../data/catalog'
import { reasons, reasonById } from '../data/reasons'
import { ZALANDO_COVERS } from '../data/alterations'
import { CO2_KG_PER_FIX } from '../data/impact'
import { HOME } from '../lib/geo'
import { fastestTailor } from '../lib/offers'
import { money, number, numericDate, price, shortDate } from '../lib/format'
import { useStore, type ReturnEntry } from '../store'
import { useScrollTop } from '../components/Layout'
import { ItemThumb } from '../components/ItemCard'
import { Sheet } from '../components/Sheet'
import { Icon } from '../components/Icon'
import { Qr } from '../components/Qr'

type Step = 'items' | 'method' | 'done'
type Method = 'qr' | 'label' | 'pickup'

export function ReturnFlow() {
  const { orderId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { t, l, lang } = useI18n()
  const store = useStore()
  const strong = store.nudge === 'strong'
  const now = useMemo(() => new Date(), [])

  const eligible = useMemo(
    () =>
      orders
        .filter((o) => (!orderId || o.id === orderId) && orderDates(o, now).returnOpen)
        .flatMap((o) => o.itemIds.filter((id) => store.itemState(id).status === 'delivered')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orderId],
  )
  const preselect = params.get('item')
  const [step, setStep] = useState<Step>('items')
  const [selected, setSelected] = useState<string[]>(preselect && eligible.includes(preselect) ? [preselect] : [])
  const [reasonFor, setReasonFor] = useState<Record<string, string>>({})
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [showErrors, setShowErrors] = useState(false)
  const [method, setMethod] = useState<Method | null>(null)
  const [offerFor, setOfferFor] = useState<string | null>(null)
  const [offered, setOffered] = useState<string[]>([])
  const [entry, setEntry] = useState<ReturnEntry | null>(null)
  useScrollTop(step)

  const offer = useMemo(() => fastestTailor(HOME, now), [now])
  const offerTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(offerTimer.current), [])

  const toggle = (id: string) => {
    if (selected.includes(id)) window.clearTimeout(offerTimer.current)
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }

  const chooseReason = (itemId: string, reasonId: string) => {
    setReasonFor((r) => ({ ...r, [itemId]: reasonId }))
    if (reasonById(reasonId)?.fixable && isFixable(itemById(itemId)!) && !offered.includes(itemId)) {
      setOffered((o) => [...o, itemId])
      window.clearTimeout(offerTimer.current)
      offerTimer.current = window.setTimeout(() => setOfferFor(itemId), 220)
    }
  }

  const goFix = (itemId: string) => navigate(`/fix/${itemId}?reason=${reasonFor[itemId] ?? ''}`)

  const next = () => {
    if (!selected.length || selected.some((id) => !reasonFor[id])) {
      setShowErrors(true)
      return
    }
    window.clearTimeout(offerTimer.current)
    setShowErrors(false)
    setStep('method')
  }

  const create = () => {
    if (!method) {
      setShowErrors(true)
      return
    }
    const orderOf = itemById(selected[0])!.orderId
    setEntry(
      store.registerReturn({
        orderId: orderOf,
        itemIds: selected,
        reasons: reasonFor,
        method,
        carrier: method === 'pickup' ? 'DHL' : 'DHL · Hermes',
      }),
    )
    setStep('done')
  }

  const offerItem = offerFor ? itemById(offerFor) : null
  const firstOrder = orderById(itemById(selected[0] ?? eligible[0] ?? 'jeans')!.orderId)!
  const dropOffBy = orderDates(firstOrder, now).returnBy

  const summary = (cta: string, onClick: () => void) => (
    <aside className="return-summary">
      <div className="return-summary__count">
        <h2>{t('ret.returning')}</h2>
        <p>{t('ret.count', { count: selected.length })}</p>
      </div>
      <button className="btn btn--primary btn--block" onClick={onClick}>
        {cta}
      </button>
      <button className="text-link" onClick={() => (step === 'method' ? setStep('items') : navigate(-1))}>
        {step === 'method' ? t('ret.back') : t('ret.cancel')}
      </button>
    </aside>
  )

  return (
    <div className="page return-page">
      {step === 'items' && (
        <>
          <h1 className="h1 page-title">{t('ret.h1')}</h1>
          <div className="return-links">
            <span className="arrow-link">
              {t('ret.how')} <Icon name="arrowRight" size={16} />
            </span>
            <span className="arrow-link">
              {t('ret.policy')} <Icon name="arrowRight" size={16} />
            </span>
          </div>
          {eligible.length === 0 ? (
            <div className="empty-state">
              <p>{t('ret.emptyTitle')}</p>
              <Link to="/myaccount/orders" className="btn btn--secondary btn--hug">
                {t('ret.toOrders')}
              </Link>
            </div>
          ) : (
          <div className="return-layout">
            <div className="return-card-list">
              {showErrors && !selected.length && <p className="field-error">{t('ret.selectItem')}</p>}
              {eligible.map((id) => {
                const item = itemById(id)!
                const order = orderById(item.orderId)!
                const checked = selected.includes(id)
                const reason = reasonFor[id]
                const fixHint = strong && checked && reasonById(reason)?.fixable && isFixable(item)
                return (
                  <div key={id} className={`return-item${checked ? ' is-checked' : ''}`}>
                    <label className="return-item__top">
                      <input type="checkbox" checked={checked} onChange={() => toggle(id)} aria-label={l(item.name)} />
                      <span className="checkbox" />
                      <ItemThumb item={item} size="m" />
                      <span className="return-item__info">
                        <span className="block">{item.brand}</span>
                        <span className="block">{l(item.name)}</span>
                        <span className="block muted small">
                          {t('item.color', { color: l(item.color) })} · {t('item.size', { size: item.size })}
                        </span>
                        <span className="block small">{price(item.price, lang)}</span>
                        <span className="block muted small">
                          {t('ret.orderMeta', { date: numericDate(orderDates(order, now).placed, lang), number: order.number })}
                        </span>
                      </span>
                    </label>
                    <div className="return-item__reason">
                      <label className={`select${!checked ? ' is-disabled' : ''}${showErrors && checked && !reason ? ' is-error' : ''}`}>
                        <span className="sr-only">{t('ret.selectReason')}</span>
                        <select value={reason ?? ''} disabled={!checked} onChange={(e) => chooseReason(id, e.target.value)}>
                          <option value="" disabled>
                            {t('ret.selectReason')}
                          </option>
                          {reasons.map((r) => (
                            <option key={r.id} value={r.id}>
                              {l(r.label)}
                            </option>
                          ))}
                        </select>
                        <Icon name="chevronDown" size={20} />
                      </label>
                      {showErrors && checked && !reason && <p className="field-error">{t('ret.reasonError')}</p>}
                      {checked && reason && (
                        <label className="textarea">
                          <span className="label-sm">{t('ret.tellUs')}</span>
                          <textarea
                            maxLength={180}
                            rows={2}
                            value={notes[id] ?? ''}
                            onChange={(e) => setNotes((n) => ({ ...n, [id]: e.target.value }))}
                          />
                        </label>
                      )}
                      {fixHint && (
                        <button className="fit-inline" onClick={() => goFix(id)}>
                          <Icon name="scissors" size={18} />
                          {t('ret.makeItFitInstead')}
                          <Icon name="arrowRight" size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            {summary(t('ret.next'), next)}
          </div>
          )}
        </>
      )}

      {step === 'method' && (
        <>
          <h1 className="h1 page-title">{t('ret.methodH1')}</h1>
          <p className="muted return-sub">{t('ret.methodSub')}</p>
          <div className="return-layout">
            <div className="return-card-list">
              {(['qr', 'label', 'pickup'] as Method[]).map((m) => (
                <label key={m} className={`choice-card${method === m ? ' is-checked' : ''}`}>
                  <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} />
                  <span className="radio" />
                  <span>
                    <span className="strong block">{t(m === 'qr' ? 'ret.opt.qr' : m === 'label' ? 'ret.opt.label' : 'ret.opt.pickup')}</span>
                    <span className="muted small block">
                      {t(m === 'qr' ? 'ret.opt.qrInfo' : m === 'label' ? 'ret.opt.labelInfo' : 'ret.opt.pickupInfo')}
                    </span>
                  </span>
                  <Icon name={m === 'qr' ? 'phone' : m === 'label' ? 'ticket' : 'box'} className="choice-card__icon" />
                </label>
              ))}
              {showErrors && !method && <p className="field-error">{t('ret.selectOption')}</p>}
            </div>
            {summary(t('ret.create'), create)}
          </div>
        </>
      )}

      {step === 'done' && entry && (
        <div className="done done--return">
          <div className="done__check">
            <svg viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-15" />
            </svg>
          </div>
          <h1 className="h2">{t('ret.done.created')}</h1>
          {method === 'pickup' ? (
            <p>{t('ret.done.pickup')}</p>
          ) : (
            <p>{t('ret.done.dropOff', { date: numericDate(dropOffBy, lang) })}</p>
          )}
          {method !== 'pickup' && (
            <div className="voucher voucher--plain">
              <Qr value={`ZALANDO RETURN ${entry.id}`} size={176} />
              <p className="muted small">{method === 'label' ? t('ret.done.label') : t('ret.method.qrInfo')}</p>
              {method === 'label' && (
                <button className="btn btn--secondary btn--hug" onClick={() => window.print()}>
                  {t('ret.done.print')}
                </button>
              )}
            </div>
          )}
          <p className="muted small">{t('ret.done.refund')}</p>
          <Link to="/myaccount/orders" className="btn btn--secondary btn--block">
            {t('ret.done.toOrders')}
          </Link>
        </div>
      )}

      <Sheet open={!!offerItem} onClose={() => setOfferFor(null)} label={t('pop.title')}>
        {offerItem && (
          <div className="offer">
            <div className="offer__hero">
              <ItemThumb item={offerItem} size="m" />
              <span className="offer__badge">
                <Icon name="scissors" size={20} />
              </span>
            </div>
            <h2 className="h2 offer__title">{t('pop.title')}</h2>
            <ul className="offer__facts">
              <li>
                <span className="offer__icon">
                  <Icon name="euro" />
                </span>
                {t('pop.covered', { amount: money(ZALANDO_COVERS, lang) })}
              </li>
              {offer?.readyBy && (
                <li>
                  <span className="offer__icon">
                    <Icon name="clock" />
                  </span>
                  {t('pop.ready', { date: shortDate(offer.readyBy, lang) })}
                </li>
              )}
              <li>
                <span className="offer__icon">
                  <Icon name="leaf" />
                </span>
                {t('pop.co2', { kg: number(CO2_KG_PER_FIX, lang, 1) })}
              </li>
            </ul>
            <div className="offer__actions">
              <button className="btn btn--primary btn--block btn--fit" onClick={() => goFix(offerItem.id)}>
                <Icon name="scissors" size={20} />
                {t('pop.cta')}
              </button>
              <button className={strong ? 'text-link offer__skip' : 'btn btn--secondary btn--block'} onClick={() => setOfferFor(null)}>
                {strong ? t('pop.continue') : t('pop.continueSoft')}
              </button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  )
}

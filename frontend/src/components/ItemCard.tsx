import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { isFixable, type Item } from '../data/catalog'
import { placeById } from '../data/places'
import { price, relativeDay, shortDate, time } from '../lib/format'
import { useStore } from '../store'
import { Icon } from './Icon'

export function ItemThumb({ item, size = 'm' }: { item: Item; size?: 's' | 'm' | 'l' | 'tile' }) {
  return (
    <span className={`thumb thumb--${size}`}>
      <img src={item.image} alt="" loading="lazy" />
    </span>
  )
}

export function ItemInfo({ item, showPrice = true }: { item: Item; showPrice?: boolean }) {
  const { t, l, lang } = useI18n()
  return (
    <div className="item-info">
      <p className="item-info__brand">{item.brand}</p>
      <p className="item-info__name">{l(item.name)}</p>
      <p className="item-info__meta">{t('item.color', { color: l(item.color) })}</p>
      <p className="item-info__meta">{t('item.size', { size: item.size })}</p>
      {showPrice && <p className="item-info__price">{price(item.price, lang)}</p>}
    </div>
  )
}

function articleNumber(item: Item): string {
  const base = Array.from(item.id).reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 9000
  return `${item.brand.slice(0, 2).toUpperCase().replace('&', 'O')}421${String(base).padStart(4, '0')}-K11`
}

export function StatusChip({ item }: { item: Item }) {
  const { t } = useI18n()
  const state = useStore().itemState(item.id)
  if (state.status === 'fixing')
    return (
      <span className="chip-status chip-status--strong">
        <Icon name="scissors" size={14} />
        {t('item.status.fixing')}
      </span>
    )
  if (state.status === 'fixed')
    return (
      <span className="chip-status">
        <Icon name="check" size={14} />
        {t('item.status.fixed')}
      </span>
    )
  if (state.status === 'returning') return <span className="chip-status">{t('order.group.returning')}</span>
  return null
}

function BookingLine({ bookingId, compact }: { bookingId: string; compact: boolean }) {
  const { t, lang } = useI18n()
  const booking = useStore().bookingById(bookingId)
  if (!booking) return null
  const place = booking.placeId ? placeById(booking.placeId) : undefined
  const start = booking.start ? new Date(booking.start) : null
  const when = start ? `${relativeDay(start, new Date(), lang)}, ${time(start, lang)}` : ''
  return (
    <span className="booking-line">
      {place && start && compact && (
        <>
          <span className="booking-line__place">{place.name}</span>
          <span>{when}</span>
        </>
      )}
      {place && start && !compact && (
        <span>{t('item.appointment', { place: place.name, date: relativeDay(start, new Date(), lang), time: time(start, lang) })}</span>
      )}
      {booking.readyBy && <span className="muted">{t('item.readyBy', { date: shortDate(new Date(booking.readyBy), lang) })}</span>}
    </span>
  )
}

export function FitActions({ item, returnOpen, compact = false }: { item: Item; returnOpen: boolean; compact?: boolean }) {
  const { t } = useI18n()
  const store = useStore()
  const state = store.itemState(item.id)
  const strong = store.nudge === 'strong'
  const fixable = isFixable(item)

  if (state.status === 'fixing') {
    return (
      <Link to={`/fix/${item.id}/done/${state.bookingId}`} className={`booking-link${compact ? ' booking-link--tile' : ''}`}>
        <BookingLine bookingId={state.bookingId} compact={compact} />
        <Icon name="chevronRight" size={compact ? 16 : 20} />
      </Link>
    )
  }
  if (!returnOpen || state.status !== 'delivered') return null

  const returnTo = `/returns/${item.orderId}?item=${item.id}`
  if (!fixable) {
    return compact ? null : (
      <div className="fit-actions">
        <Link to={returnTo} className="btn btn--secondary btn--hug">
          {t('item.return')}
        </Link>
      </div>
    )
  }
  if (compact) {
    return strong ? (
      <Link to={`/fix/${item.id}`} className="fit-link">
        <Icon name="scissors" size={16} />
        {t('item.makeItFit')}
      </Link>
    ) : (
      <Link to={`/fix/${item.id}`} className="text-link">
        {t('item.makeItFit')}
      </Link>
    )
  }
  return strong ? (
    <div className="fit-actions">
      <Link to={`/fix/${item.id}`} className="btn btn--primary btn--fit btn--hug">
        <Icon name="scissors" size={20} />
        {t('item.makeItFit')}
      </Link>
      <Link to={returnTo} className="text-link">
        {t('item.return')}
      </Link>
    </div>
  ) : (
    <div className="fit-actions">
      <Link to={returnTo} className="btn btn--primary btn--hug">
        {t('item.return')}
      </Link>
      <Link to={`/fix/${item.id}`} className="btn btn--secondary btn--hug">
        {t('item.makeItFit')}
      </Link>
    </div>
  )
}

export function OrderItemTile({ item, returnOpen }: { item: Item; returnOpen: boolean }) {
  const { t } = useI18n()
  return (
    <article className="item-tile">
      <ItemThumb item={item} size="tile" />
      <p className="item-tile__brand">{item.brand}</p>
      <p className="item-tile__size">{t('item.size', { size: item.size })}</p>
      <StatusChip item={item} />
      <FitActions item={item} returnOpen={returnOpen} compact />
    </article>
  )
}

export function OrderItemRow({ item, returnOpen }: { item: Item; returnOpen: boolean }) {
  const { t, l, lang } = useI18n()
  return (
    <li className="item-row">
      <div className="item-row__main">
        <ItemThumb item={item} size="m" />
        <div className="item-row__text">
          <p>{item.brand}</p>
          <p className="item-row__name">{l(item.name)}</p>
          <p className="item-row__price item-row__price--mobile">{price(item.price, lang)}</p>
          <div className="item-row__chip-mobile">
            <StatusChip item={item} />
          </div>
          <dl className="item-row__attrs">
            <div>
              <dt>{t('item.color', { color: '' }).replace(/\s*$/, '')}</dt>
              <dd>{l(item.color)}</dd>
            </div>
            <div>
              <dt>{t('item.size', { size: '' }).replace(/\s*$/, '')}</dt>
              <dd>{item.size}</dd>
            </div>
            <div>
              <dt>{t('order.articleNumber')}</dt>
              <dd>{articleNumber(item)}</dd>
            </div>
            <div>
              <dt>{t('order.soldBy')}</dt>
              <dd className="ink">Zalando</dd>
            </div>
          </dl>
        </div>
        <div className="item-row__chip">
          <StatusChip item={item} />
        </div>
        <p className="item-row__price">{price(item.price, lang)}</p>
      </div>
      <FitActions item={item} returnOpen={returnOpen} />
    </li>
  )
}

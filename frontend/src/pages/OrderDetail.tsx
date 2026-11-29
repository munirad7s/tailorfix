import { Link, Navigate, useParams } from 'react-router-dom'
import { useI18n } from '../i18n'
import type { StringKey } from '../i18n/strings'
import { itemById, orderById, orderDates, orderTotal } from '../data/catalog'
import { HOME } from '../lib/geo'
import { LOCALE, price } from '../lib/format'
import { useStore, type ItemState } from '../store'
import { AccountLayout } from '../components/Layout'
import { OrderItemRow } from '../components/ItemCard'
import { Icon } from '../components/Icon'

const GROUP_ORDER: Array<{ status: ItemState['status']; key: StringKey }> = [
  { status: 'fixing', key: 'order.group.fixing' },
  { status: 'delivered', key: 'order.group.delivered' },
  { status: 'fixed', key: 'order.group.fixed' },
  { status: 'returning', key: 'order.group.returning' },
]

export function OrderDetail() {
  const { orderId = '' } = useParams()
  const { t, lang } = useI18n()
  const store = useStore()
  const order = orderById(orderId)
  if (!order) return <Navigate to="/myaccount/orders" replace />
  const dates = orderDates(order, new Date())
  const total = orderTotal(order)
  const orderDate = new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }).format(dates.placed)

  return (
    <AccountLayout active="/myaccount/orders">
      <nav className="breadcrumb" aria-label={t('a11y.breadcrumb')}>
        <Link to="/myaccount">{t('account.overview')}</Link>
        <Icon name="chevronRight" size={16} />
        <Link to="/myaccount/orders">{t('account.orders')}</Link>
        <Icon name="chevronRight" size={16} />
        <span>{order.number}</span>
      </nav>
      <Link to="/myaccount/orders" className="back-link back-link--mobile">
        <Icon name="chevronLeft" size={20} />
        {t('account.orders')}
      </Link>

      <div className="detail-meta">
        <dl>
          <div>
            <dt>{t('order.numberLabel')}</dt>
            <dd>{order.number}</dd>
          </div>
          <div>
            <dt>{t('order.dateLabel')}</dt>
            <dd>{orderDate}</dd>
          </div>
          <div>
            <dt>{t('order.payment')}</dt>
            <dd>{t('order.invoice')}</dd>
          </div>
        </dl>
        <span className="btn btn--secondary btn--hug detail-meta__help">{t('order.help')}</span>
      </div>

      {GROUP_ORDER.map((group) => {
        const ids = order.itemIds.filter((id) => store.itemState(id).status === group.status)
        if (!ids.length) return null
        return (
          <section key={group.status} className="detail-group">
            <h2 className="h2">{t(group.key)}</h2>
            <ul className="item-rows">
              {ids.map((id) => (
                <OrderItemRow key={id} item={itemById(id)!} returnOpen={dates.returnOpen} />
              ))}
            </ul>
          </section>
        )
      })}

      <section className="detail-total">
        <h2 className="h2">{t('order.totalTitle')}</h2>
        <dl className="detail-total__rows">
          <div>
            <dt>{t('order.subtotalLine')}</dt>
            <dd>{price(total, lang)}</dd>
          </div>
          <div>
            <dt>{t('order.deliveryLine')}</dt>
            <dd>{price(0, lang)}</dd>
          </div>
          <div className="detail-total__sum">
            <dt>{t('order.totalLine')}</dt>
            <dd>{price(total, lang)}</dd>
          </div>
          <p className="muted small">{t('order.includesVat')}</p>
        </dl>
      </section>

      <section className="detail-addresses">
        <div>
          <h2 className="h2">{t('order.address')}</h2>
          <p>
            Emma Schneider
            <br />
            {HOME.label.split(', ')[0]}
            <br />
            {HOME.label.split(', ')[1]}
          </p>
        </div>
        <div>
          <h2 className="h2">{t('order.billing')}</h2>
          <p>
            Emma Schneider
            <br />
            {HOME.label.split(', ')[0]}
            <br />
            {HOME.label.split(', ')[1]}
          </p>
        </div>
      </section>
    </AccountLayout>
  )
}

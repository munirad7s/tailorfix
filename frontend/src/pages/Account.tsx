import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { itemById, orderDates, orders, orderTotal, type Order } from '../data/catalog'
import { LOCALE, numericDate, price } from '../lib/format'
import { useStore } from '../store'
import { AccountLayout } from '../components/Layout'
import { OrderItemTile } from '../components/ItemCard'
import { ImpactTiles } from '../components/ImpactTiles'
import { Icon } from '../components/Icon'

export function OrderBlock({ order }: { order: Order }) {
  const { t, lang } = useI18n()
  const dates = orderDates(order, new Date())
  return (
    <section className="order-block">
      <div className="order-block__head">
        <h3 className="order-block__number">{t('orders.orderNumber', { number: order.number })}</h3>
        <Link to={`/myaccount/orders/${order.id}`} className="arrow-link">
          {t('orders.view')}
          <Icon name="arrowRight" size={16} />
        </Link>
      </div>
      <dl className="order-block__meta">
        <div>
          <dt>{t('orders.orderDate')}</dt>
          <dd>{numericDate(dates.placed, lang)}</dd>
        </div>
        <div>
          <dt>{t('orders.total')}</dt>
          <dd>{price(orderTotal(order), lang)}</dd>
        </div>
        <div>
          <dt>{t('orders.paymentStatus')}</dt>
          <dd>{order.paid ? t('orders.paymentDone') : t('orders.paymentOpen')}</dd>
        </div>
      </dl>
      <div className="order-block__group">
        <p className="order-block__label">{t('orders.group.delivered')}</p>
        <div className="order-block__items">
          {order.itemIds.map((id) => (
            <OrderItemTile key={id} item={itemById(id)!} returnOpen={dates.returnOpen} />
          ))}
        </div>
      </div>
    </section>
  )
}

function monthLabel(order: Order, lang: 'en' | 'de') {
  return new Intl.DateTimeFormat(LOCALE[lang], { month: 'long', year: 'numeric' }).format(orderDates(order, new Date()).placed)
}

export function AccountHome() {
  const { t } = useI18n()
  const { fixes } = useStore()
  return (
    <AccountLayout>
      <h1 className="h1 page-title">{t('account.title')}</h1>
      <p className="account__intro">{t('account.intro')}</p>
      <section className="section">
        <div className="section__head">
          <h2 className="h2">{t('account.impact')}</h2>
          <Link to="/myaccount/impact" className="arrow-link">
            {t('account.viewImpact')}
            <Icon name="arrowRight" size={16} />
          </Link>
        </div>
        <ImpactTiles fixes={fixes} />
      </section>
      <section className="section">
        <h2 className="h2">{t('account.recent')}</h2>
        <OrderBlock order={orders[0]} />
      </section>
    </AccountLayout>
  )
}

export function OrdersPage() {
  const { t, lang } = useI18n()
  const store = useStore()
  const strong = store.nudge === 'strong'
  const groups = orders.reduce<Array<{ label: string; list: Order[] }>>((acc, order) => {
    const label = monthLabel(order, lang)
    const group = acc.find((g) => g.label === label)
    if (group) group.list.push(order)
    else acc.push({ label, list: [order] })
    return acc
  }, [])

  return (
    <AccountLayout>
      <div className="orders-top">
        <div className="orders-top__title">
          <h1 className="h1 h1--orders">{t('orders.title')}</h1>
          <label className="select">
            <span className="sr-only">{t('orders.filter')}</span>
            <select defaultValue="6m">
              <option value="6m">{t('orders.filter')}</option>
              <option value="2026">2026</option>
            </select>
            <Icon name="chevronDown" size={20} />
          </label>
        </div>
        <div className="orders-top__actions">
          {strong ? (
            <>
              <Link to="/fix" className="btn btn--primary btn--fit btn--block">
                <Icon name="scissors" size={20} />
                {t('item.makeItFit')}
              </Link>
              <Link to="/returns" className="btn btn--secondary btn--sm orders-top__return">
                {t('orders.returnItem')}
              </Link>
            </>
          ) : (
            <>
              <Link to="/returns" className="btn btn--primary btn--block">
                {t('orders.returnItem')}
              </Link>
              <Link to="/fix" className="btn btn--secondary btn--block">
                {t('item.makeItFit')}
              </Link>
            </>
          )}
          <div className="orders-top__links">
            <span className="text-link">{t('orders.sellBack')}</span>
            <span className="text-link">{t('orders.policy')}</span>
          </div>
        </div>
      </div>
      {groups.map((group) => (
        <div key={group.label} className="orders-month">
          <h2 className="h2">{group.label}</h2>
          {group.list.map((order) => (
            <OrderBlock key={order.id} order={order} />
          ))}
        </div>
      ))}
    </AccountLayout>
  )
}

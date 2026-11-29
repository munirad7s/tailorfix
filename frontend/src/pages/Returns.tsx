import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { itemById } from '../data/catalog'
import { numericDate } from '../lib/format'
import { useStore } from '../store'
import { AccountLayout } from '../components/Layout'
import { ItemThumb } from '../components/ItemCard'
import { Icon } from '../components/Icon'
import { Qr } from '../components/Qr'

export function ReturnsPage() {
  const { t, l, lang } = useI18n()
  const store = useStore()
  const [open, setOpen] = useState<string | null>(null)

  return (
    <AccountLayout>
      <div className="info-banner">
        <Icon name="info" size={20} />
        <div>
          <p className="info-banner__title">{t('returns.bannerTitle')}</p>
          <p>{t('returns.bannerText')}</p>
          {store.nudge === 'strong' && (
            <Link to="/fix" className="fit-link">
              <Icon name="scissors" size={16} />
              {t('item.makeItFit')}
            </Link>
          )}
        </div>
      </div>
      <h1 className="h1 page-title">{t('returns.title')}</h1>
      <div className="returns-tools">
        <label className="select">
          <span className="sr-only">{t('orders.filter')}</span>
          <select defaultValue="6m">
            <option value="6m">{t('orders.filter')}</option>
            <option value="2026">2026</option>
          </select>
          <Icon name="chevronDown" size={20} />
        </label>
        <Link to="/returns" className="btn btn--primary btn--hug returns-tools__cta">
          {t('orders.returnItem')}
        </Link>
      </div>
      <div className="returns-links">
        <span className="text-link">{t('returns.more')}</span>
        <span className="text-link">{t('orders.policy')}</span>
      </div>

      {store.returns.length === 0 && <p className="returns-empty">{t('returns.none')}</p>}

      {[...store.returns].reverse().map((entry) => (
        <section key={entry.id} className="return-record">
          <dl className="return-record__meta">
            <div>
              <dt>{t('returns.createdOn')}</dt>
              <dd>{numericDate(new Date(entry.createdAt), lang)}</dd>
            </div>
            <div>
              <dt>{t('returns.numItems')}</dt>
              <dd>{entry.itemIds.length}</dd>
            </div>
            <div>
              <dt>{t('returns.returnTo')}</dt>
              <dd>Zalando</dd>
            </div>
            <div>
              <dt>{t('returns.status')}</dt>
              <dd>{t('returns.statusCreated')}</dd>
            </div>
          </dl>
          <div className="return-record__items">
            {entry.itemIds.map((id) => {
              const item = itemById(id)!
              return (
                <div key={id} className="return-record__item">
                  <ItemThumb item={item} size="tile" />
                  <p className="small">{l(item.name)}</p>
                  <p className="small muted">{t('item.color', { color: l(item.color) })}</p>
                  <p className="small muted">{t('item.size', { size: item.size })}</p>
                </div>
              )
            })}
          </div>
          {entry.method === 'pickup' ? (
            <p className="small">{t('ret.done.pickup')}</p>
          ) : open === entry.id ? (
            <div className="return-record__code">
              <Qr value={`ZALANDO RETURN ${entry.id}`} size={168} />
              <p className="muted small">{entry.method === 'label' ? t('ret.done.label') : t('ret.method.qrInfo')}</p>
            </div>
          ) : (
            <button className="btn btn--secondary btn--hug" onClick={() => setOpen(entry.id)}>
              {t('returns.code')}
            </button>
          )}
          <button className="text-link" onClick={() => store.cancelReturn(entry.id)}>
            {t('returns.cancel')}
          </button>
        </section>
      ))}
    </AccountLayout>
  )
}

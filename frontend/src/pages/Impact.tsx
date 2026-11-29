import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { itemById, items } from '../data/catalog'
import { useStore } from '../store'
import { AccountLayout } from '../components/Layout'
import { ImpactTiles } from '../components/ImpactTiles'
import { ItemThumb } from '../components/ItemCard'
import { Icon } from '../components/Icon'

const SEEN_KEY = 'tfx-impact-seen'

export function ImpactPage() {
  const { t, l } = useI18n()
  const store = useStore()
  const [from] = useState(() => Number(sessionStorage.getItem(SEEN_KEY) ?? 0) || Math.max(0, store.fixes - 1))

  useEffect(() => {
    sessionStorage.setItem(SEEN_KEY, String(store.fixes))
  }, [store.fixes])

  const fixed = items.filter((i) => {
    const s = store.itemState(i.id).status
    return s === 'fixed' || s === 'fixing'
  })

  return (
    <AccountLayout>
      <h1 className="h1 page-title">{t('impact.title')}</h1>
      <ImpactTiles fixes={store.fixes} from={Math.min(from, store.fixes)} />

      <section className="section">
        <h2 className="h3">{t('impact.history')}</h2>
        <div className="fix-history">
          {fixed.map((item) => {
            const state = store.itemState(item.id)
            const live = state.status === 'fixing'
            const content = (
              <>
                <ItemThumb item={itemById(item.id)!} size="s" />
                <div>
                  <p className="item-info__brand">{item.brand}</p>
                  <p className="item-info__name">{l(item.name)}</p>
                  <span className={`flag ${live ? 'flag--strong' : 'flag--subtle'}`}>
                    <Icon name={live ? 'scissors' : 'check'} size={14} />
                    {live ? t('item.status.fixing') : t('item.status.fixed')}
                  </span>
                </div>
              </>
            )
            return live ? (
              <Link key={item.id} to={`/fix/${item.id}/done/${state.bookingId}`} className="fix-history__row">
                {content}
                <Icon name="chevronRight" size={20} className="fix-history__chev" />
              </Link>
            ) : (
              <div key={item.id} className="fix-history__row">
                {content}
              </div>
            )
          })}
        </div>
      </section>

      <Link to="/myaccount/orders/o-recent" className="cta-band">
        <span className="cta-band__icon">
          <Icon name="scissors" />
        </span>
        <span className="cta-band__text">{t('impact.fixAgain')}</span>
        <Icon name="arrowRight" />
      </Link>
    </AccountLayout>
  )
}

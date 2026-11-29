import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { useStore } from '../../store'
import { isFixable, itemById } from '../../data/catalog'
import { alterationsByCategory, alterationTotal, split } from '../../data/alterations'
import { money } from '../../lib/format'
import { FlowBar } from '../../components/Layout'
import { ItemInfo, ItemThumb } from '../../components/ItemCard'
import { Icon } from '../../components/Icon'
import { fixGuard, useFix } from './context'
import { AlterationGlyph } from './glyphs'

export function PriceSplit({ total }: { total: number }) {
  const { t, lang } = useI18n()
  const s = split(total)
  if (!total) return null
  return (
    <span className="price-split">
      <span className="price-split__main">{s.youPay === 0 ? t('fix.freeForYou') : t('fix.youPay', { amount: money(s.youPay, lang) })}</span>
      <span className="price-split__sub">{t('fix.covered', { amount: money(s.covered, lang) })}</span>
    </span>
  )
}

export function FixWhat() {
  const { itemId = '' } = useParams()
  const navigate = useNavigate()
  const { t, l, lang } = useI18n()
  const store = useStore()
  const { alterations, setAlterations } = useFix()
  const item = itemById(itemId)
  if (!item || !isFixable(item)) return <Navigate to="/myaccount/orders" replace />
  const guard = fixGuard(store, item, new Date())
  if (guard) return <Navigate to={guard} replace />

  const options = alterationsByCategory[item.category]
  const chosen = alterations[item.id] ?? []
  const total = alterationTotal(item.category, chosen)
  const toggle = (id: string) => setAlterations(item.id, chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])

  return (
    <div className="flow">
      <FlowBar title={t('fix.title')} onBack={() => navigate(`/myaccount/orders/${item.orderId}`)} progress={0.2} />
      <div className="flow__body flow__body--narrow">
        <div className="fix-item">
          <ItemThumb item={item} size="m" />
          <ItemInfo item={item} showPrice={false} />
        </div>
        <h1 className="h2 flow__title">{t('fix.what')}</h1>
        <div className="alteration-grid">
          {options.map((option) => {
            const on = chosen.includes(option.id)
            return (
              <button key={option.id} className={`alteration${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggle(option.id)}>
                <span className="alteration__glyph">
                  <AlterationGlyph category={item.category} id={option.id} />
                </span>
                <span className="alteration__label">{l(option.label)}</span>
                <span className="alteration__price">{t('fix.est', { amount: money(option.price, lang) })}</span>
                <span className="alteration__check">
                  <Icon name="check" size={16} strokeWidth={2.2} />
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="flow-footer">
        <div className="flow-footer__inner">
          <PriceSplit total={total} />
          <button className="btn btn--primary flow-footer__cta" disabled={!chosen.length} onClick={() => navigate(`/fix/${item.id}/how`)}>
            {t('fix.continue')}
          </button>
        </div>
      </div>
    </div>
  )
}

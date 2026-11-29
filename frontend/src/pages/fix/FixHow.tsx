import { useEffect, useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { useStore } from '../../store'
import { itemById } from '../../data/catalog'
import { alterationTotal } from '../../data/alterations'
import { tailorOffers } from '../../lib/offers'
import { shortDate } from '../../lib/format'
import { FlowBar } from '../../components/Layout'
import { prefetchMap } from './prefetch'
import { Icon } from '../../components/Icon'
import { fixGuard, useFix } from './context'
import { PriceSplit } from './FixWhat'

export function FixHow() {
  const { itemId = '' } = useParams()
  const store = useStore()
  const { t, lang } = useI18n()
  useEffect(prefetchMap, [])
  const { alterations, origin } = useFix()
  const item = itemById(itemId)
  const offers = useMemo(() => tailorOffers(origin, new Date()), [origin])
  if (!item) return <Navigate to="/myaccount/orders" replace />
  const guard = fixGuard(store, item, new Date())
  if (guard) return <Navigate to={guard} replace />
  const chosen = alterations[item.id] ?? []
  if (!chosen.length) return <Navigate to={`/fix/${item.id}`} replace />

  const nearby = offers.filter((o) => o.travel.mode === 'walk' && o.readyBy)
  const fastest = [...nearby].sort((a, b) => a.readyBy!.getTime() - b.readyBy!.getTime())[0]
  const total = alterationTotal(item.category, chosen)

  return (
    <div className="flow">
      <FlowBar title={t('fix.title')} progress={0.4} />
      <div className="flow__body flow__body--wide">
        <h1 className="h2 flow__title">{t('fix.how')}</h1>
        <div className="path-grid">
          <Link to={`/fix/${item.id}/tailor`} className="path-card">
            <span className="path-card__media">
              <img src="/img/path-tailor.webp" alt="" />
            </span>
            <span className="path-card__body">
              <span className="path-card__title">
                {t('fix.tailor')}
                <Icon name="arrowRight" />
              </span>
              {fastest?.readyBy && (
                <span className="path-card__meta">
                  <Icon name="clock" size={18} />
                  {t('fix.tailorMeta', { date: shortDate(fastest.readyBy, lang), count: nearby.length })}
                </span>
              )}
              <PriceSplit total={total} />
            </span>
          </Link>
          <Link to={`/fix/${item.id}/diy`} className="path-card">
            <span className="path-card__media">
              <img src="/img/path-diy.webp" alt="" />
            </span>
            <span className="path-card__body">
              <span className="path-card__title">
                {t('fix.diy')}
                <Icon name="arrowRight" />
              </span>
              <span className="path-card__meta">
                <Icon name="needle" size={18} />
                {t('fix.diyMeta')}
              </span>
              <span className="path-card__chips">
                <span className="mini-chip">{t('diy.repair')}</span>
                <span className="mini-chip">{t('diy.class')}</span>
                <span className="mini-chip">{t('diy.video')}</span>
              </span>
            </span>
          </Link>
        </div>
      </div>
    </div>
  )
}

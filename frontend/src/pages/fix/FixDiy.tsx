import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { useStore } from '../../store'
import type { StringKey } from '../../i18n/strings'
import { itemById } from '../../data/catalog'
import { nextSession } from '../../lib/offers'
import { relativeDay, time } from '../../lib/format'
import { FlowBar } from '../../components/Layout'
import { prefetchMap } from './prefetch'
import { fixGuard } from './context'
import { Icon } from '../../components/Icon'

const TILES: Array<{ to: string; title: StringKey; meta: StringKey; image: string; kind?: 'repair' | 'class' }> = [
  { to: 'diy/repair', title: 'diy.repair', meta: 'diy.repairMeta', image: '/img/tile-repair-cafe.webp', kind: 'repair' },
  { to: 'diy/class', title: 'diy.class', meta: 'diy.classMeta', image: '/img/tile-sewing-class.webp', kind: 'class' },
  { to: 'videos', title: 'diy.video', meta: 'diy.videoMeta', image: '/img/tile-video-guide.webp' },
]

export function FixDiy() {
  const { itemId = '' } = useParams()
  const store = useStore()
  const { t, lang } = useI18n()
  useEffect(prefetchMap, [])
  const item = itemById(itemId)
  if (!item) return <Navigate to="/myaccount/orders" replace />
  const guard = fixGuard(store, item, new Date())
  if (guard) return <Navigate to={guard} replace />
  const now = new Date()

  return (
    <div className="flow">
      <FlowBar title={t('diy.title')} progress={0.5} />
      <div className="flow__body flow__body--wide">
        <h1 className="h2">{t('diy.title')}</h1>
        <p className="flow__intro">{t('diy.intro')}</p>
        <div className="diy-grid">
          {TILES.map((tile) => {
            const session = tile.kind ? nextSession(tile.kind, now) : null
            return (
              <Link key={tile.to} to={`/fix/${item.id}/${tile.to}`} className="diy-tile">
                <span className="diy-tile__media">
                  <img src={tile.image} alt="" />
                  {!tile.kind && (
                    <span className="diy-tile__play">
                      <Icon name="play" size={22} />
                    </span>
                  )}
                </span>
                <span className="diy-tile__body">
                  <span className="diy-tile__title">
                    {t(tile.title)}
                    <Icon name="arrowRight" size={20} />
                  </span>
                  <span className="diy-tile__meta">{t(tile.meta)}</span>
                  {session && (
                    <span className="diy-tile__next">
                      <Icon name="calendar" size={16} />
                      {relativeDay(session.start, now, lang)}, {time(session.start, lang)}
                    </span>
                  )}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { itemById } from '../../data/catalog'
import { alterationsByCategory } from '../../data/alterations'
import { guides } from '../../data/guides'
import { placeById } from '../../data/places'
import { longDate, time } from '../../lib/format'
import { useStore } from '../../store'
import { FlowBar } from '../../components/Layout'
import { ItemThumb } from '../../components/ItemCard'
import { Icon } from '../../components/Icon'
import { diyGuard, useFix } from './context'

const DIFFICULTY = { easy: 'video.easy', medium: 'video.medium', hard: 'video.hard' } as const

export function FixGuide() {
  const { itemId = '' } = useParams()
  const { t, l, lang } = useI18n()
  const store = useStore()
  const { alterations } = useFix()
  const storageKey = `tfx-guide-${itemId}`
  const [measures, setMeasures] = useState<Record<string, string>>(() => JSON.parse(localStorage.getItem(storageKey) ?? '{}'))
  const item = itemById(itemId)
  if (!item) return <Navigate to="/myaccount/orders" replace />
  const guard = diyGuard(store, item, new Date())
  if (guard) return <Navigate to={guard} replace />

  const state = store.itemState(item.id)
  const booking = state.status === 'fixing' ? store.bookingById(state.bookingId) : undefined
  const place = booking?.placeId ? placeById(booking.placeId) : undefined
  const start = booking?.start ? new Date(booking.start) : null
  const options = alterationsByCategory[item.category]
  const picked = booking?.alterations.length ? booking.alterations : (alterations[item.id] ?? [])
  const sections = options
    .filter((a) => !picked.length || picked.includes(a.id))
    .flatMap((a) => {
      const guide = guides.find((g) => g.id === a.guide)
      return guide ? [{ alteration: a, guide }] : []
    })
  const tools = [...new Set(sections.flatMap((s) => s.guide.tools[lang]))].filter((tool) => !place || !/machine|maschine/i.test(tool))

  const setMeasure = (id: string, value: string) => {
    const next = { ...measures, [id]: value }
    setMeasures(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  return (
    <div className="flow">
      <FlowBar title={t('guide.title')} progress={0.85} />
      <div className="flow__body flow__body--narrow guide-doc">
        <header className="guide-doc__head">
          <ItemThumb item={item} size="s" />
          <div className="guide-doc__title">
            <h1 className="h2">{t('guide.title')}</h1>
            <p>{t('guide.for', { item: `${item.brand} ${l(item.name)}` })}</p>
            {place && start && (
              <p className="muted small">
                {place.name} · {longDate(start, lang)}, {time(start, lang)}
              </p>
            )}
          </div>
          <button className="btn btn--secondary btn--sm guide-doc__print" onClick={() => window.print()}>
            <Icon name="print" size={18} />
            {t('guide.print')}
          </button>
        </header>

        <section className="guide-doc__section">
          <h2 className="h4">{t('guide.bring')}</h2>
          <ul className="guide-doc__checks">
            <li>{t('guide.bringItem', { item: l(item.name) })}</li>
            {booking && <li>{t('guide.bringVoucher')}</li>}
            {tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </section>

        <section className="guide-doc__section">
          <h2 className="h4">{t('guide.measure')}</h2>
          <div className="guide-doc__measures">
            {sections.map(({ alteration }) => (
              <label key={alteration.id} className="guide-doc__measure">
                <span>{l(alteration.label)}</span>
                <input
                  type="text"
                  value={measures[alteration.id] ?? ''}
                  placeholder={t('guide.measureHint')}
                  onChange={(e) => setMeasure(alteration.id, e.target.value)}
                />
              </label>
            ))}
          </div>
        </section>

        {sections.map(({ alteration, guide }) => {
          const video = guide.videos[lang] ?? guide.videos.en ?? guide.videos.de!
          return (
            <section key={alteration.id} className="guide-doc__section guide-doc__job">
              <div className="guide-doc__job-head">
                <div>
                  <h2 className="h3">{l(alteration.label)}</h2>
                  <p className="muted small">
                    {l(guide.title)} · {t(DIFFICULTY[guide.difficulty])} · ~{t('video.minutes', { minutes: guide.minutes })}
                  </p>
                </div>
                <Link to={`/fix/${item.id}/video/${guide.id}`} className="arrow-link guide-doc__video">
                  <Icon name="play" size={16} />
                  {t('guide.video')}
                </Link>
              </div>
              <ol className="guide-doc__steps">
                {guide.steps[lang].map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="print-only muted small">
                {video.channel}: youtube.com/watch?v={video.youtubeId}
              </p>
            </section>
          )
        })}

        <section className="guide-doc__section">
          <h2 className="h4">{t('guide.ask')}</h2>
          <ul className="guide-doc__asks">
            <li>{t('guide.ask1')}</li>
            <li>{t('guide.ask2')}</li>
            <li>{t('guide.ask3')}</li>
          </ul>
        </section>
      </div>
    </div>
  )
}

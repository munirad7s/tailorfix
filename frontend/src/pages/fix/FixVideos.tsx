import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { itemById } from '../../data/catalog'
import { alterationsByCategory } from '../../data/alterations'
import { guides, type Guide } from '../../data/guides'
import { useStore } from '../../store'
import { FlowBar } from '../../components/Layout'
import { ImpactTiles } from '../../components/ImpactTiles'
import { Icon } from '../../components/Icon'
import { diyGuard, useFix } from './context'

function videoFor(guide: Guide, lang: 'en' | 'de') {
  return guide.videos[lang] ?? guide.videos.en ?? guide.videos.de!
}

function GuideCard({ guide, to }: { guide: Guide; to: string }) {
  const { t, l, lang } = useI18n()
  const video = videoFor(guide, lang)
  return (
    <Link to={to} className="guide-card">
      <span className="guide-card__thumb">
        <img src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`} alt="" loading="lazy" />
        <span className="guide-card__play">
          <Icon name="play" size={20} />
        </span>
        {video.durationMin && <span className="guide-card__duration">{t('video.minutes', { minutes: video.durationMin })}</span>}
      </span>
      <span className="guide-card__title">{l(guide.title)}</span>
      <span className="guide-card__meta">
        {t(guide.difficulty === 'easy' ? 'video.easy' : guide.difficulty === 'medium' ? 'video.medium' : 'video.hard')} · ~
        {t('video.minutes', { minutes: guide.minutes })}
      </span>
    </Link>
  )
}

export function FixVideos() {
  const { itemId = '' } = useParams()
  const { t, l } = useI18n()
  const { alterations } = useFix()
  const store = useStore()
  const item = itemById(itemId)
  if (!item) return <Navigate to="/myaccount/orders" replace />
  const guard = diyGuard(store, item, new Date())
  if (guard) return <Navigate to={guard} replace />
  const state = store.itemState(item.id)
  const booked = state.status === 'fixing' ? store.bookingById(state.bookingId)?.alterations : undefined
  const chosen = booked?.length ? booked : (alterations[item.id] ?? [])
  const options = alterationsByCategory[item.category]
  const primaryIds = new Set(options.filter((o) => chosen.length === 0 || chosen.includes(o.id)).map((o) => o.guide))
  const mine = guides.filter((g) => primaryIds.has(g.id))
  const more = guides.filter((g) => !primaryIds.has(g.id))

  return (
    <div className="flow">
      <FlowBar title={t('videos.title')} progress={0.7} />
      <div className="flow__body flow__body--wide">
        <h1 className="h2 flow__title">{t('videos.forYou', { item: l(item.name) })}</h1>
        <div className="guide-grid">
          {mine.map((g) => (
            <GuideCard key={g.id} guide={g} to={`/fix/${item.id}/video/${g.id}`} />
          ))}
        </div>
        <h2 className="h3 guide-more">{t('videos.more')}</h2>
        <div className="guide-grid guide-grid--small">
          {more.map((g) => (
            <GuideCard key={g.id} guide={g} to={`/fix/${item.id}/video/${g.id}`} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function FixVideo() {
  const { itemId = '', guideId = '' } = useParams()
  const navigate = useNavigate()
  const { t, l, lang } = useI18n()
  const store = useStore()
  const { alterations } = useFix()
  const item = itemById(itemId)
  const guide = guides.find((g) => g.id === guideId)
  const [videoLang, setVideoLang] = useState<'en' | 'de'>(() => (guide?.videos[lang] ? lang : 'en'))
  const storageKey = `tfx-steps-${guideId}`
  const [done, setDone] = useState<number[]>(() => JSON.parse(localStorage.getItem(storageKey) ?? '[]'))
  const [finished, setFinished] = useState(false)
  const [fixesBefore] = useState(store.fixes)
  if (!item || !guide) return <Navigate to="/myaccount/orders" replace />
  const guard = finished ? null : diyGuard(store, item, new Date())
  if (guard) return <Navigate to={guard} replace />
  const video = guide.videos[videoLang] ?? videoFor(guide, lang)
  const steps = guide.steps[lang]

  const toggleStep = (i: number) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i]
    setDone(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  const finish = () => {
    if (store.itemState(item.id).status === 'delivered') store.completeDiy(item.id, alterations[item.id] ?? [])
    setFinished(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (finished) {
    return (
      <div className="flow">
        <FlowBar title={t('videos.title')} progress={1} onBack={() => navigate(`/myaccount/orders/${item.orderId}`)} />
        <div className="flow__body flow__body--narrow done">
          <div className="done__check">
            <svg viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-15" />
            </svg>
          </div>
          <h1 className="h1">{t('video.doneTitle')}</h1>
          <section className="done__impact">
            <h2 className="h3">{t('done.impact')}</h2>
            <ImpactTiles fixes={store.fixes} from={fixesBefore} />
          </section>
          <Link to={`/myaccount/orders/${item.orderId}`} className="btn btn--primary btn--block">
            {t('done.toOrder')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flow">
      <FlowBar title={l(guide.title)} progress={0.85} />
      <div className="flow__body flow__body--split">
        <div className="video-main">
          <div className="video-frame">
            <iframe
              key={video.youtubeId}
              src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&modestbranding=1&playsinline=1`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="video-head">
            <div>
              <h1 className="h3">{l(guide.title)}</h1>
              <p className="muted small">
                {video.channel} · {t(guide.difficulty === 'easy' ? 'video.easy' : guide.difficulty === 'medium' ? 'video.medium' : 'video.hard')} · ~
                {t('video.minutes', { minutes: guide.minutes })}
              </p>
            </div>
            {guide.videos.en && guide.videos.de && (
              <div className="segmented" role="radiogroup" aria-label={t('video.lang')}>
                {(['en', 'de'] as const).map((code) => (
                  <button key={code} className={videoLang === code ? 'is-active' : ''} onClick={() => setVideoLang(code)}>
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
          </div>
          <h2 className="h4 book-label">{t('video.need')}</h2>
          <div className="chip-row chip-row--wrap">
            {guide.tools[lang].map((tool) => (
              <span key={tool} className="mini-chip mini-chip--lg">
                {tool}
              </span>
            ))}
          </div>
        </div>
        <aside className="video-steps">
          <h2 className="h4">{t('video.steps')}</h2>
          <ol>
            {steps.map((step, i) => {
              const on = done.includes(i)
              return (
                <li key={i}>
                  <button className={`step${on ? ' is-done' : ''}`} onClick={() => toggleStep(i)} aria-pressed={on}>
                    <span className="step__num">{on ? <Icon name="check" size={16} strokeWidth={2.2} /> : i + 1}</span>
                    <span>{step}</span>
                  </button>
                </li>
              )
            })}
          </ol>
          <button className="btn btn--primary btn--block btn--fit" onClick={finish}>
            <Icon name="check" size={20} />
            {t('video.done')}
          </button>
        </aside>
      </div>
    </div>
  )
}

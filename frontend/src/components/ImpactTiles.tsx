import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { equivalents, impactFor } from '../data/impact'
import { number } from '../lib/format'

function useCountUp(target: number, from: number, duration = 1400) {
  const [value, setValue] = useState(from)
  const start = useRef<number | null>(null)
  useEffect(() => {
    start.current = null
    let frame = 0
    const tick = (now: number) => {
      if (start.current === null) start.current = now
      const progress = Math.min(1, (now - start.current) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(from + (target - from) * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, from, duration])
  return value
}

function EquivalentIcon({ id }: { id: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (id) {
    case 'kg':
      return (
        <svg viewBox="0 0 48 48" className="eq-icon eq-icon--leaf" aria-hidden="true">
          <path pathLength={1} className="draw" d="M12 37c0-15 9-25 26-25 0 17-10 26-25 26" {...common} />
          <path pathLength={1} className="draw draw--late" d="M11 38l15-15" {...common} />
        </svg>
      )
    case 'phone':
      return (
        <svg viewBox="0 0 48 48" className="eq-icon eq-icon--phone" aria-hidden="true">
          <rect pathLength={1} className="draw" x="15" y="6" width="18" height="36" rx="3.5" {...common} />
          <rect className="battery" x="19" y="13" width="10" height="22" rx="1.5" fill="currentColor" />
          <path pathLength={1} className="draw draw--late" d="M22 38h4" {...common} />
        </svg>
      )
    case 'car':
      return (
        <svg viewBox="0 0 48 48" className="eq-icon eq-icon--car" aria-hidden="true">
          <g className="car-body">
            <path pathLength={1} className="draw" d="M7 30v-5l4-8h20l6 8h4v5H7Z" {...common} />
            <circle pathLength={1} className="draw draw--late" cx="15" cy="31" r="3.5" {...common} />
            <circle pathLength={1} className="draw draw--late" cx="33" cy="31" r="3.5" {...common} />
          </g>
          <path className="road" d="M4 39h40" {...common} strokeDasharray="4 4" />
        </svg>
      )
    case 'coffee':
      return (
        <svg viewBox="0 0 48 48" className="eq-icon eq-icon--coffee" aria-hidden="true">
          <path pathLength={1} className="draw" d="M11 20h22v9a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9v-9Zm22 3h3a4 4 0 0 1 0 8h-3.5" {...common} />
          <path className="steam" d="M18 15c-2-2 2-4 0-6M24 15c-2-2 2-4 0-6" {...common} />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 48 48" className="eq-icon eq-icon--shower" aria-hidden="true">
          <path pathLength={1} className="draw" d="M14 40V12a5 5 0 0 1 10 0v2m-6 2h12a6 6 0 0 0-12 0Z" {...common} />
          <path className="drop d1" d="M19 23v3" {...common} />
          <path className="drop d2" d="M24 23v3" {...common} />
          <path className="drop d3" d="M29 23v3" {...common} />
        </svg>
      )
  }
}

export function ImpactTiles({ fixes, from }: { fixes: number; from?: number }) {
  const { t, l, lang } = useI18n()
  const target = impactFor(fixes)
  const start = impactFor(from ?? fixes)
  const co2 = useCountUp(target.co2Kg, start.co2Kg)
  const minutes = useCountUp(target.minutes, start.minutes)
  const clothes = useCountUp(target.clothes, start.clothes)
  const [index, setIndex] = useState(0)

  const cycle = [{ id: 'kg', value: co2, digits: 1, unit: t('impact.kg') }].concat(
    equivalents.map((e) => ({ id: e.id, value: (co2 * 1000) / e.gramsPerUnit, digits: e.digits, unit: l(e.unit) })),
  )

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % cycle.length), 3200)
    return () => window.clearInterval(timer)
  }, [cycle.length])

  const current = cycle[index]
  const hours = minutes >= 90
  return (
    <div className="impact-tiles">
      <div className="impact-tile impact-tile--co2">
        <p className="impact-tile__title">{t('impact.co2')}</p>
        <div className="impact-tile__visual" key={current.id}>
          <EquivalentIcon id={current.id} />
        </div>
        <p className="impact-tile__value" key={`v-${current.id}`}>
          {number(current.value, lang, current.digits)}
          <span>{current.unit}</span>
        </p>
        <div className="impact-tile__dots" aria-hidden="true">
          {cycle.map((c, i) => (
            <i key={c.id} className={i === index ? 'is-on' : ''} />
          ))}
        </div>
      </div>
      <div className="impact-tile">
        <p className="impact-tile__title">{t('impact.time')}</p>
        <div className="impact-tile__visual">
          <svg viewBox="0 0 48 48" className="eq-icon eq-icon--hourglass" aria-hidden="true">
            <g className="hourglass" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 8h20M14 40h20M16 8c0 9 8 10 8 16s-8 7-8 16M32 8c0 9-8 10-8 16s8 7 8 16" />
              <path className="sand" d="M19 36c2-3 8-3 10 0" />
            </g>
          </svg>
        </div>
        <p className="impact-tile__value">
          {hours ? number(minutes / 60, lang, Math.abs(minutes / 60 - Math.round(minutes / 60)) < 0.05 ? 0 : 1) : number(minutes, lang)}
          <span>{hours ? t('impact.hours') : t('impact.minutes')}</span>
        </p>
      </div>
      <div className="impact-tile">
        <p className="impact-tile__title">{t('impact.clothes')}</p>
        <div className="impact-tile__visual">
          <svg viewBox="0 0 48 48" className="eq-icon eq-icon--hanger" aria-hidden="true">
            <path
              className="hanger"
              d="M24 15a4 4 0 1 1 4-4c0 2.5-4 3-4 6.5L7.5 31.5A2.5 2.5 0 0 0 9 36h30a2.5 2.5 0 0 0 1.5-4.5L24 17.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="impact-tile__value">
          {number(clothes, lang)}
          <span>{t('impact.items')}</span>
        </p>
      </div>
    </div>
  )
}

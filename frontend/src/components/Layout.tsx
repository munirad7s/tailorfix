import { useEffect, useRef, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import type { StringKey } from '../i18n/strings'
import { Icon } from './Icon'
import { resetDemo } from '../lib/resetDemo'

type NavEntry = { to?: string; key: StringKey }
const GROUPS: Array<{ title: StringKey; entries: NavEntry[] }> = [
  {
    title: 'nav.group.account',
    entries: [
      { to: '/myaccount', key: 'account.overview' },
      { key: 'account.notifications' },
      { to: '/myaccount/orders', key: 'account.orders' },
      { key: 'account.plus' },
      { to: '/returns', key: 'account.returnItem' },
      { to: '/myaccount/returns', key: 'account.returns' },
      { to: '/myaccount/impact', key: 'account.impact' },
      { key: 'account.sellBack' },
      { key: 'account.details' },
      { key: 'account.addresses' },
      { key: 'account.giftCards' },
      { key: 'account.newsletters' },
    ],
  },
  { title: 'nav.group.own', entries: [{ key: 'account.fashion' }, { key: 'account.beautyOwn' }] },
  { title: 'nav.group.yours', entries: [{ key: 'account.sizes' }, { key: 'account.brands' }] },
  { title: 'nav.group.more', entries: [{ key: 'account.help' }] },
]

const TABS: NavEntry[] = GROUPS[0].entries.filter((e) => e.to)

function AccountTabs() {
  const { t } = useI18n()
  const location = useLocation()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const active = ref.current?.querySelector<HTMLElement>('.is-active')
    if (active && ref.current) ref.current.scrollLeft = active.offsetLeft - 16
  }, [location.pathname])
  return (
    <div className="account-tabs" ref={ref}>
      {TABS.map((tab) => (
        <NavLink key={tab.key} to={tab.to!} end={tab.to === '/myaccount'} className={({ isActive }) => `account-tab${isActive ? ' is-active' : ''}`}>
          {t(tab.key)}
        </NavLink>
      ))}
    </div>
  )
}

export function AccountLayout({ children, active }: { children: ReactNode; active?: string }) {
  const { t } = useI18n()
  return (
    <>
      <AccountTabs />
      <div className="page account">
        <aside className="account__nav" aria-label={t('nav.group.account')}>
          {GROUPS.map((group) => (
            <div key={group.title} className="account__group">
              <p className="account__group-title">{t(group.title)}</p>
              <ul>
                {group.entries.map((entry) => (
                  <li key={entry.key}>
                    {entry.to ? (
                      <NavLink
                        to={entry.to}
                        end
                        className={({ isActive }) => `account__link${isActive || active === entry.to ? ' is-active' : ''}`}
                      >
                        {t(entry.key)}
                      </NavLink>
                    ) : (
                      <span className="account__link is-inert">{t(entry.key)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <button className="account__reset" onClick={resetDemo}>
            <Icon name="return" size={16} />
            {t('demo.reset')}
          </button>
        </aside>
        <main className="account__main">{children}</main>
      </div>
    </>
  )
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="back-link">
      <Icon name="chevronLeft" size={20} />
      {label}
    </Link>
  )
}

export function FlowBar({ title, onBack, progress }: { title: string; onBack?: () => void; progress?: number }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  return (
    <div className="flowbar">
      <div className="flowbar__inner">
        <button className="icon-btn" aria-label={t('a11y.back')} onClick={onBack ?? (() => navigate(-1))}>
          <Icon name="chevronLeft" />
        </button>
        <span className="flowbar__title">{title}</span>
        <span className="flowbar__spacer" />
      </div>
      {progress !== undefined && (
        <div className="flowbar__progress">
          <span style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, progress))})` }} />
        </div>
      )}
    </div>
  )
}

export function useScrollTop(dep: unknown) {
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [dep])
}

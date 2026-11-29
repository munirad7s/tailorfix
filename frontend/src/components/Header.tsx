import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n, type Lang } from '../i18n'
import type { StringKey } from '../i18n/strings'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Sheet } from './Sheet'

const GENDERS: StringKey[] = ['nav.women', 'nav.men', 'nav.kids', 'nav.sell']
const CATEGORIES: StringKey[] = [
  'cat.new',
  'cat.clothing',
  'cat.shoes',
  'cat.accessories',
  'cat.sport',
  'cat.beauty',
  'cat.designer',
  'cat.home',
  'cat.streetwear',
  'cat.preowned',
]

function LanguageMenu() {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState<Lang>(lang)

  return (
    <>
      <button
        className="icon-btn lang__btn"
        aria-label={t('lang.title')}
        onClick={() => {
          setChoice(lang)
          setOpen(true)
        }}
      >
        <span className="lang__code">{lang.toUpperCase()}</span>
        <Icon name="globe" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label={t('lang.title')}>
        <div className="lang-dialog">
          <h2 className="lang-dialog__title">{t('lang.title')}</h2>
          {(['de', 'en'] as Lang[]).map((code) => (
            <label key={code} className="radio-row">
              <input type="radio" name="lang" checked={choice === code} onChange={() => setChoice(code)} />
              <span className="radio" />
              <span>{code === 'en' ? 'English' : 'Deutsch'}</span>
            </label>
          ))}
          <div className="lang-dialog__actions">
            <button className="btn btn--secondary" onClick={() => setOpen(false)}>
              {t('lang.cancel')}
            </button>
            <button
              className="btn btn--primary"
              onClick={() => {
                setLang(choice)
                setOpen(false)
              }}
            >
              {t('lang.save')}
            </button>
          </div>
        </div>
      </Sheet>
    </>
  )
}

function Actions() {
  const { t } = useI18n()
  return (
    <div className="header__actions">
      <LanguageMenu />
      <Link to="/myaccount" className="icon-btn" aria-label={t('header.account')}>
        <Icon name="user" />
      </Link>
      <span className="icon-btn" aria-label={t('header.wishlist')}>
        <Icon name="heart" />
      </span>
      <span className="icon-btn" aria-label={t('header.bag')}>
        <Icon name="bag" />
      </span>
    </div>
  )
}

export function Header() {
  const { t } = useI18n()
  return (
    <header className="header">
      <div className="header__inner">
        <div className="header__row header__row--top">
          <nav className="header__genders" aria-label="Shop">
            {GENDERS.map((key, i) => (
              <span key={key} className={`gender-pill${i === 0 ? ' is-active' : ''}`}>
                {t(key)}
              </span>
            ))}
          </nav>
          <Link to="/myaccount/orders" className="header__logo" aria-label="Zalando">
            <Logo />
          </Link>
          <Actions />
        </div>
        <div className="header__row header__row--nav">
          <nav className="header__cats" aria-label={t('a11y.categories')}>
            {CATEGORIES.map((key) => (
              <span key={key} className="cat-link">
                {t(key)}
              </span>
            ))}
          </nav>
          <label className="search search--desktop">
            <input placeholder={t('header.search')} aria-label={t('header.search')} />
            <Icon name="search" size={20} />
          </label>
        </div>
        <div className="header__row header__row--mobile-search">
          <button className="icon-btn" aria-label={t('header.menu')}>
            <Icon name="menu" />
          </button>
          <label className="search search--mobile">
            <Icon name="search" size={20} />
            <input placeholder={t('header.search')} aria-label={t('header.search')} />
          </label>
        </div>
      </div>
    </header>
  )
}

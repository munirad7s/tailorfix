import { useI18n } from '../i18n'
import type { StringKey } from '../i18n/strings'
import { Icon } from './Icon'
import { resetDemo } from '../lib/resetDemo'

const COLUMNS: Array<{ title: StringKey; links: StringKey[] }> = [
  { title: 'footer.help', links: ['footer.helpTopics', 'footer.invoice', 'footer.returnOrder', 'footer.track', 'footer.sizes'] },
  { title: 'footer.vouchers', links: ['footer.giftCards'] },
  { title: 'footer.about', links: ['footer.careers', 'footer.press', 'footer.sustainability'] },
]

export function Footer() {
  const { t } = useI18n()
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__grid">
          {COLUMNS.map((col) => (
            <div key={col.title} className="footer__col">
              <p className="footer__title">{t(col.title)}</p>
              <ul>
                {col.links.map((key) => (
                  <li key={key}>{t(key)}</li>
                ))}
              </ul>
            </div>
          ))}
          <div className="footer__col">
            <p className="footer__title">{t('footer.partners')}</p>
            <div className="footer__partners">
              <span className="partner-chip">DHL</span>
              <span className="partner-chip">Hermes</span>
            </div>
            <p className="footer__title footer__title--spaced">{t('footer.benefits')}</p>
            <ul className="footer__benefits">
              <li>
                <Icon name="box" size={20} />
                {t('footer.freeShipping')}
              </li>
              <li>
                <Icon name="return" size={20} />
                {t('footer.returns')}
              </li>
              <li>
                <Icon name="ticket" size={20} />
                {t('footer.payment')}
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__legal">
          <span>{t('footer.imprint')}</span>
          <span>{t('footer.privacy')}</span>
          <span>{t('footer.terms')}</span>
          <button className="footer__reset" onClick={resetDemo}>
            <Icon name="return" size={16} />
            {t('demo.reset')}
          </button>
        </div>
      </div>
    </footer>
  )
}

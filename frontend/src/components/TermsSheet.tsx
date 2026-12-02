import { useI18n } from '../i18n'
import type { StringKey } from '../i18n/strings'
import { ZALANDO_COVERS } from '../data/alterations'
import { money } from '../lib/format'
import { Sheet } from './Sheet'

const POINTS: StringKey[] = ['terms.keep', 'terms.cancel', 'terms.cover', 'terms.voucher', 'terms.work', 'terms.law']

export function TermsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useI18n()
  return (
    <Sheet open={open} onClose={onClose} label={t('terms.title')}>
      <div className="terms">
        <h2 className="h3">{t('terms.title')}</h2>
        <ol className="terms__list">
          {POINTS.map((key) => (
            <li key={key}>{t(key, { amount: money(ZALANDO_COVERS, lang) })}</li>
          ))}
        </ol>
        <button className="btn btn--primary btn--block" onClick={onClose}>
          {t('terms.ok')}
        </button>
      </div>
    </Sheet>
  )
}

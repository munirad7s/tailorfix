import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { Icon } from '../../components/Icon'

export function PrepLinks({ itemId }: { itemId: string }) {
  const { t } = useI18n()
  return (
    <div className="prep-links">
      <Link to={`/fix/${itemId}/videos`} className="btn btn--secondary">
        <Icon name="play" size={20} />
        {t('prep.videos')}
      </Link>
      <Link to={`/fix/${itemId}/guide`} className="btn btn--secondary">
        <Icon name="book" size={20} />
        {t('prep.guide')}
      </Link>
    </div>
  )
}

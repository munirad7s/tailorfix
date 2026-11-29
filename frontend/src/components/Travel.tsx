import { useI18n } from '../i18n'
import type { Travel } from '../lib/geo'
import { Icon } from './Icon'

export function TravelLabel({ travel }: { travel: Travel }) {
  const { t } = useI18n()
  return (
    <span className="travel">
      <Icon name={travel.mode === 'walk' ? 'walk' : 'tram'} size={16} />
      {t(travel.mode === 'walk' ? 'travel.walk' : 'travel.tram', { minutes: travel.minutes })}
    </span>
  )
}

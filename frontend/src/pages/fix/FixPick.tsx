import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { isFixable, itemById, orderDates, orders } from '../../data/catalog'
import { useStore } from '../../store'
import { FlowBar } from '../../components/Layout'
import { ItemInfo, ItemThumb } from '../../components/ItemCard'
import { Icon } from '../../components/Icon'

export function FixPick() {
  const { t } = useI18n()
  const store = useStore()
  const now = new Date()
  const candidates = orders
    .filter((o) => orderDates(o, now).returnOpen)
    .flatMap((o) => o.itemIds)
    .map((id) => itemById(id)!)
    .filter((item) => isFixable(item) && store.itemState(item.id).status === 'delivered')

  return (
    <div className="flow">
      <FlowBar title={t('fix.title')} progress={0.1} />
      <div className="flow__body flow__body--narrow">
        <h1 className="h2 flow__title">{t('fix.pickTitle')}</h1>
        <div className="pick-list">
          {candidates.map((item) => (
            <Link key={item.id} to={`/fix/${item.id}`} className="pick-row">
              <ItemThumb item={item} size="m" />
              <ItemInfo item={item} />
              <Icon name="chevronRight" className="pick-row__chev" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { itemById } from '../../data/catalog'
import { placeById } from '../../data/places'
import { downloadIcs } from '../../lib/ics'
import { longDate, money, shortDate, time } from '../../lib/format'
import { useStore } from '../../store'
import { FlowBar } from '../../components/Layout'
import { ImpactTiles } from '../../components/ImpactTiles'
import { Icon } from '../../components/Icon'
import { Qr } from '../../components/Qr'
import { Logo } from '../../components/Logo'
import { PrepLinks } from './PrepLinks'

export function FixDone() {
  const { itemId = '', bookingId = '' } = useParams()
  const { t, l, lang } = useI18n()
  const navigate = useNavigate()
  const store = useStore()
  const booking = store.bookingById(bookingId)
  const item = itemById(itemId)
  const [fresh] = useState(() => booking && Date.now() - new Date(booking.createdAt).getTime() < 60_000)
  const walletKey = `tfx-wallet-${bookingId}`
  const [inWallet, setInWallet] = useState(() => localStorage.getItem(walletKey) === '1')
  if (!booking || !item) return <Navigate to="/myaccount/orders" replace />
  const place = booking.placeId ? placeById(booking.placeId) : undefined
  const start = booking.start ? new Date(booking.start) : null
  const end = booking.end ? new Date(booking.end) : null
  const isTailor = booking.method === 'tailor'

  return (
    <div className="flow">
      <FlowBar title={t('fix.title')} progress={1} onBack={() => navigate(`/myaccount/orders/${item.orderId}`)} />
      <div className="flow__body flow__body--narrow done">
        <div className="done__check">
          <svg viewBox="0 0 52 52" aria-hidden="true">
            <circle cx="26" cy="26" r="24" />
            <path d="M15 27l7 7 15-15" />
          </svg>
        </div>
        <h1 className="h1">{isTailor ? t('done.title') : t('done.titleDiy')}</h1>
        {place && start && (
          <p className="done__when">
            <strong>
              {longDate(start, lang)}, {time(start, lang)}
            </strong>
            <span>{place.name}</span>
            <span className="muted">{place.address}</span>
          </p>
        )}

        <div className="voucher">
          <div className="voucher__head">
            <Logo height={18} />
            <span className="voucher__amount">
              {booking.covered ? money(booking.covered, lang) : place?.price && !place.priceEur ? l(place.price) : t('fix.freeForYou')}
            </span>
          </div>
          <div className="voucher__body">
            <Qr value={`ZALANDO MAKE IT FIT ${booking.voucher}`} size={148} />
            <div className="voucher__text">
              <p className="voucher__label">{t('done.voucher')}</p>
              <p className="voucher__code">{booking.voucher}</p>
              {place && <p className="muted small">{t('done.voucherInfo', { place: place.name })}</p>}
              <p className="voucher__item">
                {item.brand} · {l(item.name)}
              </p>
              {booking.readyBy && (
                <p className="voucher__ready">
                  <Icon name="clock" size={16} />
                  {t('book.readyBy', { date: shortDate(new Date(booking.readyBy), lang) })}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="done__actions">
          <button
            className={`btn ${inWallet ? 'btn--secondary' : 'btn--primary'} wallet-btn`}
            aria-pressed={inWallet}
            onClick={() => {
              localStorage.setItem(walletKey, '1')
              setInWallet(true)
            }}
          >
            <Icon name={inWallet ? 'check' : 'wallet'} size={20} />
            {inWallet ? t('done.walletAdded') : t('done.wallet')}
          </button>
          {place && start && end && (
            <button
              className="btn btn--secondary"
              onClick={() =>
                downloadIcs({
                  title: `${isTailor ? t('book.title') : l({ en: 'Sewing', de: 'Nähen' })}: ${item.brand} ${l(item.name)}`,
                  start,
                  end,
                  location: `${place.name}, ${place.address}`,
                  description: `${t('done.voucher')}: ${booking.voucher}`,
                })
              }
            >
              <Icon name="calendar" size={20} />
              {t('done.calendar')}
            </button>
          )}
          {place && (
            <a
              className="btn btn--secondary"
              href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}&travelmode=walking`}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="route" size={20} />
              {t('done.route')}
            </a>
          )}
        </div>

        {!isTailor && (
          <section className="done__prep">
            <h2 className="h3">{t('done.prepare')}</h2>
            <PrepLinks itemId={item.id} />
          </section>
        )}

        <section className="done__impact">
          <h2 className="h3">{t('done.impact')}</h2>
          <ImpactTiles fixes={store.fixes} from={fresh ? store.fixes - 1 : store.fixes} />
        </section>

        <Link to={`/myaccount/orders/${item.orderId}`} className="btn btn--primary btn--block">
          {t('done.toOrder')}
        </Link>
      </div>
    </div>
  )
}

import { ClipboardCopy, Gift, Heart, Wallet } from 'lucide-react'
import { BABY_SHOWER_BRANDS, getGiftAvailability, getGiftBrand, getGiftSize } from '../../lib/babyShower'

const formatDateTime = (value) => {
  const date = typeof value?.toDate === 'function'
    ? value.toDate()
    : value?.seconds
      ? new Date(value.seconds * 1000)
      : value
        ? new Date(value)
        : null
  if (!date || Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

const getBrandCount = (giftBrandCounts, size, brandId) => (
  giftBrandCounts?.[size]?.[brandId] ?? 0
)

export default function BabyShowerResults({
  form,
  summary,
  entries,
  entriesPage,
  entriesLoading,
  filteredEntryTotal,
  entriesHasMore,
  onPreviousPage,
  onNextPage,
  onCopyLink,
  copied,
}) {
  const availability = getGiftAvailability(form.giftCounts, form.giftLimits)
  const giftBrandCounts = summary.giftBrandCounts ?? {}
  const pixCount = summary.pixCount ?? 0
  const diaperCount = Math.max((summary.total ?? 0) - pixCount, 0)
  const totalLimit = availability.reduce((total, item) => total + item.limit, 0)
  const totalReserved = availability.reduce((total, item) => total + item.reserved, 0)
  const brandTotals = BABY_SHOWER_BRANDS.map((brand) => ({
    ...brand,
    count: availability.reduce(
      (total, item) => total + getBrandCount(giftBrandCounts, item.id, brand.id),
      0,
    ),
  }))

  return (
    <div className="baby-results">
      <div className="baby-results__stats">
        <article className="baby-results__stat baby-results__stat--primary">
          <span className="fala-eyebrow">PRESENTES RESERVADOS</span>
          <strong>{summary.total ?? 0}</strong>
          <small>{pixCount} via Pix · {diaperCount} fralda{diaperCount === 1 ? '' : 's'}</small>
        </article>
        <article className="baby-results__stat">
          <span className="fala-eyebrow">FRALDAS RESERVADAS</span>
          <strong>{totalReserved}<em>/{totalLimit}</em></strong>
          <small>{Math.max(totalLimit - totalReserved, 0)} ainda disponíveis</small>
        </article>
        {brandTotals.map((brand) => (
          <article className="baby-results__stat baby-results__stat--brand" key={brand.id}>
            <div className="baby-results__brand-header">
              <img 
                src={brand.image} 
                alt={brand.name} 
                className="baby-results__brand-image--stat"
                loading="lazy"
              />
              <span className="fala-eyebrow">{brand.name.toUpperCase()}</span>
            </div>
            <strong>{brand.count}</strong>
            <small>{brand.count === 1 ? 'pacote escolhido' : 'pacotes escolhidos'}</small>
          </article>
        ))}
      </div>

      <div className="baby-results__stock">
        {availability.map((item) => (
          <article className={`baby-results__size${item.isFull ? ' is-full' : ''}`} key={item.id}>
            <div className="baby-results__size-heading">
              <span className="baby-results__size-label">{item.label}</span>
              <div>
                <strong>{item.name}</strong>
                <small>{item.hint}</small>
              </div>
              <span className="baby-results__size-count">
                {item.reserved}/{item.limit}
              </span>
            </div>
            <div className="baby-results__meter" aria-hidden="true">
              <span style={{ width: `${item.percent}%` }} />
            </div>
            <div className="baby-results__brands">
              {BABY_SHOWER_BRANDS.map((brand) => (
                <span key={brand.id} className="baby-results__brand">
                  <img 
                    src={brand.image} 
                    alt={brand.name} 
                    className="baby-results__brand-image"
                    loading="lazy"
                  />
                  <span className="baby-results__brand-count">{getBrandCount(giftBrandCounts, item.id, brand.id)}</span>
                </span>
              ))}
              <strong>{item.isFull ? 'Esgotado' : `${item.remaining} restantes`}</strong>
            </div>
          </article>
        ))}
      </div>

      <section className="baby-reservations" aria-labelledby="baby-reservations-title">
        <div className="baby-reservations__heading">
          <div>
            <p className="fala-eyebrow">LISTA DE PRESENTES</p>
            <h3 id="baby-reservations-title">Quem já reservou</h3>
          </div>
          <span>{filteredEntryTotal} {filteredEntryTotal === 1 ? 'reserva' : 'reservas'}</span>
        </div>

        {!entries.length ? (
          <div className="voice-results-empty baby-reservations__empty">
            {pixCount ? <Heart size={23} /> : <Gift size={23} />}
            <p>Ainda não há reservas nesta página. Compartilhe o link para encher a lista de carinho.</p>
            <button type="button" className="fala-button fala-button--secondary" onClick={onCopyLink}>
              <ClipboardCopy size={15} /> {copied ? 'Link copiado' : 'Copiar link da lista'}
            </button>
          </div>
        ) : (
          <ol className="baby-reservations__list">
            {entries.map((entry) => {
              const isPix = entry.giftType === 'pix'
              const brand = getGiftBrand(entry.brand)
              const size = getGiftSize(entry.size)
              return (
                <li className={`baby-reservation${isPix ? ' is-pix' : ''}`} key={entry.id}>
                  <span className="baby-reservation__icon" aria-hidden="true">
                    {isPix ? <Wallet size={17} /> : <Gift size={17} />}
                  </span>
                  <div className="baby-reservation__person">
                    <strong>{entry.name}</strong>
                    <span>{entry.sector}</span>
                  </div>
                  <div className="baby-reservation__gift">
                    <span>{isPix ? 'PIX' : 'FRALDA'}</span>
                    <strong>
                      {isPix
                        ? 'Contribuição via Pix'
                        : `${brand?.name ?? entry.brand} · Tamanho ${size?.label ?? entry.size}`}
                    </strong>
                    {!isPix && size && <small>{size.name} · {size.hint}</small>}
                  </div>
                  <time dateTime={typeof entry.createdAt?.toDate === 'function' ? entry.createdAt.toDate().toISOString() : undefined}>
                    {formatDateTime(entry.createdAt)}
                  </time>
                </li>
              )
            })}
          </ol>
        )}

        <div className="vote-voters__pagination" aria-label="Paginação das reservas">
          <button
            type="button"
            className="fala-button fala-button--secondary"
            onClick={onPreviousPage}
            disabled={entriesPage === 1 || entriesLoading}
          >
            Página anterior
          </button>
          <span>Página {entriesPage} · {entries.length} nesta página</span>
          <button
            type="button"
            className="fala-button fala-button--secondary"
            onClick={onNextPage}
            disabled={!entriesHasMore || entriesLoading}
          >
            Próxima página
          </button>
        </div>
      </section>
    </div>
  )
}

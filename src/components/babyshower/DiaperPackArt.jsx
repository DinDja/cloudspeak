import { getGiftBrand } from '../../lib/babyShower'

export default function DiaperPackArt({ brand, size = '', className = '' }) {
  const brandData = getGiftBrand(brand) ?? getGiftBrand('Huggies')
  const label = `Pacote de fraldas ${brandData.name}${size ? ` tamanho ${size}` : ''}`

  return (
    <span className={`baby-pack-art ${className}`.trim()} role="img" aria-label={label}>
      <img src={brandData.image} alt="" draggable="false" />
    </span>
  )
}

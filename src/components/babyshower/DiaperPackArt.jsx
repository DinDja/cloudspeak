import huggiesPack from '../../assets/babyshower/huggies-maxima-protecao.png'
import pampersPack from '../../assets/babyshower/pampers-premium-care.png'
import { getGiftBrand } from '../../lib/babyShower'

const PACK_IMAGES = {
  Huggies: huggiesPack,
  Pampers: pampersPack,
}

export default function DiaperPackArt({ brand, size = '', className = '' }) {
  const brandData = getGiftBrand(brand) ?? getGiftBrand('Huggies')
  const label = `Pacote de fraldas ${brandData.name}${size ? ` tamanho ${size}` : ''}`

  return (
    <span className={`baby-pack-art ${className}`.trim()} role="img" aria-label={label}>
      <img src={PACK_IMAGES[brandData.id]} alt="" draggable="false" />
    </span>
  )
}

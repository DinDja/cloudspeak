import huggiesPack from '../assets/babyshower/huggies-maxima-protecao.png'
import pampersPack from '../assets/babyshower/pampers-premium-care.png'

export const BABY_SHOWER_MODE = 'baby_shower'

export const BABY_SHOWER_BRANDS = [
  {
    id: 'Huggies',
    name: 'Huggies',
    tagline: 'Maciez e cuidado para cada troca',
    accent: '#d51f3f',
    soft: '#fde8eb',
    image: huggiesPack,
  },
  {
    id: 'Pampers',
    name: 'Pampers',
    tagline: 'Proteção e conforto para o dia inteiro',
    accent: '#009fa5',
    soft: '#e0f5f5',
    image: pampersPack,
  },
]

export const BABY_SHOWER_SIZES = [
  { id: 'P', label: 'P', name: 'Recém-nascido', hint: 'até 6 kg', limit: 6 },
  { id: 'M', label: 'M', name: 'Médio', hint: '6 a 10 kg', limit: 12 },
  { id: 'G', label: 'G', name: 'Grande', hint: '9 a 13 kg', limit: 12 },
]

export const BABY_SHOWER_SIZE_IDS = BABY_SHOWER_SIZES.map((size) => size.id)
export const BABY_SHOWER_BRAND_IDS = BABY_SHOWER_BRANDS.map((brand) => brand.id)

export const DEFAULT_BABY_SHOWER_LIMITS = Object.freeze({
  P: 6,
  M: 12,
  G: 12,
})

export const MAX_BABY_SHOWER_LIMIT = 200

export const isBabyShowerMode = (mode) => mode === BABY_SHOWER_MODE

const toInteger = (value, fallback = 0) => {
  const number = Number(value)
  return Number.isInteger(number) ? number : fallback
}

export const normalizeGiftCounts = (value) => Object.fromEntries(
  BABY_SHOWER_SIZE_IDS.map((size) => [size, Math.max(0, toInteger(value?.[size], 0))]),
)

export const normalizeGiftLimits = (value) => Object.fromEntries(
  BABY_SHOWER_SIZE_IDS.map((size) => {
    const number = toInteger(value?.[size], DEFAULT_BABY_SHOWER_LIMITS[size])
    return [size, Math.max(0, Math.min(MAX_BABY_SHOWER_LIMIT, number))]
  }),
)

export const assertGiftLimits = (value) => {
  const limits = {}
  for (const size of BABY_SHOWER_SIZES) {
    const number = Number(value?.[size.id])
    if (!Number.isInteger(number) || number < 0 || number > MAX_BABY_SHOWER_LIMIT) {
      throw new Error(`O limite do tamanho ${size.label} deve ser um número entre 0 e ${MAX_BABY_SHOWER_LIMIT}.`)
    }
    limits[size.id] = number
  }
  return limits
}

export const getGiftAvailability = (counts, limits) => {
  const normalizedCounts = normalizeGiftCounts(counts)
  const normalizedLimits = normalizeGiftLimits(limits)
  return BABY_SHOWER_SIZES.map((size) => {
    const limit = normalizedLimits[size.id]
    const reserved = Math.min(normalizedCounts[size.id], limit)
    const remaining = Math.max(limit - normalizedCounts[size.id], 0)
    return {
      ...size,
      limit,
      reserved,
      remaining,
      percent: limit ? Math.round((reserved / limit) * 100) : 100,
      isFull: remaining === 0,
    }
  })
}

export const getGiftBrand = (brandId) => (
  BABY_SHOWER_BRANDS.find((brand) => brand.id === brandId) ?? null
)

export const getGiftSize = (sizeId) => (
  BABY_SHOWER_SIZES.find((size) => size.id === sizeId) ?? null
)

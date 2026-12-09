import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Check,
  Copy,
  Gift,
  Heart,
  Sparkles,
  Wallet,
} from 'lucide-react'
import DiaperPackArt from '../components/babyshower/DiaperPackArt'
import ConfettiBurst from '../components/babyshower/ConfettiBurst'
import Logo from '../components/ui/Logo'
import { VoiceFormSkeleton } from '../components/ui/Skeletons'
import {
  BABY_SHOWER_BRANDS,
  getGiftAvailability,
  getGiftBrand,
  getGiftSize,
} from '../lib/babyShower'
import { subscribeListeningForm, submitBabyShowerEntry } from '../lib/firebaseListening'

const reservationKey = (formId) => `cloudspeak-baby-shower-reservation-${formId}`
const giftIdKey = (formId) => `cloudspeak-baby-shower-gift-${formId}`

const DELIVERY_DATE_RE = /((?:📅\s*)?(?:data\s+de\s+entrega|entrega\s+das\s+fraldas)[^\n]*?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/gi

const renderIntroduction = (text) => (
  String(text).split(DELIVERY_DATE_RE).map((part, index) => (
    index % 2 === 1
      ? <strong className="baby-delivery-date" key={`delivery-date-${index}`}>{part}</strong>
      : part
  ))
)

const readStoredReservation = (formId) => {
  try {
    const raw = window.localStorage.getItem(reservationKey(formId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && parsed.giftId ? parsed : null
  } catch (error) {
    console.error('Unable to read stored baby shower reservation', error)
    return null
  }
}

const readStoredGiftId = (formId) => {
  try {
    return window.localStorage.getItem(giftIdKey(formId)) ?? ''
  } catch (error) {
    console.error('Unable to read stored baby shower gift id', error)
    return ''
  }
}

const createGiftId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const persistReservation = (formId, reservation) => {
  try {
    window.localStorage.setItem(giftIdKey(formId), reservation.giftId)
    window.localStorage.setItem(reservationKey(formId), JSON.stringify(reservation))
  } catch (error) {
    console.error('Unable to store baby shower reservation', error)
  }
}

const clearStoredReservation = (formId) => {
  try {
    window.localStorage.removeItem(giftIdKey(formId))
    window.localStorage.removeItem(reservationKey(formId))
  } catch (error) {
    console.error('Unable to clear baby shower reservation', error)
  }
}

const getGiftSummary = (reservation) => {
  if (reservation.giftType === 'pix') {
    return {
      title: 'Contribuição via Pix',
      detail: reservation.pixName
        ? `Pix para ${reservation.pixName}`
        : 'Contribuição voluntária para o chá de fraldas',
    }
  }
  const brand = getGiftBrand(reservation.brand)
  const size = getGiftSize(reservation.size)
  return {
    title: `${brand?.name ?? 'Fralda'} · Tamanho ${size?.label ?? reservation.size}`,
    detail: size ? `${size.name} · ${size.hint}` : 'Fralda para o chá de fraldas',
  }
}

export default function BabyShowerFormView({ formId, onBack, initialForm = null }) {
  const reduceMotion = useReducedMotion()
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(!initialForm)
  const [loadError, setLoadError] = useState('')
  const [name, setName] = useState('')
  const [sector, setSector] = useState('')
  const [brand, setBrand] = useState('')
  const [size, setSize] = useState('')
  const [giftType, setGiftType] = useState('diaper')
  const [sending, setSending] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [copyError, setCopyError] = useState('')
  const [copied, setCopied] = useState('')
  const [reservation, setReservation] = useState(() => readStoredReservation(formId))
  const copyTimerRef = useRef(null)

  useEffect(() => () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
  }, [])

  useEffect(() => {
    let active = true
    if (!initialForm) {
      setLoading(true)
      setLoadError('')
      setForm(null)
    }

    const unsubscribe = subscribeListeningForm(
      formId,
      (result) => {
        if (!active) return
        if (!result || result.mode !== 'baby_shower') {
          setForm(null)
          setLoadError('Esta lista de presentes não foi encontrada.')
          setLoading(false)
          return
        }
        if (result.status !== 'open') {
          setForm(null)
          setLoadError('Esta lista de presentes não está mais recebendo reservas. Se você já reservou, seu presente está confirmado.')
          setLoading(false)
          return
        }
        setForm(result)
        setLoadError('')
        setLoading(false)
      },
      (error) => {
        console.error('subscribeListeningForm failed', error)
        if (!active) return
        setLoadError(error.code === 'permission-denied'
          ? 'Esta lista de presentes não está mais recebendo reservas.'
          : 'Não foi possível abrir esta lista de presentes. Verifique o link ou tente novamente.')
        setLoading(false)
      },
    )

    return () => {
      active = false
      unsubscribe()
    }
    // initialForm é apenas o retrato inicial; a assinatura mantém os dados vivos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formId])

  const availability = useMemo(
    () => getGiftAvailability(form?.giftCounts, form?.giftLimits),
    [form?.giftCounts, form?.giftLimits],
  )
  const selectedAvailability = availability.find((item) => item.id === size) ?? null
  const hasPix = Boolean(form?.pixKey?.trim())
  const hasContext = name.trim().length >= 2 && sector.trim().length >= 2
  const hasGift = giftType === 'pix'
    ? hasPix
    : Boolean(brand && selectedAvailability && !selectedAvailability.isFull)
  const completedSteps = Number(hasContext) + Number(hasGift)
  const currentStep = hasContext ? (hasGift ? 0 : 2) : 1
  const availableGifts = availability.reduce((total, item) => total + item.remaining, 0)

  const chooseBrand = (brandId) => {
    setGiftType('diaper')
    setBrand(brandId)
    setSubmitError('')
  }

  const chooseSize = (sizeId) => {
    const item = availability.find((entry) => entry.id === sizeId)
    if (!item || item.isFull) return
    setGiftType('diaper')
    setSize(sizeId)
    setSubmitError('')
  }

  const choosePix = () => {
    if (!hasPix) return
    setGiftType('pix')
    setSubmitError('')
  }

  const copyValue = async (value, key) => {
    setCopyError('')
    try {
      await navigator.clipboard.writeText(value)
      setCopied(key)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(''), 1900)
    } catch (error) {
      console.error('Copy Pix key failed', error)
      setCopyError('Não foi possível copiar automaticamente. Selecione a chave e copie manualmente.')
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (sending || !form) return
    const cleanName = name.trim().replace(/\s+/g, ' ')
    const cleanSector = sector.trim().replace(/\s+/g, ' ')
    const currentAvailability = availability.find((item) => item.id === size) ?? null

    if (cleanName.length < 2) {
      setSubmitError('Informe seu nome (de 2 a 80 caracteres).')
      return
    }
    if (cleanSector.length < 2) {
      setSubmitError('Informe seu setor (de 2 a 80 caracteres).')
      return
    }
    if (giftType === 'diaper') {
      if (!brand) {
        setSubmitError('Escolha a marca da fralda que você quer presentear.')
        return
      }
      if (!size) {
        setSubmitError('Escolha o tamanho da fralda.')
        return
      }
      if (!currentAvailability || currentAvailability.isFull) {
        setSubmitError(hasPix
          ? `O tamanho ${size} acabou de esgotar. Escolha outro tamanho ou contribua via Pix.`
          : `O tamanho ${size} acabou de esgotar. Escolha outro tamanho.`)
        return
      }
    }
    if (giftType === 'pix' && !hasPix) {
      setSubmitError('A chave Pix ainda não foi configurada pela organizadora.')
      return
    }

    setSending(true)
    setSubmitError('')
    const giftId = readStoredGiftId(formId) || createGiftId()

    try {
      await submitBabyShowerEntry({
        formId,
        giftId,
        name: cleanName,
        sector: cleanSector,
        giftType,
        brand: giftType === 'diaper' ? brand : '',
        size: giftType === 'diaper' ? size : '',
      })

      const nextReservation = {
        giftId,
        name: cleanName,
        sector: cleanSector,
        giftType,
        brand: giftType === 'diaper' ? brand : '',
        size: giftType === 'diaper' ? size : '',
        pixKey: form.pixKey ?? '',
        pixName: form.pixName ?? '',
        createdAt: new Date().toISOString(),
      }
      persistReservation(formId, nextReservation)
      setReservation(nextReservation)
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
    } catch (error) {
      console.error('submitBabyShowerEntry failed', error)
      if (error.code === 'permission-denied') {
        setSubmitError('Não foi possível registrar a reserva. Ela pode já ter sido feita neste navegador, a lista pode ter sido encerrada ou o tamanho escolhido acabou de esgotar.')
      } else {
        setSubmitError(error.message || 'Não foi possível registrar sua reserva. Tente novamente.')
      }
    } finally {
      setSending(false)
    }
  }

  const startAnotherReservation = () => {
    if (sending) return
    clearStoredReservation(formId)
    setReservation(null)
    setBrand('')
    setSize('')
    setGiftType('diaper')
    setSubmitError('')
    setCopyError('')
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const fadeUp = {
    initial: { opacity: 0, y: reduceMotion ? 0 : 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0.01 : 0.45, ease: 'easeOut' },
  }

  const renderHeader = (
    <header className="voice-header">
      <Logo size="sm" />
      <span className="voice-header__label">CHÁ DE FRALDA</span>
    </header>
  )

  if (loading) {
    return (
      <div className="fala-app voice-page baby-page">
        {renderHeader}
        <main className="voice-main baby-main">
          <VoiceFormSkeleton />
        </main>
        <footer className="voice-footer">FALA SEC <span>·</span> UM PRESENTE QUE VIRA CUIDADO</footer>
      </div>
    )
  }

  if (reservation) {
    const summary = getGiftSummary(reservation)
    const isPix = reservation.giftType === 'pix'
    const reservationBrand = getGiftBrand(reservation.brand)
    const reservationSize = getGiftSize(reservation.size)
    return (
      <div className="fala-app voice-page baby-page">
        {renderHeader}
        <main className="voice-main baby-main">
          <section className="voice-thanks baby-success" aria-labelledby="baby-success-title">
            <ConfettiBurst />
            <span className="voice-stamp baby-success__stamp"><Gift size={26} /></span>
            <p className="fala-eyebrow">PRESENTE RESERVADO</p>
            <h1 id="baby-success-title">Obrigado, {reservation.name}!</h1>
            <p>
              {isPix
                ? 'Sua intenção de contribuir via Pix foi registrada. Envie o valor quando quiser — cada gesto ajuda a preparar a chegada do bebê.'
                : `Sua escolha foi registrada. ${reservation.name.split(' ')[0]}, o bebê e a família agradecem pelo cuidado.`}
            </p>

            <div className="baby-success__card">
              <div className="baby-success__gift">
                {isPix ? (
                  <span className="baby-success__pix-icon"><Wallet size={30} /></span>
                ) : (
                  <DiaperPackArt
                    brand={reservation.brand}
                    size={reservation.size}
                    className="baby-success__pack"
                  />
                )}
                <div>
                  <span className="fala-eyebrow">SEU PRESENTE</span>
                  <strong>{summary.title}</strong>
                  <small>{summary.detail}</small>
                  <small>Setor: {reservation.sector}</small>
                  {!isPix && reservationBrand && reservationSize && (
                    <small>{reservationBrand.tagline}</small>
                  )}
                </div>
              </div>

              {isPix && reservation.pixKey && (
                <div className="baby-pix-panel baby-pix-panel--success">
                  <div>
                    <span className="fala-eyebrow">CHAVE PIX</span>
                    <strong>{reservation.pixKey}</strong>
                    {reservation.pixName && <small>Recebedor: {reservation.pixName}</small>}
                  </div>
                  <button
                    type="button"
                    className="fala-button fala-button--secondary"
                    onClick={() => copyValue(reservation.pixKey, 'success-pix')}
                  >
                    {copied === 'success-pix' ? <Check size={15} /> : <Copy size={15} />}
                    {copied === 'success-pix' ? 'Chave copiada' : 'Copiar chave'}
                  </button>
                </div>
              )}
            </div>

            {copyError && <p className="fala-error" role="alert">{copyError}</p>}
            <div className="baby-success__actions">
              <button type="button" className="fala-button" onClick={onBack}>
                Concluir <ArrowRight size={16} />
              </button>
              <button type="button" className="fala-button fala-button--secondary" onClick={startAnotherReservation}>
                <Gift size={15} /> Reservar outro presente
              </button>
            </div>
            <p className="baby-success__note">
              Este navegador guarda o comprovante da sua reserva. Para alterar a escolha, fale com a organizadora.
            </p>
          </section>
        </main>
        <footer className="voice-footer">FALA SEC <span>·</span> UM PRESENTE QUE VIRA CUIDADO</footer>
      </div>
    )
  }

  if (!form) {
    return (
      <div className="fala-app voice-page baby-page">
        {renderHeader}
        <main className="voice-main baby-main">
          <section className="voice-state" role="alert">
            <p className="fala-eyebrow">LISTA DE PRESENTES</p>
            <h1>Este cantinho está em silêncio.</h1>
            <p>{loadError || 'Não foi possível abrir esta lista de presentes.'}</p>
            <button type="button" className="fala-button fala-button--secondary mt-6" onClick={onBack}>
              <ArrowLeft size={16} /> Voltar ao início
            </button>
          </section>
        </main>
        <footer className="voice-footer">FALA SEC <span>·</span> UM PRESENTE QUE VIRA CUIDADO</footer>
      </div>
    )
  }

  return (
    <div className="fala-app voice-page baby-page">
      {renderHeader}
      <main className="voice-main baby-main">
        <div className="baby-hero">
          <Motion.div className="baby-hero__intro" {...fadeUp}>
            <div className="voice-kicker">
              <span /> CHÁ DE FRALDA <i /> LISTA DE PRESENTES
            </div>
            <h1>{form.title}</h1>
            <p className="voice-intro__description">
              {form.introduction
                ? renderIntroduction(form.introduction)
                : 'Escolha um presentinho para ajudar a família a preparar a chegada do bebê com muito carinho.'}
            </p>
            <div className="voice-note baby-note">
              <Heart size={17} />
              <span>
                {form.topicPrompt ? renderIntroduction(form.topicPrompt) : 'Qual fralda você quer presentear?'}
                {' '}As quantidades são atualizadas ao vivo e cada tamanho é compartilhado entre Huggies e Pampers.
              </span>
            </div>
          </Motion.div>

          <Motion.div
            className="baby-hero__art"
            aria-hidden="true"
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.6, ease: 'easeOut', delay: reduceMotion ? 0 : 0.1 }}
          >
            <span className="baby-hero__bubble baby-hero__bubble--one"><Heart size={16} /></span>
            <span className="baby-hero__bubble baby-hero__bubble--three"><Baby size={18} /></span>
            <div className="baby-hero__pack baby-hero__pack--left">
              <DiaperPackArt brand="Pampers" />
            </div>
            <div className="baby-hero__pack baby-hero__pack--right">
              <DiaperPackArt brand="Huggies" />
            </div>
          </Motion.div>
        </div>

        <div className="baby-stage">
          <form className="voice-form baby-form" onSubmit={submit} noValidate>
            <div className="voice-form__heading">
              <span id="baby-step-context">01 — QUEM VAI PARTICIPAR</span>
              <span>SEUS DADOS</span>
            </div>
            <div className="baby-fields">
              <label className="voice-field">
                <span>Seu nome <b>obrigatório</b></span>
                <input
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setSubmitError('')
                  }}
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Como podemos chamar você?"
                />
              </label>
              <label className="voice-field">
                <span>Seu setor <b>obrigatório</b></span>
                <input
                  value={sector}
                  onChange={(event) => {
                    setSector(event.target.value)
                    setSubmitError('')
                  }}
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="organization"
                  placeholder="Ex.: Coordenação, RH, Escola..."
                />
              </label>
            </div>

            <div className="voice-form__heading">
              <span id="baby-step-gift">02 — ESCOLHA SEU PRESENTE</span>
              <span>{availableGifts} {availableGifts === 1 ? 'FRALDA DISPONÍVEL' : 'FRALDAS DISPONÍVEIS'}</span>
            </div>

            <fieldset className="baby-brand-field">
              <legend>Qual marca você quer presentear?</legend>
              <div className="baby-brands">
                {BABY_SHOWER_BRANDS.map((brandOption) => {
                  const isSelected = giftType === 'diaper' && brand === brandOption.id
                  return (
                    <button
                      type="button"
                      key={brandOption.id}
                      className={`baby-brand-card${isSelected ? ' is-selected' : ''}`}
                      style={{
                        '--baby-brand': brandOption.accent,
                        '--baby-brand-soft': brandOption.soft,
                      }}
                      aria-pressed={isSelected}
                      onClick={() => chooseBrand(brandOption.id)}
                    >
                      <span className="baby-brand-card__art">
                        <DiaperPackArt brand={brandOption.id} size={isSelected ? size : ''} />
                      </span>
                      <span className="baby-brand-card__body">
                        <strong>{brandOption.name}</strong>
                        <small>{brandOption.tagline}</small>
                      </span>
                      <span className="baby-brand-card__check" aria-hidden="true"><Check size={13} /></span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <div className="baby-size-block">
              <div className="baby-size-block__heading">
                <strong>Escolha o tamanho</strong>
                <span>O estoque é compartilhado entre as marcas</span>
              </div>
              <div className="baby-sizes" role="radiogroup" aria-label="Tamanho da fralda">
                {availability.map((item) => {
                  const isSelected = giftType === 'diaper' && size === item.id
                  return (
                    <button
                      type="button"
                      key={item.id}
                      role="radio"
                      aria-checked={isSelected}
                      className={`baby-size${isSelected ? ' is-selected' : ''}${item.isFull ? ' is-full' : ''}`}
                      disabled={item.isFull}
                      onClick={() => chooseSize(item.id)}
                    >
                      <span className="baby-size__label">{item.label}</span>
                      <span className="baby-size__name">{item.name}</span>
                      <small>{item.hint}</small>
                      <span className="baby-size__meter" aria-hidden="true">
                        <span style={{ width: `${item.percent}%` }} />
                      </span>
                      <strong>{item.isFull ? 'Esgotado' : `${item.remaining} disponíveis`}</strong>
                    </button>
                  )
                })}
              </div>
            </div>

            {hasPix && (
              <fieldset className="baby-pix-choice">
                <legend>Prefere contribuir de outro jeito?</legend>
                <button
                  type="button"
                  className={`baby-pix-card${giftType === 'pix' ? ' is-selected' : ''}`}
                  aria-pressed={giftType === 'pix'}
                  onClick={choosePix}
                >
                  <span className="baby-pix-card__icon"><Wallet size={20} /></span>
                  <span className="baby-pix-card__body">
                    <strong>Enviar um Pix</strong>
                    <small>Contribua com o valor que fizer sentido para você.</small>
                  </span>
                  <span className="baby-brand-card__check" aria-hidden="true"><Check size={13} /></span>
                </button>
              </fieldset>
            )}

            <AnimatePresence initial={false}>
              {giftType === 'pix' && hasPix && (
                <Motion.div
                  className="baby-pix-panel"
                  initial={{ opacity: 0, height: 0, y: reduceMotion ? 0 : -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: reduceMotion ? 0 : -6 }}
                  transition={{ duration: reduceMotion ? 0.01 : 0.28, ease: 'easeOut' }}
                >
                  <div>
                    <span className="fala-eyebrow">CHAVE PIX</span>
                    <strong>{form.pixKey}</strong>
                    {form.pixName && <small>Recebedor: {form.pixName}</small>}
                  </div>
                  <button
                    type="button"
                    className="fala-button fala-button--secondary"
                    onClick={() => copyValue(form.pixKey, 'form-pix')}
                  >
                    {copied === 'form-pix' ? <Check size={15} /> : <Copy size={15} />}
                    {copied === 'form-pix' ? 'Chave copiada' : 'Copiar chave'}
                  </button>
                </Motion.div>
              )}
            </AnimatePresence>
            {copyError && <p className="fala-error" role="alert">{copyError}</p>}

            <p className="voice-privacy">
              Seu nome, setor e presente escolhido ficam visíveis apenas para a equipe que organiza o chá.
              A reserva é feita neste navegador e pode ser alterada com a organizadora.
            </p>
            {submitError && <p className="fala-error" role="alert">{submitError}</p>}
            <div className="voice-submit-row">
              <span>
                {selectedAvailability && !selectedAvailability.isFull && giftType === 'diaper'
                  ? `Tamanho ${selectedAvailability.label} · ${selectedAvailability.remaining} ${selectedAvailability.remaining === 1 ? 'disponível' : 'disponíveis'}`
                  : giftType === 'pix'
                    ? 'A contribuição via Pix não consome o estoque de fraldas.'
                    : 'Escolha a marca e o tamanho para continuar.'}
              </span>
              <button type="submit" className="fala-button baby-submit" disabled={sending}>
                {sending
                  ? 'Reservando seu presente…'
                  : giftType === 'pix'
                    ? <>Confirmar contribuição <ArrowRight size={16} /></>
                    : <>Reservar este presente <Gift size={16} /></>}
              </button>
            </div>
          </form>

          <aside className="baby-sidepanel" aria-label="Progresso da reserva e disponibilidade">
            <section className="voice-sidepanel__card">
              <div className="voice-progress__heading">
                <span>SEU PERCURSO</span>
                <strong>{completedSteps}/2</strong>
              </div>
              <div
                className="voice-progress__track"
                role="progressbar"
                aria-label="Progresso da reserva"
                aria-valuemin={0}
                aria-valuemax={2}
                aria-valuenow={completedSteps}
              >
                <span style={{ width: `${completedSteps * 50}%` }} />
              </div>
              <ol className="voice-progress__steps">
                <li className={hasContext ? 'is-complete' : currentStep === 1 ? 'is-current' : ''}>
                  <a href="#baby-step-context">
                    <span>01</span>
                    <span><strong>Seus dados</strong><small>Nome e setor</small></span>
                  </a>
                </li>
                <li className={hasGift ? 'is-complete' : currentStep === 2 ? 'is-current' : ''}>
                  <a href="#baby-step-gift">
                    <span>02</span>
                    <span><strong>Seu presente</strong><small>{hasPix ? 'Marca, tamanho ou Pix' : 'Marca e tamanho'}</small></span>
                  </a>
                </li>
              </ol>
            </section>

            <section className="voice-sidepanel__card baby-stock">
              <span className="fala-eyebrow">DISPONIBILIDADE AO VIVO</span>
              <div className="baby-stock__list">
                {availability.map((item) => (
                  <div className={`baby-stock__item${item.isFull ? ' is-full' : ''}`} key={item.id}>
                    <div className="baby-stock__heading">
                      <strong>{item.label}</strong>
                      <span>{item.isFull ? 'Esgotado' : `${item.reserved}/${item.limit}`}</span>
                    </div>
                    <div className="baby-stock__meter" aria-hidden="true">
                      <span style={{ width: `${item.percent}%` }} />
                    </div>
                    <small>{item.isFull ? (hasPix ? 'Escolha outro tamanho ou Pix' : 'Escolha outro tamanho') : `${item.remaining} restantes`}</small>
                  </div>
                ))}
              </div>
              <p className="baby-stock__note">
                As reservas são atualizadas em tempo real. Se um tamanho esgotar durante a escolha,
                basta selecionar outro.
              </p>
            </section>

            <section className="voice-sidepanel__card voice-sidepanel__card--soft">
              <span>{form.consultationPeriod ? 'QUANDO ACONTECE' : 'PERÍODO DA LISTA'}</span>
              <strong>{form.consultationPeriod || 'Lista aberta até o dia do chá.'}</strong>
            </section>
          </aside>
        </div>
      </main>
      <footer className="voice-footer">FALA SEC <span>·</span> UM PRESENTE QUE VIRA CUIDADO</footer>
    </div>
  )
}

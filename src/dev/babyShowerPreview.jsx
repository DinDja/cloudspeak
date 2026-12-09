import { createRoot } from 'react-dom/client'
import BabyShowerFormView from '../views/BabyShowerFormView'
import '../index.css'
import '../design.css'

const formId = 'preview-baby-shower'
const params = new URLSearchParams(window.location.search)
const success = params.get('success')

if (success) {
  const reservation = success === 'pix'
    ? {
        giftId: 'preview-gift-pix',
        name: 'Ana Beatriz',
        sector: 'Coordenação',
        giftType: 'pix',
        brand: '',
        size: '',
        pixKey: 'chadefraldas@exemplo.com',
        pixName: 'Maria Oliveira',
        createdAt: new Date().toISOString(),
      }
    : {
        giftId: 'preview-gift-diaper',
        name: 'Ana Beatriz',
        sector: 'Coordenação',
        giftType: 'diaper',
        brand: 'Huggies',
        size: 'P',
        pixKey: 'chadefraldas@exemplo.com',
        pixName: 'Maria Oliveira',
        createdAt: new Date().toISOString(),
      }
  window.localStorage.setItem(`cloudspeak-baby-shower-reservation-${formId}`, JSON.stringify(reservation))
  window.localStorage.setItem(`cloudspeak-baby-shower-gift-${formId}`, reservation.giftId)
} else {
  window.localStorage.removeItem(`cloudspeak-baby-shower-reservation-${formId}`)
  window.localStorage.removeItem(`cloudspeak-baby-shower-gift-${formId}`)
}

const demoForm = {
  id: formId,
  title: 'Chá de Fraldas da Alice',
  introduction: 'A chegada da Alice está se aproximando! Escolha um presentinho para ajudar a família a preparar esse momento com muito carinho. A lista mostra em tempo real o que ainda está disponível.',
  topicPrompt: 'Qual fralda você quer presentear?',
  consultationPeriod: 'Lista aberta até 20 de dezembro, na festa do chá.',
  status: 'open',
  mode: 'baby_shower',
  giftLimits: { P: 6, M: 12, G: 12 },
  giftCounts: { P: 4, M: 7, G: 12 },
  pixKey: 'chadefraldas@exemplo.com',
  pixName: 'Maria Oliveira',
}

createRoot(document.getElementById('baby-preview-root')).render(
  <BabyShowerFormView
    formId={formId}
    initialForm={demoForm}
    onBack={() => {
      window.location.search = ''
    }}
  />,
)

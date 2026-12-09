import { motion as Motion, useReducedMotion } from 'framer-motion'

const COLORS = ['#d51f3f', '#f4a6b4', '#009fa5', '#8ed9db', '#f4c542', '#7c9a5c', '#ffd98a', '#ffffff']

// Posições determinísticas: o confete não muda de lugar entre renderizações.
const PIECES = Array.from({ length: 34 }, (_, index) => {
  const angle = (index / 34) * Math.PI * 2
  const distance = 105 + ((index * 47) % 155)
  return {
    id: index,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance - 30,
    rotate: ((index * 73) % 360) - 180,
    delay: (index % 8) * 0.025,
    color: COLORS[index % COLORS.length],
    width: 5 + (index % 3) * 1.8,
    height: 8 + (index % 4) * 1.8,
    radius: index % 2 ? '999px' : '2px',
  }
})

export default function ConfettiBurst({ active = true }) {
  const reduceMotion = useReducedMotion()
  if (!active || reduceMotion) return null

  return (
    <div className="baby-confetti" aria-hidden="true">
      {PIECES.map((piece) => (
        <Motion.span
          key={piece.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
          animate={{ x: piece.x, y: piece.y, opacity: 0, scale: 1, rotate: piece.rotate }}
          transition={{
            duration: 1.15 + (piece.id % 5) * 0.12,
            delay: piece.delay,
            ease: [0.16, 0.7, 0.32, 1],
          }}
          style={{
            width: piece.width,
            height: piece.height,
            borderRadius: piece.radius,
            backgroundColor: piece.color,
          }}
        />
      ))}
    </div>
  )
}

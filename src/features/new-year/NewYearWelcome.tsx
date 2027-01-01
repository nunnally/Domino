import { useEffect, useState, type CSSProperties } from 'react'
import { X } from 'lucide-react'
import './new-year.css'

export const NEW_YEAR_STORAGE_KEY = 'domino-zaaaap:new-year-2027-seen:v1'

const bursts = [
  { x: 19, y: 24, delay: 0, color: '#ffd93d' },
  { x: 81, y: 26, delay: 0.25, color: '#ff8b9b' },
  { x: 35, y: 12, delay: 0.85, color: '#c4b5fd' },
  { x: 68, y: 15, delay: 1.3, color: '#ffd93d' },
  { x: 12, y: 64, delay: 1.65, color: '#8df2b4' },
  { x: 88, y: 62, delay: 2.05, color: '#c4b5fd' },
  { x: 50, y: 22, delay: 2.5, color: '#fff0a7' },
]

function shouldShowWelcome() {
  if (new Date().getFullYear() !== 2027) return false
  try {
    return localStorage.getItem(NEW_YEAR_STORAGE_KEY) !== 'true'
  } catch {
    return true
  }
}

export function NewYearWelcome() {
  const [visible, setVisible] = useState(shouldShowWelcome)

  useEffect(() => {
    if (!visible) return
    try {
      localStorage.setItem(NEW_YEAR_STORAGE_KEY, 'true')
    } catch {
      // A mensagem ainda funciona quando o armazenamento está indisponível.
    }
    const timer = window.setTimeout(() => setVisible(false), 5500)
    return () => window.clearTimeout(timer)
  }, [visible])

  if (!visible) return null

  return (
    <div className="new-year-welcome">
      <div className="new-year-fireworks" aria-hidden="true">
        {bursts.map(({ x, y, delay, color }, burstIndex) => (
          <div
            className="new-year-burst"
            key={burstIndex}
            style={{ left: `${x}%`, top: `${y}%`, '--burst-delay': `${delay}s`, '--spark-color': color } as CSSProperties}
          >
            {Array.from({ length: 18 }, (_, index) => (
              <i
                className="new-year-spark"
                key={index}
                style={{ '--angle': `${index * 20}deg`, '--distance': `${72 + (index % 3) * 23}px` } as CSSProperties}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="new-year-card">
        <button className="new-year-close" type="button" aria-label="Fechar mensagem de Ano Novo" onClick={() => setVisible(false)}>
          <X size={20} strokeWidth={3} />
        </button>
        <div role="status">
          <strong>Feliz 2027!</strong>
          <p>Que venham muitas vitórias, gabuadas e boas partidas!</p>
        </div>
      </div>
    </div>
  )
}

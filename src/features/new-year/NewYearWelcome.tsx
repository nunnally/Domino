import { useEffect, useRef, useState } from 'react'
import { startFireworks } from './fireworks'
import './new-year.css'

// A versão anterior não impede a exibição desta nova animação.
export const NEW_YEAR_STORAGE_KEY = 'domino-zaaaap:new-year-2027-seen:v2'

function shouldShowWelcome() {
  if (new Date().getFullYear() !== 2027) return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  try {
    return localStorage.getItem(NEW_YEAR_STORAGE_KEY) !== 'true'
  } catch {
    return true
  }
}

export function NewYearWelcome() {
  const [visible, setVisible] = useState(shouldShowWelcome)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!visible || !canvasRef.current) return

    const stop = startFireworks(canvasRef.current, () => setVisible(false))
    if (!stop) {
      const timer = window.setTimeout(() => setVisible(false), 0)
      return () => window.clearTimeout(timer)
    }

    try {
      localStorage.setItem(NEW_YEAR_STORAGE_KEY, 'true')
    } catch {
      // A animação continua mesmo sem armazenamento disponível.
    }

    return stop
  }, [visible])

  if (!visible) return null

  return <canvas ref={canvasRef} className="new-year-fireworks" aria-hidden="true" />
}

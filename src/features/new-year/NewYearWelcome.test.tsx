import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NewYearWelcome, NEW_YEAR_STORAGE_KEY } from './NewYearWelcome'
import { FIREWORKS_DURATION, startFireworks } from './fireworks'

vi.mock('./fireworks', () => ({
  FIREWORKS_DURATION: 6800,
  startFireworks: vi.fn((...args: [HTMLCanvasElement, () => void]) => {
    const timer = window.setTimeout(args[1], 6800)
    return () => window.clearTimeout(timer)
  }),
}))

describe('fogos de boas-vindas de 2027', () => {
  const oldStorageKey = 'domino-zaaaap:new-year-2027-seen:v1'

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T12:00:00'))
    vi.clearAllMocks()
    localStorage.removeItem(NEW_YEAR_STORAGE_KEY)
    localStorage.removeItem(oldStorageKey)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    localStorage.removeItem(NEW_YEAR_STORAGE_KEY)
    localStorage.removeItem(oldStorageKey)
  })

  it('exibe os fogos uma única vez por navegador, sem alerta ou botão', () => {
    const firstVisit = render(<NewYearWelcome />)
    expect(firstVisit.container.querySelector('canvas')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(localStorage.getItem(NEW_YEAR_STORAGE_KEY)).toBe('true')
    firstVisit.unmount()

    const secondVisit = render(<NewYearWelcome />)
    expect(secondVisit.container.querySelector('canvas')).not.toBeInTheDocument()
    expect(startFireworks).toHaveBeenCalledTimes(1)
  })

  it('mostra a nova versão mesmo para quem viu a versão anterior', () => {
    localStorage.setItem(oldStorageKey, 'true')
    const { container } = render(<NewYearWelcome />)
    expect(container.querySelector('canvas')).toBeInTheDocument()
    expect(localStorage.getItem(NEW_YEAR_STORAGE_KEY)).toBe('true')
    expect(localStorage.getItem(oldStorageKey)).toBe('true')
  })

  it('remove o canvas automaticamente ao terminar os fogos', () => {
    const { container } = render(<NewYearWelcome />)
    act(() => { vi.advanceTimersByTime(FIREWORKS_DURATION) })
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })

  it('respeita a preferência por movimento reduzido', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })))
    const { container } = render(<NewYearWelcome />)
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
    expect(startFireworks).not.toHaveBeenCalled()
  })

  it('não exibe a edição de 2027 em outro ano', () => {
    vi.setSystemTime(new Date('2028-01-01T12:00:00'))
    const { container } = render(<NewYearWelcome />)
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })
})

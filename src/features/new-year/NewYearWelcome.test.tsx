import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NewYearWelcome, NEW_YEAR_STORAGE_KEY } from './NewYearWelcome'

describe('boas-vindas de 2027', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T12:00:00'))
    localStorage.removeItem(NEW_YEAR_STORAGE_KEY)
  })

  afterEach(() => {
    vi.useRealTimers()
    localStorage.removeItem(NEW_YEAR_STORAGE_KEY)
  })

  it('mostra a mensagem apenas no primeiro acesso por navegador', () => {
    const firstVisit = render(<NewYearWelcome />)
    expect(screen.getByText('Feliz 2027!')).toBeInTheDocument()
    expect(localStorage.getItem(NEW_YEAR_STORAGE_KEY)).toBe('true')
    firstVisit.unmount()

    render(<NewYearWelcome />)
    expect(screen.queryByText('Feliz 2027!')).not.toBeInTheDocument()
  })

  it('permite fechar a mensagem imediatamente', () => {
    render(<NewYearWelcome />)
    fireEvent.click(screen.getByRole('button', { name: 'Fechar mensagem de Ano Novo' }))
    expect(screen.queryByText('Feliz 2027!')).not.toBeInTheDocument()
  })

  it('fecha a mensagem automaticamente após 5,5 segundos', () => {
    render(<NewYearWelcome />)
    act(() => { vi.advanceTimersByTime(5500) })
    expect(screen.queryByText('Feliz 2027!')).not.toBeInTheDocument()
  })

  it('não exibe a edição de 2027 em outro ano', () => {
    vi.setSystemTime(new Date('2028-01-01T12:00:00'))
    render(<NewYearWelcome />)
    expect(screen.queryByText('Feliz 2027!')).not.toBeInTheDocument()
  })
})

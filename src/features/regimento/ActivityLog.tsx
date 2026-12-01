import { useState, type FormEvent } from 'react'
import { LockKeyhole } from 'lucide-react'

type Entry = { created_at: string; entity_type: string; entity_id: string; user_agent: string | null }

function device(agent: string | null) {
  if (!agent) return 'Dispositivo não informado'
  const platform = /iPhone/i.test(agent) ? 'iPhone' : /iPad/i.test(agent) ? 'iPad' : /Android/i.test(agent) ? 'Android' : /Windows/i.test(agent) ? 'Windows' : /Macintosh/i.test(agent) ? 'Mac' : 'Dispositivo desconhecido'
  const browser = /Edg/i.test(agent) ? 'Edge' : /OPR|Opera/i.test(agent) ? 'Opera' : /Chrome|CriOS/i.test(agent) ? 'Chrome' : /Firefox|FxiOS/i.test(agent) ? 'Firefox' : /Safari/i.test(agent) ? 'Safari' : 'Navegador desconhecido'
  return `${platform} · ${browser}`
}

export function ActivityLog() {
  const [open, setOpen] = useState(false)
  const [pin, setPin] = useState('')
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function unlock(event: FormEvent) {
    event.preventDefault()
    setError('')
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    if (!url || !key) { setError('O log compartilhado precisa do Supabase configurado.'); return }
    setLoading(true)
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const { data, error: requestError } = await createClient(url, key).rpc('read_activity_log', { access_pin: pin })
      if (requestError) { setError(requestError.message.includes('PIN inválido') ? 'PIN incorreto.' : 'Não foi possível carregar o log. Verifique a configuração do Supabase.'); return }
      setEntries(data as Entry[])
      setPin('')
    } catch { setError('Não foi possível carregar o log. Tente novamente.') }
    finally { setLoading(false) }
  }

  return <section className="std-log">
    <button type="button" className="std-log-toggle" onClick={() => setOpen(!open)} aria-expanded={open}><LockKeyhole size={14} /> Arquivo do tribunal</button>
    {open && <div className="std-log-panel">
      <h2>Log de registros</h2>
      {entries === null ? <form onSubmit={unlock}><label htmlFor="std-log-pin">PIN do tribunal</label><div><input id="std-log-pin" type="password" inputMode="numeric" value={pin} onChange={event => setPin(event.target.value)} required /><button className="button button-secondary" disabled={loading}>{loading ? 'Carregando…' : 'Abrir log'}</button></div></form> : entries.length ? <div className="std-log-list">{entries.map(entry => <article key={`${entry.entity_type}-${entry.entity_id}`}><strong>{entry.entity_type === 'games' ? 'Partida cadastrada' : 'Jogador cadastrado'}</strong><time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</time><span>{device(entry.user_agent)}</span><small>ID: {entry.entity_id}</small></article>)}</div> : <p>Nenhum registro novo desde a ativação do log.</p>}
      {error && <p role="alert">{error}</p>}
    </div>}
  </section>
}

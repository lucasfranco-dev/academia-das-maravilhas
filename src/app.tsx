import { useEffect, useRef, useState } from 'preact/hooks'
import type { Estado } from './formatos'
import { Abertura } from './abertura'
import { aplicarArquivo, carregar, salvar } from './estado'
import { ErroSync, lerConfig, salvarConfig, sincronizar } from './sync'
import { Ajustes, backupAtrasado } from './telas/ajustes'
import { Dieta } from './telas/dieta'
import { Progresso } from './telas/progresso'
import { Treino } from './telas/treino'
import { CHAVE_RASCUNHO } from './treino'
import { Icone } from './ui'

const ABAS = [
  { id: 'dieta', nome: 'Dieta', Icone: Icone.dieta },
  { id: 'treino', nome: 'Treino', Icone: Icone.treino },
  { id: 'progresso', nome: 'Progresso', Icone: Icone.progresso },
  { id: 'ajustes', nome: 'Ajustes', Icone: Icone.ajustes },
] as const

type Aba = (typeof ABAS)[number]['id']

export function App() {
  const [estado, setEstado] = useState(carregar)
  const [aba, setAba] = useState<Aba>(() => (sessionStorage.getItem('aba') as Aba) || 'dieta')
  const [pendente, setPendente] = useState<string | null>(null)
  const [abertura, setAbertura] = useState(true)
  const [aviso, setAviso] = useState('')
  const atualizar = (f: (e: Estado) => Estado) => setEstado(f)
  const estadoAtual = useRef(estado)
  estadoAtual.current = estado
  const verificando = useRef(false)

  /** Busca planos novos no repositório; devolve o resumo para quem pediu (Ajustes). */
  const verificarPlanos = async (manual = false): Promise<string> => {
    const config = lerConfig()
    if (!config || verificando.current || new URLSearchParams(location.search).has('exemplo')) return ''
    if (!manual && config.verificadoEm && Date.now() - Date.parse(config.verificadoEm) < 60_000) return ''
    verificando.current = true
    try {
      const rascunho = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null')
      const r = await sincronizar(config, estadoAtual.current, rascunho)
      if (r.aplicar.length) {
        setEstado((e) => r.aplicar.reduce((x, a) => aplicarArquivo(x, a, null), e))
        if (r.aplicar.some((a) => a.tipo === 'treino')) localStorage.removeItem(CHAVE_RASCUNHO)
      }
      salvarConfig(r.config)
      if (r.mensagens.length && !manual) setAviso(r.mensagens.join(' ')) // no manual, Ajustes mostra
      return r.mensagens.join(' ') || 'Tudo em dia.'
    } catch (e) {
      // automático e sem internet: fica quieto e tenta na próxima
      if (!manual && !(e instanceof ErroSync)) return ''
      const msg = e instanceof ErroSync ? e.message : 'Sem conexão com o GitHub agora.'
      if (!manual) setAviso(msg)
      return msg
    } finally {
      verificando.current = false
    }
  }

  useEffect(() => salvar(estado), [estado])
  useEffect(() => {
    sessionStorage.setItem('aba', aba)
    scrollTo(0, 0)
  }, [aba])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(t)
  }, [aviso])
  useEffect(() => {
    verificarPlanos()
    const aoVoltar = () => document.visibilityState === 'visible' && verificarPlanos()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [])
  useEffect(() => {
    navigator.storage?.persist?.()
    receberCompartilhado().then((texto) => {
      if (texto === null) return
      setPendente(texto)
      setAba('ajustes')
    })
  }, [])

  return (
    <>
      {abertura && <Abertura fim={() => setAbertura(false)} />}
      {aba === 'dieta' && <Dieta dieta={estado.dieta} />}
      {aba === 'treino' && <Treino key={estado.treino?.nome + '|' + estado.treino?.criadoEm} estado={estado} atualizar={atualizar} />}
      {aba === 'progresso' && <Progresso estado={estado} atualizar={atualizar} />}
      {aba === 'ajustes' && (
        <Ajustes estado={estado} atualizar={atualizar} pendente={pendente} limparPendente={() => setPendente(null)} verificarPlanos={verificarPlanos} />
      )}

      <p class="toast" role="status" data-visivel={!!aviso || undefined} onClick={() => setAviso('')}>
        {aviso}
      </p>

      <nav class="abas" aria-label="Seções">
        {ABAS.map((a) => (
          <button
            key={a.id}
            aria-current={aba === a.id ? 'page' : undefined}
            data-alerta={(a.id === 'ajustes' && backupAtrasado(estado)) || undefined}
            onClick={() => setAba(a.id)}
          >
            <a.Icone />
            {a.nome}
          </button>
        ))}
      </nav>
    </>
  )
}

/** Arquivo recebido pelo "Compartilhar" do Android: o service worker guarda e abre ?compartilhado. */
async function receberCompartilhado() {
  if (!new URLSearchParams(location.search).has('compartilhado')) return null
  history.replaceState(null, '', location.pathname)
  const cache = await caches.open('compartilhado')
  const r = await cache.match('__compartilhado')
  if (!r) return null
  await cache.delete('__compartilhado')
  return r.text()
}

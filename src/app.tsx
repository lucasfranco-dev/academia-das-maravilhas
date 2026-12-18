import { useEffect, useRef, useState } from 'preact/hooks'
import type { Estado } from './formatos'
import { Abertura } from './abertura'
import { aplicarArquivo, carregar, gerarBackup, salvar } from './estado'
import { lerArquivo } from './formatos'
import { enviarBackup, ErroSync, lerBackupNuvem, lerConfig, resumo, salvarConfig, sincronizar } from './sync'
import { Ajustes, backupAtrasado, CHAVE_BACKUP } from './telas/ajustes'
import { Dieta } from './telas/dieta'
import { Progresso } from './telas/progresso'
import { Treino } from './telas/treino'
import { CHAVE_RASCUNHO, hojeISO } from './treino'
import { Icone } from './ui'

const ABAS = [
  { id: 'dieta', nome: 'Dieta', Icone: Icone.dieta },
  { id: 'treino', nome: 'Treino', Icone: Icone.treino },
  { id: 'progresso', nome: 'Progresso', Icone: Icone.progresso },
  { id: 'ajustes', nome: 'Ajustes', Icone: Icone.ajustes },
] as const

type Aba = (typeof ABAS)[number]['id']

const EXEMPLO = new URLSearchParams(location.search).has('exemplo')

export function App() {
  const [estado, setEstado] = useState(carregar)
  const [aba, setAba] = useState<Aba>(() => (sessionStorage.getItem('aba') as Aba) || 'dieta')
  const [pendente, setPendente] = useState<string | null>(null)
  const [abertura, setAbertura] = useState(true)
  const [aviso, setAviso] = useState('')
  const atualizar = (f: (e: Estado) => Estado) => setEstado(f)
  const estadoAtual = useRef(estado)
  estadoAtual.current = estado
  const fila = useRef<Promise<unknown>>(Promise.resolve())
  /** Uma conversa com o GitHub por vez: planos e progresso mexem na mesma config. */
  const naFila = <T,>(f: () => Promise<T>): Promise<T> => {
    const p = fila.current.then(f, f)
    fila.current = p.catch(() => {})
    return p
  }

  /** Busca planos novos no repositório; devolve o resumo para quem pediu (Ajustes). */
  const verificarPlanos = (manual = false) =>
    naFila(async (): Promise<string> => {
      let config = lerConfig()
      if (!config || EXEMPLO) return ''
      if (!manual && config.verificadoEm && Date.now() - Date.parse(config.verificadoEm) < 60_000) return ''
      try {
        const mensagens: string[] = []
        if (!config.backup) {
          // primeiro contato deste celular: se ele está vazio, recupera o progresso da nuvem em vez de sobrescrever
          const remoto = await lerBackupNuvem(config)
          const e = estadoAtual.current
          const lido = remoto && !e.sessoes.length && !e.pesagens.length ? lerArquivo(remoto.texto) : null
          if (lido?.ok && lido.arquivo.tipo === 'backup') {
            estadoAtual.current = lido.arquivo.dados.estado
            setEstado(estadoAtual.current)
            mensagens.push('Progresso recuperado da nuvem.')
          }
          config = { ...config, backup: { sha: remoto?.sha ?? null } }
          salvarConfig(config)
        }
        const rascunho = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null')
        const r = await sincronizar(config, estadoAtual.current, rascunho)
        if (r.aplicar.length) {
          setEstado((e) => r.aplicar.reduce((x, a) => aplicarArquivo(x, a, null), e))
          if (r.aplicar.some((a) => a.tipo === 'treino')) localStorage.removeItem(CHAVE_RASCUNHO)
        }
        if (lerConfig()) salvarConfig(r.config) // não reconecta se desconectaram no meio
        mensagens.push(...r.mensagens)
        if (mensagens.length && !manual) setAviso(mensagens.join(' ')) // no manual, Ajustes mostra
        return mensagens.join(' ') || 'Tudo em dia.'
      } catch (e) {
        // automático e sem internet: fica quieto e tenta na próxima
        if (!manual && !(e instanceof ErroSync)) return ''
        const msg = e instanceof ErroSync ? e.message : 'Sem conexão com o GitHub agora.'
        if (!manual) setAviso(msg)
        return msg
      }
    })

  /** Guarda o estado inteiro (planos, treinos, pesagens) como backup.json na pasta da pessoa. */
  const enviarProgresso = () =>
    naFila(async () => {
      const config = lerConfig()
      if (!config?.backup || EXEMPLO) return
      const e = estadoAtual.current
      const hash = await resumo(JSON.stringify(e))
      if (hash === config.backup.hash) return
      try {
        const sha = await enviarBackup(config, JSON.stringify(gerarBackup(e), null, 1), config.backup.sha)
        if (lerConfig()) salvarConfig({ ...config, backup: { sha, hash, em: new Date().toISOString() } })
        localStorage.setItem(CHAVE_BACKUP, hojeISO())
      } catch (err) {
        if (err instanceof ErroSync && lerConfig()) salvarConfig({ ...config, backup: { ...config.backup, erro: err.message } })
      }
    })

  useEffect(() => salvar(estado), [estado])
  useEffect(() => {
    const t = setTimeout(enviarProgresso, 30_000) // junta várias mudanças num envio só
    return () => clearTimeout(t)
  }, [estado])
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
    verificarPlanos().then(enviarProgresso)
    const aoVoltar = () => (document.visibilityState === 'visible' ? verificarPlanos().then(enviarProgresso) : enviarProgresso())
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

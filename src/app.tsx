import { useEffect, useState } from 'preact/hooks'
import type { Estado } from './formatos'
import { Abertura } from './abertura'
import { carregar, salvar } from './estado'
import { Ajustes, backupAtrasado } from './telas/ajustes'
import { Dieta } from './telas/dieta'
import { Progresso } from './telas/progresso'
import { Treino } from './telas/treino'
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
  const atualizar = (f: (e: Estado) => Estado) => setEstado(f)

  useEffect(() => salvar(estado), [estado])
  useEffect(() => {
    sessionStorage.setItem('aba', aba)
    scrollTo(0, 0)
  }, [aba])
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
      {aba === 'treino' && <Treino estado={estado} atualizar={atualizar} />}
      {aba === 'progresso' && <Progresso estado={estado} atualizar={atualizar} />}
      {aba === 'ajustes' && (
        <Ajustes estado={estado} atualizar={atualizar} pendente={pendente} limparPendente={() => setPendente(null)} />
      )}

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

import { useEffect, useState } from 'preact/hooks'
import { carregar, salvar } from './estado'
import { Dieta } from './telas/dieta'
import { Icone } from './ui'

const ABAS = [
  { id: 'dieta', nome: 'Dieta', Icone: Icone.dieta },
  { id: 'treino', nome: 'Treino', Icone: Icone.treino },
  { id: 'progresso', nome: 'Progresso', Icone: Icone.progresso },
] as const

type Aba = (typeof ABAS)[number]['id']

export function App() {
  const [estado] = useState(carregar)
  const [aba, setAba] = useState<Aba>(() => (sessionStorage.getItem('aba') as Aba) || 'dieta')

  useEffect(() => salvar(estado), [estado])
  useEffect(() => {
    sessionStorage.setItem('aba', aba)
    scrollTo(0, 0)
  }, [aba])
  useEffect(() => {
    navigator.storage?.persist?.()
  }, [])

  return (
    <>
      {aba === 'dieta' && <Dieta dieta={estado.dieta} />}
      {aba !== 'dieta' && (
        <main class="tela">
          <header class="topo">
            <h1>{ABAS.find((a) => a.id === aba)!.nome}</h1>
          </header>
          <p class="mudo">Em construção.</p>
        </main>
      )}

      <nav class="abas" aria-label="Seções">
        {ABAS.map((a) => (
          <button key={a.id} aria-current={aba === a.id ? 'page' : undefined} onClick={() => setAba(a.id)}>
            <a.Icone />
            {a.nome}
          </button>
        ))}
      </nav>
    </>
  )
}

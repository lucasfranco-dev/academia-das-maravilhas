import { useEffect, useState } from 'preact/hooks'
import type { Dieta as TDieta } from '../formatos'
import { Folha, Icone } from '../ui'
import './dieta.css'

type Refeicao = TDieta['refeicoes'][number]
type Item = Refeicao['itens'][number]

const minutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))

/** Qual refeição destacar: a que está acontecendo agora ou a próxima do dia. */
export function destaque(refeicoes: Refeicao[], agora: number): { i: number; tipo: 'agora' | 'próxima' } | null {
  for (let i = 0; i < refeicoes.length; i++) {
    const r = refeicoes[i]
    const ini = minutos(r.inicio)
    const fim = r.fim ? minutos(r.fim) : ini + 30 // sem fim: janela de 30 min
    if (agora >= ini && agora <= fim) return { i, tipo: 'agora' }
    if (agora < ini) return { i, tipo: 'próxima' }
  }
  return null
}

const agoraEmMinutos = () => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

const fmt = (n: number) => n.toLocaleString('pt-BR')

export function Dieta({ dieta }: { dieta: TDieta | null }) {
  const [agora, setAgora] = useState(agoraEmMinutos)
  const [troca, setTroca] = useState<Item | null>(null)

  useEffect(() => {
    const t = setInterval(() => setAgora(agoraEmMinutos()), 60_000)
    return () => clearInterval(t)
  }, [])

  if (!dieta)
    return (
      <main class="tela">
        <header class="topo">
          <h1>Dieta</h1>
        </header>
        <div class="vazio">
          <h2>Nenhuma dieta ainda</h2>
          <p class="mudo">Importe o arquivo da sua dieta em Ajustes para ver as refeições aqui.</p>
        </div>
      </main>
    )

  const d = destaque(dieta.refeicoes, agora)
  const m = dieta.metas

  return (
    <main class="tela">
      <span id="dica-trocas" class="oculto">Ver trocas</span>
      <header class="topo">
        <h1>{dieta.nome}</h1>
      </header>

      {m && (m.kcal || m.proteinaG || m.aguaL) && (
        <dl class="metas">
          {m.kcal && <Meta valor={fmt(m.kcal)} unidade="kcal" />}
          {m.proteinaG && <Meta valor={fmt(m.proteinaG)} unidade="g proteína" />}
          {m.aguaL && <Meta valor={fmt(m.aguaL)} unidade="L água" />}
        </dl>
      )}

      <ol class="refeicoes">
        {dieta.refeicoes.map((r, i) => (
          <li key={i} class="refeicao" data-destaque={d?.i === i ? d.tipo : undefined}>
            <div class="horario">
              <span class="num">{r.inicio}</span>
              {r.fim && <span class="num ate">até {r.fim}</span>}
            </div>
            <div>
              <h2>
                {r.nome}
                {d?.i === i && <span class="selo">{d.tipo}</span>}
              </h2>
              <ul class="itens">
                {r.itens.map((it, j) => {
                  const conteudo = (
                    <>
                      <span class="alimento">{it.alimento}</span>
                      <span class="qtd">{it.quantidade}</span>
                    </>
                  )
                  return (
                    <li key={j}>
                      {it.troca ? (
                        <button class="item" onClick={() => setTroca(it)} aria-haspopup="dialog" aria-describedby="dica-trocas">
                          <span class="texto">{conteudo}</span>
                          <Icone.trocar />
                        </button>
                      ) : (
                        <div class="item">
                          <span class="texto">{conteudo}</span>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              {r.obs && <p class="obs mudo">{r.obs}</p>}
            </div>
          </li>
        ))}
      </ol>

      {(dieta.orientacoes?.length || dieta.observacoes?.length) && (
        <section class="orientacoes">
          <h2>Orientações</h2>
          {dieta.orientacoes?.map((o, i) => (
            <details key={i}>
              <summary>{o.titulo}</summary>
              {o.texto.split(/\n\s*\n/).map((p, k) => (
                <p key={k}>{p}</p>
              ))}
            </details>
          ))}
          {dieta.observacoes?.map((o, i) => (
            <p key={i} class="observacao mudo">
              {o}
            </p>
          ))}
        </section>
      )}

      <Folha aberta={!!troca} fechar={() => setTroca(null)}>
        {troca?.troca && dieta.trocas?.[troca.troca] && (
          <>
            <h2>Trocas para {troca.alimento.toLowerCase()}</h2>
            <p class="mudo base">No lugar de {dieta.trocas[troca.troca].base}, pode ser:</p>
            <ul class="opcoes">
              {dieta.trocas[troca.troca].opcoes.map((o, k) => (
                <li key={k}>{o}</li>
              ))}
            </ul>
            <button class="botao" onClick={() => setTroca(null)}>
              Fechar
            </button>
          </>
        )}
      </Folha>
    </main>
  )
}

function Meta({ valor, unidade }: { valor: string; unidade: string }) {
  return (
    <div>
      <dt class="mudo">{unidade}</dt>
      <dd class="num">{valor}</dd>
    </div>
  )
}

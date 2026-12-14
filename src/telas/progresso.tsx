import { useState } from 'preact/hooks'
import { exercicioPorId, type Estado, type Sessao } from '../formatos'
import { Grafico } from '../grafico'
import {
  dataCurta,
  diasEntre,
  exerciciosFeitos,
  historicoExercicio,
  kg,
  mediasSemanais,
  registrarPeso,
  somarDias,
} from '../progresso'
import { formatarSerie, hojeISO, NOME_DIA } from '../treino'
import { Folha } from '../ui'
import './progresso.css'

type Props = { estado: Estado; atualizar: (f: (e: Estado) => Estado) => void }
type Secao = 'peso' | 'treinos' | 'exercicios'

export function Progresso(props: Props) {
  const [secao, setSecao] = useState<Secao>(() => (sessionStorage.getItem('progresso') as Secao) || 'peso')
  const escolher = (s: Secao) => {
    sessionStorage.setItem('progresso', s)
    setSecao(s)
  }

  return (
    <main class="tela progresso">
      <header class="topo">
        <h1>Progresso</h1>
      </header>
      <div class="segmentos" role="tablist">
        {(
          [
            ['peso', 'Peso'],
            ['treinos', 'Treinos'],
            ['exercicios', 'Exercícios'],
          ] as const
        ).map(([id, nome]) => (
          <button key={id} role="tab" aria-selected={secao === id} onClick={() => escolher(id)}>
            {nome}
          </button>
        ))}
      </div>
      {secao === 'peso' && <Peso {...props} />}
      {secao === 'treinos' && <Treinos {...props} />}
      {secao === 'exercicios' && <Exercicios sessoes={props.estado.sessoes} />}
    </main>
  )
}

// ---------- Peso ----------

function Peso({ estado, atualizar }: Props) {
  const [valor, setValor] = useState('')
  const [data, setData] = useState(hojeISO)
  const { pesagens } = estado
  const semanas = mediasSemanais(pesagens)
  const atual = semanas.at(-1)
  const antes = semanas.at(-2)
  const meta = estado.dieta?.metas?.pesoSemanalKg
  // variação por semana, considerando semanas sem pesagem no meio
  const ritmo = atual && antes ? (atual.media - antes.media) / (diasEntre(antes.semana, atual.semana) / 7) : null
  const naMeta = ritmo !== null && meta ? ritmo >= meta.min && ritmo <= meta.max : null

  const registrar = (e: Event) => {
    e.preventDefault()
    const n = Number(valor.replace(',', '.'))
    if (!(n > 20 && n < 400) || !data) return
    atualizar((s) => ({ ...s, pesagens: registrarPeso(s.pesagens, { data, kg: Math.round(n * 10) / 10 }) }))
    setValor('')
  }

  return (
    <>
      <form class="registrar-peso" onSubmit={registrar}>
        <label>
          <span class="oculto">Peso em kg</span>
          <input class="num" inputMode="decimal" placeholder={pesagens.at(-1) ? kg(pesagens.at(-1)!.kg) : '0,0'}
            value={valor} onInput={(e) => setValor(e.currentTarget.value)} />
          <span class="mudo">kg</span>
        </label>
        <input type="date" aria-label="Data da pesagem" value={data} max={hojeISO()} onInput={(e) => setData(e.currentTarget.value)} />
        <button class="botao primario" disabled={!valor}>Registrar</button>
      </form>

      {atual ? (
        <section class="resumo-peso">
          <p class="num grande">{kg(atual.media)} <span>kg</span></p>
          <p class="mudo">
            média da semana de {dataCurta(atual.semana)}, {atual.n} {atual.n === 1 ? 'pesagem' : 'pesagens'}
          </p>
          {ritmo !== null && (
            <p class="ritmo">
              <span class="num">{ritmo > 0 ? '+' : ritmo < 0 ? '−' : ''}{kg(Math.abs(ritmo))} kg</span> por semana
              {naMeta !== null && <span class={naMeta ? 'na-meta' : 'mudo'}>{naMeta ? ', dentro da meta' : ', fora da faixa da meta'}</span>}
            </p>
          )}
          {meta && <p class="mudo meta">Meta: {kg(meta.min)} a {kg(meta.max)} kg por semana</p>}
          <Grafico
            pontos={pesagens.map((p) => ({ data: p.data, y: p.kg }))}
            linha={semanas.map((s) => ({ data: somarDias(s.semana, 3), y: s.media }))}
          />
          <p class="legenda mudo">Pontos: pesagens. Linha: média de cada semana.</p>
        </section>
      ) : (
        <div class="vazio">
          <h2>Nenhuma pesagem ainda</h2>
          <p class="mudo">Pese-se em jejum e registre aqui. A média da semana aparece a partir da primeira pesagem.</p>
        </div>
      )}

      {pesagens.length > 0 && (
        <ul class="lista">
          {[...pesagens].reverse().slice(0, 14).map((p) => (
            <li key={p.data}>
              <span>{dataCurta(p.data)}</span>
              <span class="num">{kg(p.kg)} kg</span>
              <button
                class="remover"
                aria-label={`Apagar pesagem de ${dataCurta(p.data)}`}
                onClick={() =>
                  confirm(`Apagar a pesagem de ${dataCurta(p.data)}?`) &&
                  atualizar((s) => ({ ...s, pesagens: s.pesagens.filter((x) => x.data !== p.data) }))
                }
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// ---------- Treinos ----------

function Treinos({ estado, atualizar }: Props) {
  const [aberta, setAberta] = useState<Sessao | null>(null)
  const sessoes = [...estado.sessoes].reverse()

  if (!sessoes.length)
    return (
      <div class="vazio">
        <h2>Nenhum treino salvo</h2>
        <p class="mudo">Os treinos aparecem aqui depois de tocar em "Finalizar treino".</p>
      </div>
    )

  return (
    <>
      <ul class="lista sessoes">
        {sessoes.map((s, i) => {
          const series = s.exercicios.reduce((n, e) => n + e.series.length, 0)
          return (
            <li key={i}>
              <button onClick={() => setAberta(s)}>
                <span class="data num">{dataCurta(s.data)}</span>
                <span>
                  {NOME_DIA[s.dia]}
                  <span class="mudo"> {s.exercicios.length} exercícios, {series} séries</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <Folha aberta={!!aberta} fechar={() => setAberta(null)}>
        {aberta && (
          <>
            <h2>{NOME_DIA[aberta.dia]}, {dataCurta(aberta.data)}</h2>
            <p class="mudo">{aberta.treino}</p>
            <ul class="detalhe">
              {aberta.exercicios.map((e) => (
                <li key={e.id}>
                  <span>{exercicioPorId.get(e.id)?.nome ?? e.id}</span>
                  <span class="num mudo">{e.series.map(formatarSerie).join('   ')}</span>
                </li>
              ))}
            </ul>
            <button class="botao" onClick={() => setAberta(null)}>Fechar</button>
            <button
              class="apagar"
              onClick={() => {
                if (!confirm('Apagar este treino do histórico?')) return
                atualizar((s) => ({ ...s, sessoes: s.sessoes.filter((x) => x !== aberta) }))
                setAberta(null)
              }}
            >
              Apagar treino
            </button>
          </>
        )}
      </Folha>
    </>
  )
}

// ---------- Exercícios ----------

function Exercicios({ sessoes }: { sessoes: Sessao[] }) {
  const [aberto, setAberto] = useState<string | null>(null)
  const ids = exerciciosFeitos(sessoes)

  if (!ids.length)
    return (
      <div class="vazio">
        <h2>Nenhum exercício registrado</h2>
        <p class="mudo">A evolução de carga de cada exercício aparece depois do primeiro treino salvo.</p>
      </div>
    )

  const hist = aberto ? historicoExercicio(sessoes, aberto) : []

  return (
    <>
      <ul class="lista exercicios">
        {ids.map((id) => {
          const h = historicoExercicio(sessoes, id)
          const dif = h.at(-1)!.kg - h[0].kg
          return (
            <li key={id}>
              <button onClick={() => setAberto(id)}>
                <span>{exercicioPorId.get(id)?.nome ?? id}</span>
                <span class="num">
                  {formatarSerie(h.at(-1)!)}
                  {h.length > 1 && dif !== 0 && <span class="mudo"> {dif > 0 ? '+' : '−'}{kg(Math.abs(dif))} kg</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <Folha aberta={!!aberto} fechar={() => setAberto(null)}>
        {aberto && (
          <>
            <h2>{exercicioPorId.get(aberto)?.nome ?? aberto}</h2>
            <p class="mudo">Melhor série de cada treino</p>
            {hist.some((h) => h.kg) && <Grafico linha={hist.map((h) => ({ data: h.data, y: h.kg }))} />}
            <ul class="detalhe linhas">
              {[...hist].reverse().map((h) => (
                <li key={h.data}>
                  <span>{dataCurta(h.data)}</span>
                  <span class="num">{formatarSerie(h)}</span>
                </li>
              ))}
            </ul>
            <button class="botao" onClick={() => setAberto(null)}>Fechar</button>
          </>
        )}
      </Folha>
    </>
  )
}

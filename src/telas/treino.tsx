import { useEffect, useRef, useState } from 'preact/hooks'
import { DIAS, exercicioPorId, gifUrl, type DiaSemana, type Estado, type ExercicioCatalogo } from '../formatos'
import {
  anterior,
  CHAVE_RASCUNHO,
  DESCANSO_MAX,
  DESCANSO_MIN,
  DESCANSO_SUGERIDO,
  diaDaSemana,
  fecharRascunhoAntigo,
  formatarSerie,
  formatarTempo,
  hojeISO,
  NOME_DIA,
  paraSessao,
  type Rascunho,
  type SerieRascunho,
} from '../treino'
import { Folha } from '../ui'
import './treino.css'

const ROTULO: Record<DiaSemana, string> = {
  segunda: 'seg', terca: 'ter', quarta: 'qua', quinta: 'qui', sexta: 'sex', sabado: 'sáb', domingo: 'dom',
}
const vazia = (): SerieRascunho => ({ kg: '', reps: '', feito: false })

type Props = { estado: Estado; atualizar: (f: (e: Estado) => Estado) => void }

export function Treino({ estado, atualizar }: Props) {
  const hoje = hojeISO()
  const [dia, setDia] = useState<DiaSemana>(diaDaSemana)
  const [rascunho, setRascunho] = useState<Rascunho>(() => {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null') as Rascunho | null
    return salvo?.data === hoje ? salvo : { data: hoje, dias: {} }
  })
  const [ampliado, setAmpliado] = useState<{ ex: ExercicioCatalogo; obs?: string } | null>(null)
  const { treino, sessoes } = estado

  // treino de outro dia que ficou sem finalizar vira sessão
  useEffect(() => {
    const antigo = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null') as Rascunho | null
    const novas = fecharRascunhoAntigo(antigo, treino, hoje)
    if (novas.length) atualizar((e) => ({ ...e, sessoes: [...e.sessoes, ...novas] }))
  }, [])

  useEffect(() => localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(rascunho)), [rascunho])
  useEffect(() => baixarGifs(treino), [treino])
  useManterTelaLigada(Object.values(rascunho.dias).some((d) => d?.some((ex) => ex?.some((s) => s.feito))))

  if (!treino)
    return (
      <main class="tela">
        <header class="topo">
          <h1>Treino</h1>
        </header>
        <div class="vazio">
          <h2>Nenhum treino ainda</h2>
          <p class="mudo">Importe o arquivo do seu treino em Ajustes para ver os exercícios aqui.</p>
        </div>
      </main>
    )

  const plano = treino.dias[dia]
  const exercicios = plano && 'exercicios' in plano ? plano.exercicios : null
  const series = rascunho.dias[dia] ?? []
  const algoFeito = series.some((ex) => ex?.some((s) => s.feito))
  const salvoHoje = sessoes.some((s) => s.data === hoje && s.dia === dia)

  const mudarSerie = (i: number, k: number, mudanca: Partial<SerieRascunho>) =>
    setRascunho((r) => {
      const doDia = [...(r.dias[dia] ?? [])]
      const doEx = [...(doDia[i] ?? [])]
      doEx[k] = { ...(doEx[k] ?? vazia()), ...mudanca }
      doDia[i] = doEx
      return { ...r, dias: { ...r.dias, [dia]: doDia } }
    })

  const finalizar = () => {
    const sessao = paraSessao(rascunho, dia, treino)
    if (!sessao) return
    atualizar((e) => ({ ...e, sessoes: [...e.sessoes, sessao] }))
    setRascunho((r) => ({ ...r, dias: { ...r.dias, [dia]: undefined }, fimDescanso: undefined, propostaDescanso: undefined }))
    scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main class="tela treino">
      <nav class="semana" aria-label="Dias da semana">
        {DIAS.map((d) => {
          const p = treino.dias[d]
          const descanso = !p || 'descanso' in p
          return (
            <button
              key={d}
              aria-pressed={d === dia}
              aria-label={`${NOME_DIA[d]}${descanso ? ', descanso' : ''}${d === diaDaSemana() ? ', hoje' : ''}`}
              class={descanso ? 'descanso' : undefined}
              data-hoje={d === diaDaSemana() || undefined}
              onClick={() => setDia(d)}
            >
              {ROTULO[d]}
            </button>
          )
        })}
      </nav>

      <header class="topo">
        <div>
          <p class="mudo dia">{NOME_DIA[dia]}{dia === diaDaSemana() && ', hoje'}</p>
          <h1>{exercicios ? (plano as { titulo: string }).titulo : 'Descanso'}</h1>
          {salvoHoje && <p class="salvo">Treino salvo hoje</p>}
        </div>
      </header>

      {!exercicios && <p class="mudo">{plano?.titulo ?? 'Dia livre. Bom descanso.'}</p>}

      {exercicios?.map((ex, i) => {
        const cat = exercicioPorId.get(ex.id)!
        const ant = anterior(sessoes, ex.id)
        const alvoReps = /^\d+$/.test(ex.repeticoes) ? ex.repeticoes : ''
        return (
          <section key={i} class="exercicio">
            <div class="cab">
              <button class="gif" onClick={() => setAmpliado({ ex: cat, obs: ex.obs })} aria-label={`Ver ${cat.nome} em tamanho maior`}>
                <img src={gifUrl(ex.id)} alt="" width={84} height={84} loading="lazy" />
              </button>
              <div>
                <h2>{cat.nome}</h2>
                <p class="mudo prescricao">
                  <span class="num">{ex.series} × {ex.repeticoes}</span>
                </p>
                {ex.obs && <p class="obs">{ex.obs}</p>}
              </div>
            </div>

            <table class="series">
              <thead>
                <tr>
                  <th scope="col">Série</th>
                  <th scope="col">Anterior</th>
                  <th scope="col">kg</th>
                  <th scope="col">Reps</th>
                  <th scope="col"><span class="oculto">Feito</span></th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: ex.series }, (_, k) => {
                  const s = series[i]?.[k] ?? vazia()
                  const a = ant?.[k] ?? ant?.at(-1)
                  // sugestão: última vez > série de cima de hoje > repetições prescritas
                  const acima = series[i]?.[k - 1]
                  const phKg = a?.kg ? String(a.kg).replace('.', ',') : acima?.kg ?? ''
                  const phReps = a ? String(a.reps) : acima?.reps || alvoReps
                  return (
                    <tr key={k} data-feito={s.feito || undefined}>
                      <td class="num">{k + 1}</td>
                      <td class="num mudo">{a ? formatarSerie(a) : '–'}</td>
                      <td>
                        <input class="num" inputMode="decimal" aria-label={`Carga da série ${k + 1}, kg`} placeholder={phKg}
                          value={s.kg} onInput={(e) => mudarSerie(i, k, { kg: e.currentTarget.value })} />
                      </td>
                      <td>
                        <input class="num" inputMode="numeric" aria-label={`Repetições da série ${k + 1}`} placeholder={phReps}
                          value={s.reps} onInput={(e) => mudarSerie(i, k, { reps: e.currentTarget.value })} />
                      </td>
                      <td>
                        <button
                          class="check"
                          aria-pressed={s.feito}
                          aria-label={`Série ${k + 1} feita`}
                          onClick={() => {
                            if (s.feito) return mudarSerie(i, k, { feito: false })
                            prepararSom()
                            mudarSerie(i, k, { feito: true, kg: s.kg || phKg, reps: s.reps || phReps })
                            // não começa sozinho: sugere o tempo e a pessoa ajusta antes de iniciar
                            setRascunho((r) => ({ ...r, propostaDescanso: DESCANSO_SUGERIDO, fimDescanso: undefined }))
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
        )
      })}

      {exercicios && (
        <button class="botao primario finalizar" disabled={!algoFeito} onClick={finalizar}>
          Finalizar treino
        </button>
      )}

      {rascunho.propostaDescanso && !rascunho.fimDescanso && (
        <PropostaDescanso
          seg={rascunho.propostaDescanso}
          mudar={(seg) => setRascunho((r) => ({ ...r, propostaDescanso: seg }))}
          iniciar={() => {
            prepararSom()
            setRascunho((r) => {
              const seg = r.propostaDescanso ?? DESCANSO_SUGERIDO
              return { ...r, propostaDescanso: undefined, fimDescanso: Date.now() + seg * 1000, descansoTotal: seg }
            })
          }}
          fechar={() => setRascunho((r) => ({ ...r, propostaDescanso: undefined }))}
        />
      )}

      {rascunho.fimDescanso && (
        <Descanso
          fim={rascunho.fimDescanso}
          total={rascunho.descansoTotal ?? 90}
          mais15={() => setRascunho((r) => ({ ...r, fimDescanso: (r.fimDescanso ?? Date.now()) + 15_000, descansoTotal: (r.descansoTotal ?? 0) + 15 }))}
          encerrar={() => setRascunho((r) => ({ ...r, fimDescanso: undefined }))}
        />
      )}

      <Folha aberta={!!ampliado} fechar={() => setAmpliado(null)}>
        {ampliado && (
          <div class="ampliado">
            <img src={gifUrl(ampliado.ex.id)} alt={`Execução de ${ampliado.ex.nome}`} />
            <h2>{ampliado.ex.nome}</h2>
            <dl>
              <dt>Músculo-alvo</dt>
              <dd>{ampliado.ex.alvo}</dd>
              <dt>Equipamento</dt>
              <dd>{ampliado.ex.equip.join(', ')}</dd>
              <dt>Nome original</dt>
              <dd>{ampliado.ex.en}</dd>
            </dl>
            {ampliado.obs && <p class="obs">{ampliado.obs}</p>}
            <button class="botao" onClick={() => setAmpliado(null)}>Fechar</button>
          </div>
        )}
      </Folha>
    </main>
  )
}

// ---------- Timer de descanso ----------

/** − e + desenhados (os caracteres ficam fora do centro, cada fonte de um jeito). */
const Traco = ({ mais }: { mais?: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d={mais ? 'M5 12h14M12 5v14' : 'M5 12h14'} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
  </svg>
)

/** Depois de marcar a série: tempo sugerido, ajustável, que só conta quando a pessoa inicia. */
function PropostaDescanso(props: { seg: number; mudar: (seg: number) => void; iniciar: () => void; fechar: () => void }) {
  const passo = (d: number) => props.mudar(Math.min(DESCANSO_MAX, Math.max(DESCANSO_MIN, props.seg + d)))
  return (
    <div class="descanso-barra proposta" role="group" aria-label="Descanso">
      <div class="passo">
        <button aria-label="Menos 15 segundos" disabled={props.seg <= DESCANSO_MIN} onClick={() => passo(-15)}>
          <Traco />
        </button>
        <span class="num tempo" aria-live="polite">{formatarTempo(props.seg)}</span>
        <button aria-label="Mais 15 segundos" disabled={props.seg >= DESCANSO_MAX} onClick={() => passo(15)}>
          <Traco mais />
        </button>
      </div>
      <button class="acao principal" onClick={props.iniciar}>
        Iniciar<span class="extra">&nbsp;descanso</span>
      </button>
      <button class="icone" aria-label="Sem descanso agora" onClick={props.fechar}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </button>
    </div>
  )
}

function Descanso(props: { fim: number; total: number; mais15: () => void; encerrar: () => void }) {
  const [agora, setAgora] = useState(Date.now)
  const restante = Math.max(0, Math.ceil((props.fim - agora) / 1000))

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (restante > 0) return
    avisar()
    props.encerrar()
  }, [restante === 0])

  return (
    <div class="descanso-barra" role="timer" aria-live="off">
      <div class="progresso" style={{ transform: `scaleX(${Math.min(1, restante / props.total)})` }} />
      <div class="contagem">
        <span class="rotulo">Descanso</span>
        <span class="num tempo">{formatarTempo(restante)}</span>
      </div>
      <button class="acao" onClick={props.mais15}>+15 s</button>
      <button class="acao" onClick={props.encerrar}>Pular</button>
    </div>
  )
}

// Som e vibração no fim do descanso. O áudio precisa ser liberado num toque (regra do iOS).
let audio: AudioContext | null = null
function prepararSom() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}
function avisar() {
  navigator.vibrate?.([180, 90, 180])
  if (!audio) return
  for (const [inicio, freq] of [[0, 880], [0.22, 1175]] as const) {
    const osc = audio.createOscillator()
    const vol = audio.createGain()
    const t = audio.currentTime + inicio
    osc.frequency.value = freq
    vol.gain.setValueAtTime(0.0001, t)
    vol.gain.exponentialRampToValueAtTime(0.3, t + 0.02)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    osc.connect(vol).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.2)
  }
}

// Tela acesa enquanto há treino em andamento (o sistema solta a trava quando o app vai pro fundo).
function useManterTelaLigada(ativo: boolean) {
  const trava = useRef<WakeLockSentinel | null>(null)
  useEffect(() => {
    if (!ativo || !('wakeLock' in navigator)) return
    const pedir = () => {
      if (document.visibilityState === 'visible')
        navigator.wakeLock.request('screen').then((t) => (trava.current = t), () => {})
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      document.removeEventListener('visibilitychange', pedir)
      trava.current?.release()
    }
  }, [ativo])
}

// Baixa os GIFs do plano para o cache offline (o service worker guarda).
const baixados = new Set<string>()
function baixarGifs(treino: Estado['treino']) {
  if (!treino) return
  for (const d of Object.values(treino.dias))
    if (d && 'exercicios' in d)
      for (const e of d.exercicios)
        if (!baixados.has(e.id)) {
          baixados.add(e.id)
          fetch(gifUrl(e.id), { mode: 'no-cors' }).catch(() => baixados.delete(e.id))
        }
}

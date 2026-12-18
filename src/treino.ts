// Regras do registro de treino: rascunho do dia, carga anterior e fechamento em sessão.
import { DIAS, type DiaSemana, type Sessao, type Treino } from './formatos'

export type SerieRascunho = { kg: string; reps: string; feito: boolean }
/** Treino em andamento: sobrevive a recarregar o app. dias[dia][exercício][série] */
export type Rascunho = {
  data: string
  dias: Partial<Record<DiaSemana, SerieRascunho[][]>>
  propostaDescanso?: number // segundos: série marcada, esperando a pessoa ajustar e iniciar
  fimDescanso?: number // timestamp em ms
  descansoTotal?: number // segundos
}

export const DESCANSO_SUGERIDO = 120
export const DESCANSO_MIN = 15
export const DESCANSO_MAX = 600

export const CHAVE_RASCUNHO = 'academia:rascunho'

export const NOME_DIA: Record<DiaSemana, string> = {
  segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta', quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado', domingo: 'Domingo',
}

export const hojeISO = (d = new Date()) => d.toLocaleDateString('sv-SE') // AAAA-MM-DD local
export const diaDaSemana = (d = new Date()): DiaSemana => DIAS[(d.getDay() + 6) % 7]

const numero = (s: string) => Number(s.replace(',', '.')) || 0

/** Séries da última vez que o exercício foi feito (em qualquer plano). */
export function anterior(sessoes: Sessao[], id: string) {
  for (let i = sessoes.length - 1; i >= 0; i--) {
    const e = sessoes[i].exercicios.find((x) => x.id === id)
    if (e?.series.length) return e.series
  }
  return null
}

/** Converte o rascunho de um dia em sessão, só com as séries marcadas. Null se nada foi feito. */
export function paraSessao(r: Rascunho, dia: DiaSemana, treino: Treino): Sessao | null {
  const plano = treino.dias[dia]
  const series = r.dias[dia]
  if (!plano || !('exercicios' in plano) || !series) return null
  const exercicios = plano.exercicios
    .map((ex, i) => ({
      id: ex.id,
      series: (series[i] ?? []).filter((s) => s.feito).map((s) => ({ kg: numero(s.kg), reps: Math.round(numero(s.reps)) })),
    }))
    .filter((e) => e.series.length)
  return exercicios.length ? { data: r.data, dia, treino: treino.nome, exercicios } : null
}

/** Rascunhos de dias anteriores viram sessões (treino esquecido sem finalizar não se perde). */
export function fecharRascunhoAntigo(r: Rascunho | null, treino: Treino | null, hoje: string): Sessao[] {
  if (!r || r.data === hoje || !treino) return []
  return DIAS.map((d) => paraSessao(r, d, treino)).filter((s): s is Sessao => !!s)
}

export const formatarSerie = (s: { kg: number; reps: number }) =>
  s.kg ? `${s.kg.toLocaleString('pt-BR')} × ${s.reps}` : `${s.reps} reps`

export const formatarTempo = (seg: number) => `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`

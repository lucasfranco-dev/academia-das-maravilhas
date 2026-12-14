// Cálculos da aba Progresso. Datas sempre como 'AAAA-MM-DD' (dia local).
import type { Pesagem, Sessao } from './formatos'

const paraData = (iso: string) => new Date(`${iso}T12:00:00`) // meio-dia evita erro de fuso
const paraISO = (d: Date) => d.toLocaleDateString('sv-SE')

/** Segunda-feira da semana da data. */
export function inicioSemana(iso: string) {
  const d = paraData(iso)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return paraISO(d)
}

export function somarDias(iso: string, n: number) {
  const d = paraData(iso)
  d.setDate(d.getDate() + n)
  return paraISO(d)
}

export const diasEntre =(a: string, b: string) => Math.round((paraData(b).getTime() - paraData(a).getTime()) / 86_400_000)

/** Média do peso por semana (segunda a domingo), em ordem. */
export function mediasSemanais(pesagens: Pesagem[]) {
  const grupos = new Map<string, number[]>()
  for (const p of [...pesagens].sort((a, b) => a.data.localeCompare(b.data))) {
    const s = inicioSemana(p.data)
    grupos.set(s, [...(grupos.get(s) ?? []), p.kg])
  }
  return [...grupos].map(([semana, kgs]) => ({ semana, media: kgs.reduce((a, b) => a + b, 0) / kgs.length, n: kgs.length }))
}

/** Adiciona ou substitui a pesagem do dia, mantendo a lista em ordem. */
export const registrarPeso = (pesagens: Pesagem[], p: Pesagem) =>
  [...pesagens.filter((x) => x.data !== p.data), p].sort((a, b) => a.data.localeCompare(b.data))

/** Melhor série (maior carga; empate: mais repetições) de cada sessão em que o exercício aparece. */
export function historicoExercicio(sessoes: Sessao[], id: string) {
  const r: { data: string; kg: number; reps: number }[] = []
  for (const s of sessoes) {
    const e = s.exercicios.find((x) => x.id === id)
    if (!e?.series.length) continue
    const melhor = e.series.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a))
    r.push({ data: s.data, ...melhor })
  }
  return r.sort((a, b) => a.data.localeCompare(b.data))
}

/** Exercícios já feitos, do mais recente para o mais antigo. */
export function exerciciosFeitos(sessoes: Sessao[]) {
  const vistos = new Map<string, string>()
  for (const s of [...sessoes].sort((a, b) => b.data.localeCompare(a.data)))
    for (const e of s.exercicios) if (e.series.length && !vistos.has(e.id)) vistos.set(e.id, s.data)
  return [...vistos.keys()]
}

export const kg = (n: number, casas = 1) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas })

export const dataCurta = (iso: string) =>
  paraData(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace(' de ', ' ').replace('.', '') // "13 dez"

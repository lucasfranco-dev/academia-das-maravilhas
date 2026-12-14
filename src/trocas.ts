// "Ver mais trocas": equivalências calculadas com a Tabela TACO (valores por 100 g em alimentos.json).
import dados from './alimentos.json'

export type Alimento = (typeof dados.alimentos)[number] & { unidade?: { g: number; nome: string } }
type Macro = 'p' | 'c' | 'kcal'
const alimentos = dados.alimentos as Alimento[]
const grupos = dados.grupos as Record<string, { nome: string; macro: Macro }>

export const NOME_MACRO: Record<Macro, string> = { p: 'proteína', c: 'carboidrato', kcal: 'kcal' }

const normalizar = (s: string) => ' ' + s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9,.]+/g, ' ') + ' '
const numero = (s: string) => Number(s.replace(',', '.'))

/** Reconhece o alimento e a quantidade em textos como "Arroz 200 g", "3 ovos" ou "1 banana". */
export function reconhecer(texto: string): { alimento: Alimento; gramas: number } | null {
  const t = normalizar(texto)
  let alimento: Alimento | undefined
  let tamanho = 0
  for (const a of alimentos)
    for (const ap of a.apelidos)
      if (ap.length > tamanho && t.includes(` ${ap} `)) [alimento, tamanho] = [a, ap.length]
  if (!alimento) return null

  const g = t.match(/ (\d+(?:[.,]\d+)?) ?g /)
  if (g) return { alimento, gramas: numero(g[1]) }
  // "3 ovos": só conta unidades se não houver outra medida (xícara, colher…)
  const n = t.match(/^ (\d+(?:[.,]\d+)?) /)
  if (n && alimento.unidade && !/xicara|colher|fatia|concha|copo|scoop|pote|porcao/.test(t))
    return { alimento, gramas: numero(n[1]) * alimento.unidade.g }
  return null
}

const arredondar = (g: number) => (g < 30 ? Math.round(g) : Math.round(g / 5) * 5)
const LIMITE_G = 600 // acima disso a troca não é uma porção realista

export type Equivalente = { alimento: Alimento; gMacro: number | null; gKcal: number }

/** Outros alimentos do mesmo grupo, na quantidade com o mesmo macro principal e com as mesmas kcal. */
export function equivalentes(base: { alimento: Alimento; gramas: number }) {
  const { alimento, gramas } = base
  const macro = grupos[alimento.grupo].macro
  const kcal = (gramas * alimento.kcal) / 100
  const alvoMacro = macro === 'kcal' ? null : (gramas * alimento[macro]) / 100
  const lista: Equivalente[] = []
  for (const a of alimentos) {
    if (a.grupo !== alimento.grupo || a.id === alimento.id || !a.kcal) continue
    const gKcal = arredondar((kcal / a.kcal) * 100)
    const gMacro = alvoMacro === null || !a[macro as 'p' | 'c'] ? null : arredondar((alvoMacro / a[macro as 'p' | 'c']) * 100)
    if ((gMacro ?? gKcal) > LIMITE_G) continue
    lista.push({ alimento: a, gMacro, gKcal })
  }
  return { grupo: grupos[alimento.grupo].nome, macro, kcal: Math.round(kcal), valorMacro: alvoMacro === null ? null : Math.round(alvoMacro), lista }
}

/** "≈ 2 unidades" para alimentos que se medem por unidade. */
export function emUnidades(a: Alimento, gramas: number) {
  if (!a.unidade) return null
  const n = Math.round((gramas / a.unidade.g) * 2) / 2
  if (n < 0.5) return null
  const plural = n > 1 ? a.unidade.nome.replace(/^(\S+)/, (w) => (w.endsWith('a') || w.endsWith('e') ? w + 's' : w)) : a.unidade.nome
  return `≈ ${n.toLocaleString('pt-BR')} ${plural}`
}

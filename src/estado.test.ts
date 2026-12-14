import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { aplicarArquivo, estadoVazio, gerarBackup, usarAnterior } from './estado'
import { lerArquivo, type Arquivo } from './formatos'
import type { Rascunho } from './treino'

const ler = (f: string) => {
  const r = lerArquivo(readFileSync(new URL(`../exemplos/${f}`, import.meta.url), 'utf8'))
  if (!r.ok) throw new Error(r.erros.join())
  return r.arquivo
}
const dieta = ler('dieta.exemplo.json') as Extract<Arquivo, { tipo: 'dieta' }>
const treino = ler('treino.exemplo.json') as Extract<Arquivo, { tipo: 'treino' }>

describe('aplicarArquivo', () => {
  it('primeira dieta não cria anterior; a segunda guarda a primeira', () => {
    const e1 = aplicarArquivo(estadoVazio(), dieta, null)
    expect(e1.dieta?.nome).toBe('Dieta exemplo')
    expect(e1.anteriores.dietas).toEqual([])
    const nova = { ...dieta, dados: { ...dieta.dados, nome: 'Nova' } }
    const e2 = aplicarArquivo(e1, nova, null)
    expect(e2.dieta?.nome).toBe('Nova')
    expect(e2.anteriores.dietas.map((d) => d.nome)).toEqual(['Dieta exemplo'])
  })

  it('trocar treino salva o treino em andamento como sessão', () => {
    const e1 = aplicarArquivo(estadoVazio(), treino, null)
    const r: Rascunho = { data: '2026-12-14', dias: { segunda: [[{ kg: '40', reps: '10', feito: true }]] } }
    const e2 = aplicarArquivo(e1, { ...treino, dados: { ...treino.dados, nome: 'Novo' } }, r)
    expect(e2.treino?.nome).toBe('Novo')
    expect(e2.sessoes).toEqual([
      { data: '2026-12-14', dia: 'segunda', treino: 'Treino exemplo', exercicios: [{ id: 'EIeI8Vf', series: [{ kg: 40, reps: 10 }] }] },
    ])
    expect(e2.anteriores.treinos).toHaveLength(1)
  })

  it('backup substitui tudo e passa pela validação de ida e volta', () => {
    const e = { ...aplicarArquivo(estadoVazio(), dieta, null), pesagens: [{ data: '2026-12-14', kg: 82 }] }
    const r = lerArquivo(JSON.stringify(gerarBackup(e)))
    expect(r.ok).toBe(true)
    if (r.ok) expect(aplicarArquivo(estadoVazio(), r.arquivo, null)).toEqual(e)
  })

  it('usarAnterior troca o atual pelo escolhido', () => {
    let e = aplicarArquivo(estadoVazio(), dieta, null)
    e = aplicarArquivo(e, { ...dieta, dados: { ...dieta.dados, nome: 'Nova' } }, null)
    e = usarAnterior(e, 'dieta', 0)
    expect(e.dieta?.nome).toBe('Dieta exemplo')
    expect(e.anteriores.dietas.map((d) => d.nome)).toEqual(['Nova'])
  })
})

import { describe, expect, it } from 'vitest'
import type { Sessao, Treino } from './formatos'
import { anterior, diaDaSemana, fecharRascunhoAntigo, formatarSerie, paraSessao, type Rascunho } from './treino'

const treino: Treino = {
  tipo: 'treino',
  versao: 1,
  nome: 'T',
  criadoEm: '2026-12-01',
  dias: {
    segunda: {
      titulo: 'A',
      exercicios: [
        { id: 'a', series: 2, repeticoes: '10' },
        { id: 'b', series: 1, repeticoes: '12' },
      ],
    },
    terca: { descanso: true },
  },
}

const s = (kg: string, reps: string, feito = true) => ({ kg, reps, feito })

describe('treino', () => {
  it('dia da semana começa na segunda', () => {
    expect(diaDaSemana(new Date(2026, 11, 14))).toBe('segunda') // 14/12/2026 é segunda
    expect(diaDaSemana(new Date(2026, 11, 20))).toBe('domingo')
  })

  it('paraSessao guarda só séries marcadas, com vírgula decimal', () => {
    const r: Rascunho = { data: '2026-12-14', dias: { segunda: [[s('22,5', '10'), s('25', '8', false)], [s('', '12', false)]] } }
    expect(paraSessao(r, 'segunda', treino)).toEqual({
      data: '2026-12-14',
      dia: 'segunda',
      treino: 'T',
      exercicios: [{ id: 'a', series: [{ kg: 22.5, reps: 10 }] }],
    })
  })

  it('paraSessao sem nada marcado ou em dia de descanso = null', () => {
    const r: Rascunho = { data: '2026-12-14', dias: { segunda: [[s('20', '10', false)]] } }
    expect(paraSessao(r, 'segunda', treino)).toBeNull()
    expect(paraSessao(r, 'terca', treino)).toBeNull()
  })

  it('anterior pega a sessão mais recente com o exercício', () => {
    const sessoes: Sessao[] = [
      { data: '2026-12-01', dia: 'segunda', treino: 'T', exercicios: [{ id: 'a', series: [{ kg: 20, reps: 10 }] }] },
      { data: '2026-12-08', dia: 'segunda', treino: 'T', exercicios: [{ id: 'a', series: [{ kg: 22, reps: 10 }] }] },
      { data: '2026-12-09', dia: 'terca', treino: 'T', exercicios: [{ id: 'b', series: [{ kg: 5, reps: 12 }] }] },
    ]
    expect(anterior(sessoes, 'a')).toEqual([{ kg: 22, reps: 10 }])
    expect(anterior(sessoes, 'z')).toBeNull()
  })

  it('rascunho de ontem vira sessão; de hoje não', () => {
    const r: Rascunho = { data: '2026-12-13', dias: { segunda: [[s('20', '10')]] } }
    expect(fecharRascunhoAntigo(r, treino, '2026-12-14')).toHaveLength(1)
    expect(fecharRascunhoAntigo({ ...r, data: '2026-12-14' }, treino, '2026-12-14')).toEqual([])
  })

  it('formatarSerie', () => {
    expect(formatarSerie({ kg: 22.5, reps: 10 })).toBe('22,5 × 10')
    expect(formatarSerie({ kg: 0, reps: 15 })).toBe('15 reps')
  })
})

import { describe, expect, it } from 'vitest'
import type { Sessao } from './formatos'
import { diasEntre, exerciciosFeitos, historicoExercicio, inicioSemana, mediasSemanais, registrarPeso } from './progresso'

describe('progresso', () => {
  it('semana começa na segunda', () => {
    expect(inicioSemana('2026-12-14')).toBe('2026-12-14') // segunda
    expect(inicioSemana('2026-12-20')).toBe('2026-12-14') // domingo
    expect(inicioSemana('2027-01-01')).toBe('2026-12-28') // virada de ano
  })

  it('diasEntre', () => expect(diasEntre('2026-12-28', '2027-01-04')).toBe(7))

  it('média semanal', () => {
    const m = mediasSemanais([
      { data: '2026-12-16', kg: 82 },
      { data: '2026-12-14', kg: 83 },
      { data: '2026-12-21', kg: 81.5 },
    ])
    expect(m).toEqual([
      { semana: '2026-12-14', media: 82.5, n: 2 },
      { semana: '2026-12-21', media: 81.5, n: 1 },
    ])
  })

  it('registrarPeso substitui o mesmo dia e ordena', () => {
    const p = registrarPeso([{ data: '2026-12-15', kg: 82 }, { data: '2026-12-14', kg: 83 }], { data: '2026-12-15', kg: 81.8 })
    expect(p).toEqual([{ data: '2026-12-14', kg: 83 }, { data: '2026-12-15', kg: 81.8 }])
  })

  const sessoes: Sessao[] = [
    { data: '2026-12-08', dia: 'segunda', treino: 'T', exercicios: [{ id: 'a', series: [{ kg: 40, reps: 10 }, { kg: 42, reps: 6 }] }] },
    { data: '2026-12-01', dia: 'segunda', treino: 'T', exercicios: [{ id: 'a', series: [{ kg: 40, reps: 8 }, { kg: 40, reps: 10 }] }, { id: 'b', series: [] }] },
    { data: '2026-12-09', dia: 'terca', treino: 'T', exercicios: [{ id: 'c', series: [{ kg: 0, reps: 15 }] }] },
  ]

  it('histórico pega a melhor série de cada sessão, em ordem', () => {
    expect(historicoExercicio(sessoes, 'a')).toEqual([
      { data: '2026-12-01', kg: 40, reps: 10 },
      { data: '2026-12-08', kg: 42, reps: 6 },
    ])
  })

  it('exercícios feitos: mais recentes primeiro, ignora sem séries', () => {
    expect(exerciciosFeitos(sessoes)).toEqual(['c', 'a'])
  })
})

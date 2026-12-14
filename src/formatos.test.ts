import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lerArquivo } from './formatos'

const ler = (f: string) => readFileSync(new URL(`../exemplos/${f}`, import.meta.url), 'utf8')
const dieta = () => JSON.parse(ler('dieta.exemplo.json'))
const erros = (obj: unknown) => {
  const r = lerArquivo(JSON.stringify(obj))
  if (r.ok) throw new Error('deveria ter falhado')
  return r.erros
}

describe('lerArquivo', () => {
  it('aceita os exemplos', () => {
    for (const f of ['dieta.exemplo.json', 'treino.exemplo.json']) {
      const r = lerArquivo(ler(f))
      expect(r.ok, JSON.stringify(r)).toBe(true)
    }
  })

  it('aceita BOM no início (arquivos salvos no Windows)', () => {
    expect(lerArquivo('﻿' + ler('dieta.exemplo.json')).ok).toBe(true)
  })

  it('rejeita JSON quebrado', () => {
    expect(lerArquivo('{ "tipo": "dieta", ').ok).toBe(false)
  })

  it('rejeita tipo desconhecido', () => {
    expect(erros({ tipo: 'receita' })[0]).toMatch(/"tipo"/)
  })

  it('aponta o campo com erro, contando a partir de 1, em português', () => {
    const d = dieta()
    delete d.refeicoes[2].itens[0].quantidade
    expect(erros(d)).toEqual([expect.stringMatching(/^refeicoes\[3\] › itens\[1\] › quantidade: campo obrigatório$/)])
  })

  it('valida horário e troca inexistente', () => {
    const d = dieta()
    d.refeicoes[0].inicio = '5h15'
    d.refeicoes[1].itens[0].troca = 'nao-existe'
    const e = erros(d)
    expect(e).toContainEqual(expect.stringMatching(/refeicoes\[1\] › inicio: use o formato HH:MM/))
    expect(e).toContainEqual(expect.stringMatching(/troca "nao-existe" não existe/))
  })

  it('rejeita campo desconhecido (pega erro de digitação do agente)', () => {
    const d = dieta()
    d.refeicoes[0].horario = '05:15'
    expect(erros(d).join()).toMatch(/horario/)
  })

  it('treino: dia inválido e séries não inteiras', () => {
    const t = JSON.parse(ler('treino.exemplo.json'))
    t.dias.feriado = { descanso: true }
    t.dias.segunda.exercicios[0].series = 3.5
    const e = erros(t).join('\n')
    expect(e).toMatch(/feriado/)
    expect(e).toMatch(/dias › segunda/)
  })

  it('treino: dia sem exercícios explica o formato', () => {
    const t = JSON.parse(ler('treino.exemplo.json'))
    t.dias.sexta = { titulo: 'B' }
    expect(erros(t)).toEqual(['dias › sexta: cada dia precisa de "titulo" e "exercicios", ou ser { "descanso": true }'])
  })

  it('treino: exercício fora do catálogo', () => {
    const t = JSON.parse(ler('treino.exemplo.json'))
    t.dias.terca.exercicios[1].id = 'naoexiste'
    expect(erros(t)).toEqual([expect.stringMatching(/^dias › terca › exercicios\[2\] › id: exercício "naoexiste" não existe no catálogo$/)])
  })

  it('backup: ida e volta do estado', () => {
    const backup = {
      tipo: 'backup',
      versao: 1,
      exportadoEm: '2026-12-14T10:00:00Z',
      estado: {
        dieta: dieta(),
        treino: null,
        anteriores: { dietas: [], treinos: [] },
        sessoes: [{ data: '2026-12-14', dia: 'segunda', treino: 'Treino exemplo', exercicios: [{ id: 'x', series: [{ kg: 40, reps: 10 }] }] }],
        pesagens: [{ data: '2026-12-14', kg: 82.4 }],
      },
    }
    const r = lerArquivo(JSON.stringify(backup))
    expect(r.ok && r.arquivo.tipo).toBe('backup')
  })
})

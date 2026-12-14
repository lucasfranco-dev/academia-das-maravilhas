import { describe, expect, it } from 'vitest'
import { destaque } from './dieta'

const r = (inicio: string, fim?: string) => ({ nome: 'x', inicio, fim, itens: [{ alimento: 'a', quantidade: '1' }] })
const dia = [r('05:15', '05:30'), r('07:15', '08:00'), r('11:00'), r('18:30', '19:00')]
const h = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))

describe('destaque', () => {
  it('madrugada: próxima é a primeira', () => expect(destaque(dia, h('04:00'))).toEqual({ i: 0, tipo: 'próxima' }))
  it('dentro da janela: agora', () => expect(destaque(dia, h('07:40'))).toEqual({ i: 1, tipo: 'agora' }))
  it('sem fim: 30 min de janela', () => expect(destaque(dia, h('11:20'))).toEqual({ i: 2, tipo: 'agora' }))
  it('entre refeições: próxima', () => expect(destaque(dia, h('12:00'))).toEqual({ i: 3, tipo: 'próxima' }))
  it('depois da última: nada', () => expect(destaque(dia, h('21:00'))).toBeNull())
})

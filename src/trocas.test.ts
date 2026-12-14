import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { emUnidades, equivalentes, reconhecer } from './trocas'

describe('reconhecer', () => {
  it('reconhece todas as bases da dieta de exemplo', () => {
    const d = JSON.parse(readFileSync(new URL('../exemplos/dieta.exemplo.json', import.meta.url), 'utf8'))
    const r = Object.values(d.trocas as Record<string, { base: string }>).map((t) => {
      const x = reconhecer(t.base)
      return x && `${x.alimento.nome} ${x.gramas}`
    })
    expect(r).toEqual([
      'Arroz branco cozido 200',
      'Peito de frango grelhado 150',
      'Feijão carioca cozido 100',
      'Pão francês 50',
      'Banana prata 75',
      'Doce de leite 20',
      'Ovo cozido 150',
    ])
  })

  it('prefere o apelido mais específico e ignora medidas sem peso', () => {
    expect(reconhecer('Pão de forma integral 50 g')?.alimento.nome).toBe('Pão de forma integral')
    expect(reconhecer('Feijão preto 80g')?.gramas).toBe(80)
    expect(reconhecer('1 xícara de morango')).toBeNull()
    expect(reconhecer('Whey 30 g')).toBeNull()
  })
})

describe('equivalentes', () => {
  it('frango: mesma proteína e mesmas kcal', () => {
    const e = equivalentes(reconhecer('Frango 150 g')!)
    expect(e.macro).toBe('p')
    expect(e.valorMacro).toBe(48) // 150 g × 32 g/100 g
    const patinho = e.lista.find((x) => x.alimento.nome === 'Patinho grelhado')!
    expect(patinho.gMacro).toBe(135) // 48 g ÷ 35,9 g/100 g
    expect(e.lista.some((x) => x.alimento.nome === 'Peito de frango grelhado')).toBe(false)
    expect(e.lista.some((x) => x.alimento.nome === 'Tofu')).toBe(false) // 727 g: porção irreal
  })

  it('doces comparam só kcal', () => {
    const e = equivalentes(reconhecer('Doce de leite 20 g')!)
    expect(e.valorMacro).toBeNull()
    expect(e.lista.every((x) => x.gMacro === null)).toBe(true)
  })

  it('unidades', () => {
    const ovo = reconhecer('3 ovos')!.alimento
    expect(emUnidades(ovo, 100)).toBe('≈ 2 unidades')
    expect(emUnidades(ovo, 50)).toBe('≈ 1 unidade')
  })
})

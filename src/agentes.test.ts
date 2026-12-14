// As instruções dos agentes (pasta agentes/) precisam continuar batendo com o app.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import catalogo from './catalogo.json'
import { lerArquivo } from './formatos'

const ler = (f: string) => readFileSync(new URL(`../agentes/${f}`, import.meta.url), 'utf8')
const doc = { dieta: ler('INSTRUCOES-AGENTE-DIETA.md'), treino: ler('INSTRUCOES-AGENTE-TREINO.md') }
const exemplo = (md: string) => JSON.parse(md.match(/```json\n(\{\n\s+"tipo"[\s\S]*?)\n```/)![1])
const erros = (o: unknown) => {
  const r = lerArquivo(JSON.stringify(o))
  return r.ok ? [] : r.erros
}

describe('instruções dos agentes', () => {
  it('exemplos completos são aceitos', () => {
    expect(erros(exemplo(doc.dieta))).toEqual([])
    expect(erros(exemplo(doc.treino))).toEqual([])
  })

  it('mensagens de erro citadas na dieta são as do app', () => {
    const d = exemplo(doc.dieta)
    delete d.refeicoes[2].itens[0].quantidade
    d.refeicoes[1].inicio = '7:15'
    d.refeicoes[0].itens[1].troca = 'pão'
    for (const e of erros(d)) expect(doc.dieta).toContain(e)
  })

  it('mensagens de erro citadas no treino são as do app', () => {
    // o id só é conferido quando o resto do arquivo está certo, por isso dois arquivos
    const t1 = exemplo(doc.treino)
    t1.dias.segunda.exercicios[1].id = 'XyZ123a'
    const t2 = exemplo(doc.treino)
    delete t2.dias.segunda.exercicios[0].series
    t2.dias.sexta = { titulo: 'B' }
    const todos = [...erros(t1), ...erros(t2)]
    expect(todos).toHaveLength(3)
    for (const e of todos) expect(doc.treino).toContain(e)
  })

  it('CSV do catálogo tem os mesmos exercícios do app', () => {
    const ids = ler('catalogo-exercicios.csv').trim().split('\n').slice(1).map((l) => l.split(';')[0])
    expect(ids).toEqual(catalogo.map((c) => c.id))
  })
})

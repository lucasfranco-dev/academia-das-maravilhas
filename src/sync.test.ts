import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { aplicarArquivo, estadoVazio } from './estado'
import { lerArquivo } from './formatos'
import { sincronizar, type ConfigSync } from './sync'
import type { Rascunho } from './treino'

const texto = (f: string) => readFileSync(new URL(`../exemplos/${f}`, import.meta.url), 'utf8')
const dietaTxt = texto('dieta.exemplo.json')
const treinoTxt = texto('treino.exemplo.json')

// GitHub de mentira: lista a pasta e devolve o conteúdo bruto dos arquivos
function github(arquivos: Record<string, { sha: string; conteudo: string }>) {
  const f = vi.fn(async (url: string) => {
    const caminho = url.split('/contents/')[1]
    if (caminho === 'lucas') return Response.json(Object.entries(arquivos).map(([name, a]) => ({ name, sha: a.sha })))
    const a = arquivos[caminho.replace('lucas/', '')]
    return a ? new Response(a.conteudo) : new Response('', { status: 404 })
  })
  vi.stubGlobal('fetch', f)
  return f
}
afterEach(() => vi.unstubAllGlobals())

const config: ConfigSync = { token: 't', perfil: 'lucas', shas: {} }

describe('sincronizar', () => {
  it('aplica dieta e treino novos e guarda as versões', async () => {
    github({ 'dieta.json': { sha: 'd1', conteudo: dietaTxt }, 'treino.json': { sha: 't1', conteudo: treinoTxt } })
    const r = await sincronizar(config, estadoVazio(), null)
    expect(r.mensagens).toEqual(['Dieta atualizada: "Dieta exemplo".', 'Treino atualizado: "Treino exemplo".'])
    expect(r.aplicar.map((a) => a.tipo)).toEqual(['dieta', 'treino'])
    expect(r.config.shas).toEqual({ dieta: 'd1', treino: 't1' })
  })

  it('não baixa de novo o que não mudou', async () => {
    const f = github({ 'dieta.json': { sha: 'd1', conteudo: dietaTxt } })
    const r = await sincronizar({ ...config, shas: { dieta: 'd1' } }, estadoVazio(), null)
    expect(r.aplicar).toEqual([])
    expect(f).toHaveBeenCalledTimes(1) // só a listagem
  })

  it('mesmo conteúdo já em uso: só registra a versão, sem criar plano anterior', async () => {
    github({ 'dieta.json': { sha: 'd2', conteudo: dietaTxt } })
    const lido = lerArquivo(dietaTxt)
    if (!lido.ok) throw new Error()
    const e = aplicarArquivo(estadoVazio(), lido.arquivo, null)
    const r = await sincronizar(config, e, null)
    expect(r.aplicar).toEqual([])
    expect(r.mensagens).toEqual([])
    expect(r.config.shas.dieta).toBe('d2')
  })

  it('treino em andamento: adia a troca do treino', async () => {
    github({ 'treino.json': { sha: 't1', conteudo: treinoTxt } })
    const rascunho: Rascunho = { data: '2026-12-17', dias: { segunda: [[{ kg: '40', reps: '10', feito: true }]] } }
    const r = await sincronizar(config, estadoVazio(), rascunho)
    expect(r.aplicar).toEqual([])
    expect(r.mensagens[0]).toContain('quando você finalizar')
    expect(r.config.shas.treino).toBeUndefined() // tenta de novo na próxima
  })

  it('arquivo online inválido não muda nada', async () => {
    github({ 'treino.json': { sha: 't1', conteudo: '{"tipo":"treino"}' } })
    const r = await sincronizar(config, estadoVazio(), null)
    expect(r.aplicar).toEqual([])
    expect(r.mensagens).toHaveLength(1)
  })
})

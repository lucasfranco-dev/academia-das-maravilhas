// Formatos dos arquivos importados (dieta, treino, backup) e a validação deles.
// Este arquivo é a fonte da verdade: as instruções dos agentes descrevem exatamente isto.
import { z } from 'zod'
import catalogo from './catalogo.json'

export type ExercicioCatalogo = (typeof catalogo)[number]
export const exercicioPorId = new Map(catalogo.map((e) => [e.id, e]))
export const gifUrl = (id: string) => `https://static.exercisedb.dev/media/${id}.gif`

z.config(z.locales.ptBR())
z.config({ customError: (i) => (i.code === 'invalid_type' && i.input === undefined ? 'campo obrigatório' : undefined) })

const texto = z.string().trim().min(1, 'não pode ficar vazio')
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'use o formato HH:MM (ex.: 07:30)')
const data = z.iso.date({ error: 'use o formato AAAA-MM-DD (ex.: 2026-12-14)' })

// ---------- Dieta ----------

const item = z.strictObject({
  alimento: texto,
  quantidade: texto,
  troca: texto.optional(), // chave em "trocas"
})

const refeicao = z.strictObject({
  nome: texto,
  inicio: hora,
  fim: hora.optional(),
  itens: z.array(item).min(1),
  obs: texto.optional(),
})

export const dietaSchema = z
  .strictObject({
    tipo: z.literal('dieta'),
    versao: z.literal(1),
    nome: texto,
    criadaEm: data,
    metas: z
      .strictObject({
        kcal: z.number().positive().optional(),
        proteinaG: z.number().positive().optional(),
        aguaL: z.number().positive().optional(),
        // variação de peso por semana; negativo = perder (ex.: { "min": -0.8, "max": -0.4 })
        pesoSemanalKg: z.strictObject({ min: z.number(), max: z.number() }).optional(),
      })
      .optional(),
    refeicoes: z.array(refeicao).min(1),
    trocas: z.record(z.string(), z.strictObject({ base: texto, opcoes: z.array(texto).min(1) })).optional(),
    orientacoes: z.array(z.strictObject({ titulo: texto, texto })).optional(),
    observacoes: z.array(texto).optional(),
  })
  .superRefine((d, ctx) => {
    d.refeicoes.forEach((r, i) =>
      r.itens.forEach((it, j) => {
        if (it.troca && !d.trocas?.[it.troca])
          ctx.addIssue({
            code: 'custom',
            path: ['refeicoes', i, 'itens', j, 'troca'],
            message: `a troca "${it.troca}" não existe em "trocas"`,
          })
      }),
    )
  })

// ---------- Treino ----------

export const DIAS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'] as const
export type DiaSemana = (typeof DIAS)[number]

const exercicio = z.strictObject({
  id: texto, // id do catalogo-exercicios.json
  series: z.int().min(1).max(20),
  repeticoes: texto, // "10", "8–12", "30 s", "até a falha"
  descansoSeg: z.int().min(0).max(600).optional(), // ignorado: arquivos antigos ainda trazem; o descanso é escolhido no app
  obs: texto.optional(),
})

const diaTreino = z.union(
  [
    z.strictObject({ descanso: z.literal(true), titulo: texto.optional() }),
    z.strictObject({ titulo: texto, exercicios: z.array(exercicio).min(1) }),
  ],
  { error: 'cada dia precisa de "titulo" e "exercicios", ou ser { "descanso": true }' },
)

export const treinoSchema = z
  .strictObject({
    tipo: z.literal('treino'),
    versao: z.literal(1),
    nome: texto,
    criadoEm: data,
    dias: z.partialRecord(z.enum(DIAS), diaTreino), // dia ausente = descanso
  })
  .superRefine((t, ctx) => {
    for (const [dia, d] of Object.entries(t.dias))
      if (d && 'exercicios' in d)
        d.exercicios.forEach((e, i) => {
          if (!exercicioPorId.has(e.id))
            ctx.addIssue({
              code: 'custom',
              path: ['dias', dia, 'exercicios', i, 'id'],
              message: `exercício "${e.id}" não existe no catálogo`,
            })
        })
  })

// ---------- Registros e backup ----------

const serieFeita = z.strictObject({ kg: z.number().min(0), reps: z.int().min(0) })

export const sessaoSchema = z.strictObject({
  data, // dia do treino
  dia: z.enum(DIAS),
  treino: texto, // nome do treino usado
  exercicios: z.array(z.strictObject({ id: texto, series: z.array(serieFeita) })),
})

export const pesagemSchema = z.strictObject({ data, kg: z.number().positive() })

export const estadoSchema = z.strictObject({
  dieta: dietaSchema.nullable(),
  treino: treinoSchema.nullable(),
  anteriores: z.strictObject({ dietas: z.array(dietaSchema), treinos: z.array(treinoSchema) }),
  sessoes: z.array(sessaoSchema),
  pesagens: z.array(pesagemSchema),
})

export const backupSchema = z.strictObject({
  tipo: z.literal('backup'),
  versao: z.literal(1),
  exportadoEm: z.iso.datetime(),
  estado: estadoSchema,
})

export type Dieta = z.infer<typeof dietaSchema>
export type Treino = z.infer<typeof treinoSchema>
export type Sessao = z.infer<typeof sessaoSchema>
export type Pesagem = z.infer<typeof pesagemSchema>
export type Estado = z.infer<typeof estadoSchema>
export type Backup = z.infer<typeof backupSchema>

// ---------- Leitura de arquivo ----------

export type Arquivo =
  | { tipo: 'dieta'; dados: Dieta }
  | { tipo: 'treino'; dados: Treino }
  | { tipo: 'backup'; dados: Backup }

export type Resultado = { ok: true; arquivo: Arquivo } | { ok: false; erros: string[] }

const schemas = { dieta: dietaSchema, treino: treinoSchema, backup: backupSchema }

// "refeicoes.2.itens.0.quantidade" -> "refeicoes[3] › itens[1] › quantidade" (contagem a partir de 1)
const caminho = (path: PropertyKey[]) =>
  path.map((p, i) => (typeof p === 'number' ? `[${p + 1}]` : (i ? ' › ' : '') + String(p))).join('')

// Dia de treino ou de descanso: se uma das formas chegou claramente mais perto (menos erros),
// mostra os erros dela (ex.: "exercicios[1] › series: campo obrigatório") em vez da mensagem geral.
type Problema = { path: PropertyKey[]; message: string; code?: string; errors?: Problema[][] }
function abrirUniao(i: Problema): Problema[] {
  if (i.code !== 'invalid_union' || !i.errors?.length) return [i]
  const [melhor, segundo] = [...i.errors].sort((a, b) => a.length - b.length)
  if (segundo && melhor.length === segundo.length) return [i]
  return melhor.flatMap((e) => abrirUniao({ ...e, path: [...i.path, ...e.path] }))
}

export function lerArquivo(conteudo: string): Resultado {
  let json: unknown
  try {
    json = JSON.parse(conteudo.replace(/^﻿/, ''))
  } catch (e) {
    return { ok: false, erros: [`O arquivo não é um JSON válido (${(e as Error).message}).`] }
  }

  const tipo = (json as { tipo?: unknown } | null)?.tipo
  if (tipo !== 'dieta' && tipo !== 'treino' && tipo !== 'backup')
    return { ok: false, erros: ['Campo "tipo" deve ser "dieta", "treino" ou "backup".'] }

  const r = schemas[tipo].safeParse(json)
  if (!r.success)
    return {
      ok: false,
      erros: r.error.issues.flatMap(abrirUniao).map((i) => (i.path.length ? `${caminho(i.path)}: ${i.message}` : i.message)),
    }
  return { ok: true, arquivo: { tipo, dados: r.data } as Arquivo }
}

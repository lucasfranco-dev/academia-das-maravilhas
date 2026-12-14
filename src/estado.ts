// Estado do app: um objeto só, salvo inteiro no localStorage a cada mudança.
import { estadoSchema, lerArquivo, type Estado } from './formatos'

const CHAVE = 'academia:v1'

export const estadoVazio = (): Estado => ({
  dieta: null,
  treino: null,
  anteriores: { dietas: [], treinos: [] },
  sessoes: [],
  pesagens: [],
})

export function carregar(): Estado {
  // ?exemplo carrega os planos de exemplo sem salvar (usado em testes e revisão visual)
  if (new URLSearchParams(location.search).has('exemplo')) return exemplo()

  const bruto = localStorage.getItem(CHAVE)
  if (!bruto) return estadoVazio()
  const r = estadoSchema.safeParse(JSON.parse(bruto))
  if (r.success) return r.data
  // nunca descartar dados: guarda o que estava lá antes de começar do zero
  localStorage.setItem(`${CHAVE}:corrompido:${Date.now()}`, bruto)
  return estadoVazio()
}

export function salvar(e: Estado) {
  if (new URLSearchParams(location.search).has('exemplo')) return
  localStorage.setItem(CHAVE, JSON.stringify(e))
}

function exemplo(): Estado {
  const arquivos = import.meta.glob('../exemplos/*.json', { eager: true, query: '?raw', import: 'default' })
  const e = estadoVazio()
  for (const conteudo of Object.values(arquivos)) {
    const r = lerArquivo(conteudo as string)
    if (r.ok && r.arquivo.tipo === 'dieta') e.dieta = r.arquivo.dados
    if (r.ok && r.arquivo.tipo === 'treino') e.treino = r.arquivo.dados
  }
  // histórico fictício de 4 semanas, para ver os gráficos
  const dia = (n: number) => new Date(Date.now() - n * 86_400_000).toLocaleDateString('sv-SE')
  for (const n of [27, 25, 22, 20, 18, 15, 13, 11, 8, 6, 4, 1])
    e.pesagens.push({ data: dia(n), kg: Math.round((84 - (27 - n) * 0.09 + ((n * 7) % 5) * 0.15) * 10) / 10 })
  ;[28, 21, 14, 7].forEach((n, i) =>
    e.sessoes.push({
      data: dia(n),
      dia: 'segunda',
      treino: 'Treino exemplo',
      exercicios: [
        { id: 'EIeI8Vf', series: [{ kg: 36 + i * 2, reps: 10 }, { kg: 36 + i * 2, reps: 9 }] },
        { id: 'dU605di', series: [{ kg: 20 + i, reps: 12 }] },
      ],
    }),
  )
  return e
}

// Recebimento automático: o app lê dieta.json e treino.json da pasta da pessoa num repositório
// privado do GitHub (chave de só leitura guardada só no celular) e aplica quando o arquivo muda.
import { lerArquivo, type Arquivo, type Estado } from './formatos'
import type { Rascunho } from './treino'

export const REPO = 'lucasfranco-dev/academia-planos'
const CHAVE = 'academia:sync'
const TIPOS = ['dieta', 'treino'] as const

export type ConfigSync = {
  token: string
  perfil: string // pasta no repositório
  shas: Partial<Record<(typeof TIPOS)[number], string>> // versão já aplicada de cada arquivo
  verificadoEm?: string // ISO
}

export const lerConfig = (): ConfigSync | null => JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
export const salvarConfig = (c: ConfigSync | null) => (c ? localStorage.setItem(CHAVE, JSON.stringify(c)) : localStorage.removeItem(CHAVE))

export class ErroSync extends Error {}

async function api(token: string, caminho: string, bruto = false) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${caminho}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: bruto ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    cache: 'no-store',
  })
  if (r.status === 401) throw new ErroSync('A chave não foi aceita pelo GitHub. Confira se copiou inteira e se ainda não expirou.')
  if (r.status === 403 || r.status === 404) throw new ErroSync('A chave não dá acesso ao repositório academia-planos.')
  if (!r.ok) throw new ErroSync(`O GitHub respondeu com erro ${r.status}.`)
  return bruto ? r.text() : r.json()
}

/** Pastas do repositório: uma por pessoa. */
export async function listarPerfis(token: string): Promise<string[]> {
  const itens = (await api(token, '')) as { name: string; type: string }[]
  return itens.filter((i) => i.type === 'dir').map((i) => i.name)
}

export type Sincronizacao = {
  aplicar: Arquivo[] // quem chama aplica com aplicarArquivo, sobre o estado mais recente
  config: ConfigSync
  mensagens: string[] // para mostrar à pessoa
}

const treinoEmAndamento = (r: Rascunho | null) => !!r && Object.values(r.dias).some((d) => d?.some((ex) => ex.some((s) => s.feito)))

/** Confere a pasta da pessoa e diz o que mudou. Não mexe em localStorage nem no estado: quem chama aplica e salva. */
export async function sincronizar(config: ConfigSync, estado: Estado, rascunho: Rascunho | null): Promise<Sincronizacao> {
  const res: Sincronizacao = { aplicar: [], config: { ...config, shas: { ...config.shas } }, mensagens: [] }
  const itens = (await api(config.token, encodeURIComponent(config.perfil))) as { name: string; sha: string }[]

  for (const tipo of TIPOS) {
    const arquivo = itens.find((i) => i.name === `${tipo}.json`)
    if (!arquivo || res.config.shas[tipo] === arquivo.sha) continue

    const lido = lerArquivo(await api(config.token, `${encodeURIComponent(config.perfil)}/${tipo}.json`, true))
    if (!lido.ok || lido.arquivo.tipo !== tipo) {
      res.mensagens.push(`O arquivo ${tipo}.json online tem problemas e não foi aplicado.`)
      continue
    }
    const novo = lido.arquivo.dados
    if (JSON.stringify(estado[tipo]) !== JSON.stringify(novo)) {
      // trocar o treino no meio de uma série embaralharia o que já foi anotado: espera terminar
      if (tipo === 'treino' && treinoEmAndamento(rascunho)) {
        res.mensagens.push(`Treino novo "${novo.nome}" chega quando você finalizar o treino de hoje.`)
        continue
      }
      res.aplicar.push(lido.arquivo)
      res.mensagens.push(tipo === 'dieta' ? `Dieta atualizada: "${novo.nome}".` : `Treino atualizado: "${novo.nome}".`)
    }
    res.config.shas[tipo] = arquivo.sha
  }
  res.config.verificadoEm = new Date().toISOString()
  return res
}

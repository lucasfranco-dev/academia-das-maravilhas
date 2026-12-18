// Valida um arquivo de dieta/treino com as mesmas regras do app e publica no repositório privado
// de planos (clonado em pessoal/planos). O app de cada celular aplica sozinho na próxima abertura.
// Uso: node scripts/publicar-plano.mjs <arquivo.json> <pessoa>     (ex.: ... treino.json lucas)
//      node scripts/publicar-plano.mjs <arquivo.json> --so-validar
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const [arquivo, pessoa] = process.argv.slice(2)
if (!arquivo || !pessoa) throw new Error('uso: node scripts/publicar-plano.mjs <arquivo.json> <pessoa | --so-validar>')

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { lerArquivo } = await vite.ssrLoadModule('/src/formatos.ts')
await vite.close()

const r = lerArquivo(readFileSync(arquivo, 'utf8'))
if (!r.ok) {
  console.error('Arquivo recusado:\n- ' + r.erros.join('\n- '))
  process.exit(1)
}
if (r.arquivo.tipo === 'backup') throw new Error('backup não se publica')
const d = r.arquivo.dados
console.log(`OK: ${r.arquivo.tipo} "${d.nome}" (${r.arquivo.tipo === 'dieta' ? `${d.refeicoes.length} refeições` : `${Object.keys(d.dias).length} dias`})`)
if (pessoa === '--so-validar') process.exit(0)

const repo = new URL('../pessoal/planos/', import.meta.url)
if (!existsSync(repo)) throw new Error('pessoal/planos não existe: gh repo clone lucasfranco-dev/academia-planos pessoal/planos')
const git = (...a) => execFileSync('git', a, { cwd: repo, stdio: 'inherit' })
git('pull', '-q', '--ff-only')
mkdirSync(new URL(`${pessoa}/`, repo), { recursive: true })
// grava o JSON já validado, formatado, para diffs legíveis
writeFileSync(new URL(`${pessoa}/${r.arquivo.tipo}.json`, repo), JSON.stringify(d, null, 2) + '\n')
git('add', '-A')
git('commit', '-q', '-m', `${pessoa}: ${r.arquivo.tipo} "${d.nome}"`)
git('push', '-q')
console.log(`Publicado em ${pessoa}/${r.arquivo.tipo}.json`)

// Baixa todos os exercícios da API aberta do ExerciseDB (tier gratuito, sem chave).
// Uso: node scripts/baixar-exercisedb.mjs  -> scripts/exercisedb-raw.json
import { writeFileSync } from 'node:fs'

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

async function pagina(url) {
  for (let tentativa = 1; tentativa <= 8; tentativa++) {
    const r = await fetch(url)
    if (r.ok) return r.json()
    if (r.status !== 429) throw new Error(`${r.status} em ${url}`)
    console.log(`429, aguardando ${tentativa * 15}s`)
    await espera(tentativa * 15_000) // a API limita requisições; espera crescente
  }
  throw new Error(`desisti após 8 tentativas: ${url}`)
}

const todos = []
let cursor = ''
do {
  const { data, meta } = await pagina(
    `https://oss.exercisedb.dev/api/v1/exercises?limit=25${cursor ? `&after=${cursor}` : ''}`,
  )
  todos.push(...data)
  cursor = meta.hasNextPage ? meta.nextCursor : ''
  console.log(todos.length, '/', meta.total)
  await espera(3000)
} while (cursor)

writeFileSync(new URL('./exercisedb-raw.json', import.meta.url), JSON.stringify(todos, null, 1))
console.log('ok')

// Confere se cada GIF existe de verdade (a CDN devolve 200 com HTML para os ausentes).
// Uso: node scripts/checar-gifs.mjs -> scripts/gifs-quebrados.json
import { readFileSync, writeFileSync } from 'node:fs'

const raw = JSON.parse(readFileSync(new URL('./exercisedb-raw.json', import.meta.url)))
const quebrados = []
let i = 0
async function trabalhador() {
  while (i < raw.length) {
    const { exerciseId: id, gifUrl } = raw[i++]
    try {
      const r = await fetch(gifUrl, { method: 'HEAD' })
      if (!r.ok || !r.headers.get('content-type')?.startsWith('image/gif')) quebrados.push(id)
    } catch {
      quebrados.push(id)
    }
  }
}
await Promise.all(Array.from({ length: 4 }, trabalhador))
writeFileSync(new URL('./gifs-quebrados.json', import.meta.url), JSON.stringify(quebrados.sort()))
console.log(`${quebrados.length} quebrados de ${raw.length}`)

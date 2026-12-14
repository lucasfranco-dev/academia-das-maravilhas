// Gera src/catalogo.json a partir do dump do ExerciseDB, removendo GIFs quebrados
// e nomes repetidos, com nomes traduzidos (scripts/traducao-nomes.json).
// Uso: node scripts/gerar-catalogo.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const ler = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'))
const raw = ler('./exercisedb-raw.json')
const quebrados = new Set(ler('./gifs-quebrados.json'))
const nomes = ler('./traducao-nomes.json')

const GRUPO = {
  chest: 'Peito', back: 'Costas', shoulders: 'Ombros', 'upper arms': 'Braços', 'lower arms': 'Antebraços',
  'upper legs': 'Pernas', 'lower legs': 'Panturrilhas', waist: 'Abdômen', cardio: 'Cardio', neck: 'Pescoço',
}
const MUSCULO = {
  'erector spinae': 'Lombar', abdominals: 'Abdômen', triceps: 'Tríceps', glutes: 'Glúteos', pectorals: 'Peitoral',
  deltoids: 'Deltoides', 'latissimus dorsi': 'Dorsais', biceps: 'Bíceps', calves: 'Panturrilhas',
  'cardiovascular system': 'Cardiovascular', quadriceps: 'Quadríceps', hamstrings: 'Posteriores de coxa',
  abductors: 'Abdutores', 'upper back': 'Parte alta das costas', forearms: 'Antebraços', 'serratus anterior': 'Serrátil',
  trapezius: 'Trapézio', adductors: 'Adutores', 'levator scapulae': 'Elevador da escápula',
}
const EQUIP = {
  bodyweight: 'Peso corporal', assisted: 'Assistido', cable: 'Polia', barbell: 'Barra', 'resistance band': 'Elástico',
  dumbbell: 'Halteres', roller: 'Rolo', weighted: 'Anilha/peso', 'smith machine': 'Smith', 'sled machine': 'Leg press/sled',
  'leverage machine': 'Máquina', 'EZ bar': 'Barra W', 'stability ball': 'Bola suíça', rope: 'Corda', 'bosu ball': 'Bosu',
  kettlebell: 'Kettlebell', 'suspension trainer': 'TRX', 'medicine ball': 'Medicine ball', towel: 'Toalha',
  'tennis ball': 'Bola de tênis', 'stationary bike': 'Bicicleta', 'stepmill machine': 'Escada', 'trap bar': 'Barra hexagonal',
  'ab wheel': 'Roda abdominal', 'olympic barbell': 'Barra olímpica', tire: 'Pneu', 'upper body ergometer': 'Ergômetro de braço',
  'elliptical machine': 'Elíptico', hammer: 'Marreta', 'ski ergometer': 'Ski erg',
}
const traduz = (dic, v) => {
  if (!dic[v]) throw new Error(`sem tradução: "${v}"`)
  return dic[v]
}

const vistos = new Set()
const catalogo = []
for (const x of raw) {
  const en = x.name.toLowerCase().trim()
  if (quebrados.has(x.exerciseId) || vistos.has(en)) continue
  vistos.add(en)
  if (!nomes[en]) throw new Error(`nome sem tradução: "${en}"`)
  catalogo.push({
    id: x.exerciseId,
    nome: nomes[en],
    en,
    grupo: traduz(GRUPO, x.bodyParts[0]),
    alvo: traduz(MUSCULO, x.targetMuscles[0]),
    equip: x.equipments.map((e) => traduz(EQUIP, e)),
  })
}
catalogo.sort((a, b) => a.grupo.localeCompare(b.grupo, 'pt') || a.nome.localeCompare(b.nome, 'pt'))

const repetidos = catalogo.map((c) => c.nome.toLowerCase()).filter((n, i, a) => a.indexOf(n) !== i)
if (repetidos.length) console.warn('nomes PT repetidos:', repetidos)

writeFileSync(new URL('../src/catalogo.json', import.meta.url), JSON.stringify(catalogo, null, 0).replaceAll('},{', '},\n{'))
console.log(`${catalogo.length} exercícios em src/catalogo.json`)

// Versão para os agentes de treino: uma linha por exercício, fácil de buscar e de colar num chat.
const csv = (v) => (/[;"\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)
const linhas = catalogo.map((c) => [c.id, c.nome, c.grupo, c.alvo, c.equip.join(', '), c.en].map(csv).join(';'))
writeFileSync(
  new URL('../agentes/catalogo-exercicios.csv', import.meta.url),
  '﻿id;nome;grupo;musculo_alvo;equipamento;nome_ingles\n' + linhas.join('\n') + '\n',
)
console.log('agentes/catalogo-exercicios.csv atualizado')

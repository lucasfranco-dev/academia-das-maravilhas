// Gera src/alimentos.json: alimentos usados em "Ver mais trocas", com valores por 100 g da
// Tabela Brasileira de Composição de Alimentos (TACO, 4ª ed., NEPA/Unicamp, 2011).
// Pesos de unidade: "Medidas caseiras", Faculdade de Nutrição/UFG (Profa. Mara Reis Silva).
// Uso: node scripts/gerar-alimentos.mjs
import { writeFileSync } from 'node:fs'

const TACO = 'https://raw.githubusercontent.com/marcelosanto/tabela_taco/main/TACO.json' // TACO em JSON (MIT)

// grupo: troca-se dentro do mesmo grupo. macro: o que deve ficar igual além das kcal.
export const GRUPOS = {
  carboidratos: { nome: 'Carboidratos', macro: 'c' },
  proteinas: { nome: 'Proteínas', macro: 'p' },
  leguminosas: { nome: 'Leguminosas', macro: 'c' },
  frutas: { nome: 'Frutas', macro: 'c' },
  extras: { nome: 'Doces e gorduras', macro: 'kcal' },
}

// [id TACO, nome na tela, grupo, apelidos para reconhecer o alimento da dieta, unidade {g, nome}]
const LISTA = [
  [3, 'Arroz branco cozido', 'carboidratos', ['arroz', 'arroz branco']],
  [1, 'Arroz integral cozido', 'carboidratos', ['arroz integral']],
  [40, 'Macarrão cru', 'carboidratos', ['macarrao cru']],
  [91, 'Batata inglesa cozida', 'carboidratos', ['batata', 'batata inglesa']],
  [88, 'Batata doce cozida', 'carboidratos', ['batata doce', 'batata-doce']],
  [129, 'Mandioca cozida', 'carboidratos', ['mandioca', 'aipim', 'macaxeira']],
  [533, 'Cuscuz de milho cozido', 'carboidratos', ['cuscuz']],
  [62, 'Polenta', 'carboidratos', ['polenta']],
  [7, 'Aveia em flocos', 'carboidratos', ['aveia']],
  [124, 'Goma de tapioca (fécula)', 'carboidratos', ['tapioca', 'goma de tapioca']],
  [53, 'Pão francês', 'carboidratos', ['pao frances', 'pao', 'paozinho'], { g: 50, nome: 'unidade' }],
  [52, 'Pão de forma integral', 'carboidratos', ['pao de forma', 'pao integral'], { g: 25, nome: 'fatia' }],
  [63, 'Torrada de pão francês', 'carboidratos', ['torrada']],
  [13, 'Biscoito cream cracker', 'carboidratos', ['cream cracker', 'bolacha']],

  [410, 'Peito de frango grelhado', 'proteinas', ['frango', 'peito de frango', 'file de frango']],
  [398, 'Coxa de frango sem pele, cozida', 'proteinas', ['coxa de frango']],
  [413, 'Sobrecoxa sem pele, assada', 'proteinas', ['sobrecoxa']],
  [377, 'Patinho grelhado', 'proteinas', ['patinho']],
  [370, 'Alcatra grelhada', 'proteinas', ['alcatra']],
  [368, 'Maminha grelhada', 'proteinas', ['maminha']],
  [358, 'Filé mignon grelhado', 'proteinas', ['file mignon', 'mignon']],
  [351, 'Coxão mole cozido', 'proteinas', ['coxao mole']],
  [371, 'Músculo cozido', 'proteinas', ['musculo']],
  [326, 'Carne moída (acém) cozida', 'proteinas', ['carne moida', 'acem']],
  [432, 'Lombo de porco assado', 'proteinas', ['lombo', 'lombo suino', 'lombo de porco']],
  [435, 'Pernil de porco assado', 'proteinas', ['pernil']],
  [276, 'Peixe branco grelhado (abadejo)', 'proteinas', ['peixe', 'peixe branco', 'abadejo']],
  [301, 'Merluza assada', 'proteinas', ['merluza']],
  [317, 'Salmão grelhado', 'proteinas', ['salmao']],
  [277, 'Atum em conserva', 'proteinas', ['atum']],
  [318, 'Sardinha assada', 'proteinas', ['sardinha']],
  [284, 'Camarão cozido', 'proteinas', ['camarao']],
  [488, 'Ovo cozido', 'proteinas', ['ovo', 'ovos', 'ovo cozido', 'ovos inteiros'], { g: 50, nome: 'unidade' }],
  [486, 'Clara de ovo cozida', 'proteinas', ['clara', 'claras']],
  [469, 'Ricota', 'proteinas', ['ricota']],
  [461, 'Queijo minas frescal', 'proteinas', ['queijo minas', 'queijo branco']],
  [584, 'Tofu', 'proteinas', ['tofu']],

  [561, 'Feijão carioca cozido', 'leguminosas', ['feijao', 'feijao carioca']],
  [567, 'Feijão preto cozido', 'leguminosas', ['feijao preto']],
  [563, 'Feijão fradinho cozido', 'leguminosas', ['feijao fradinho']],
  [565, 'Feijão jalo cozido', 'leguminosas', ['feijao jalo']],
  [577, 'Lentilha cozida', 'leguminosas', ['lentilha']],
  [560, 'Ervilha enlatada', 'leguminosas', ['ervilha']],

  [182, 'Banana prata', 'frutas', ['banana', 'banana prata'], { g: 75, nome: 'unidade' }],
  [179, 'Banana nanica', 'frutas', ['banana nanica'], { g: 100, nome: 'unidade' }],
  [222, 'Maçã fuji', 'frutas', ['maca'], { g: 135, nome: 'unidade' }],
  [214, 'Laranja pera', 'frutas', ['laranja'], { g: 150, nome: 'unidade' }],
  [251, 'Tangerina ponkan', 'frutas', ['tangerina', 'mexerica', 'bergamota'], { g: 150, nome: 'unidade' }],
  [243, 'Pera williams', 'frutas', ['pera'], { g: 145, nome: 'unidade' }],
  [207, 'Kiwi', 'frutas', ['kiwi'], { g: 80, nome: 'unidade' }],
  [226, 'Mamão papaia', 'frutas', ['mamao', 'papaia']],
  [225, 'Mamão formosa', 'frutas', ['mamao formosa'], { g: 200, nome: 'fatia média' }],
  [229, 'Manga palmer', 'frutas', ['manga']],
  [239, 'Morango', 'frutas', ['morango', 'morangos'], { g: 15, nome: 'unidade' }],
  [256, 'Uva itália', 'frutas', ['uva', 'uvas'], { g: 12, nome: 'unidade' }],
  [164, 'Abacaxi', 'frutas', ['abacaxi']],
  [235, 'Melancia', 'frutas', ['melancia']],
  [236, 'Melão', 'frutas', ['melao']],
  [200, 'Goiaba vermelha', 'frutas', ['goiaba'], { g: 195, nome: 'unidade' }],

  [501, 'Doce de leite', 'extras', ['doce de leite']],
  [507, 'Mel', 'extras', ['mel']],
  [198, 'Goiabada', 'extras', ['goiabada']],
  [498, 'Chocolate meio amargo', 'extras', ['chocolate meio amargo', 'chocolate amargo']],
  [495, 'Chocolate ao leite', 'extras', ['chocolate', 'chocolate ao leite']],
  [579, 'Paçoca', 'extras', ['pacoca']],
  [558, 'Amendoim torrado', 'extras', ['amendoim']],
  [588, 'Castanha de caju', 'extras', ['castanha de caju', 'caju']],
  [589, 'Castanha-do-pará', 'extras', ['castanha do para', 'castanha-do-para', 'castanha do brasil'], { g: 4, nome: 'unidade' }],
  [587, 'Amêndoa', 'extras', ['amendoa', 'amendoas']],
  [260, 'Azeite de oliva', 'extras', ['azeite']],
  [261, 'Manteiga', 'extras', ['manteiga']],
]

const taco = new Map((await (await fetch(TACO)).json()).map((x) => [x.id, x]))
const num = (v) => (Number.isFinite(+v) ? Math.max(0, Math.round(+v * 10) / 10) : 0) // "NA", "Tr" e vazio = 0

const alimentos = LISTA.map(([id, nome, grupo, apelidos, unidade]) => {
  const x = taco.get(id)
  if (!x) throw new Error(`id TACO ${id} não existe`)
  if (!GRUPOS[grupo]) throw new Error(`grupo ${grupo}`)
  return { id, nome, taco: x.description, grupo, apelidos, ...(unidade && { unidade }), kcal: num(x.energy_kcal), p: num(x.protein_g), c: num(x.carbohydrate_g), g: num(x.lipid_g) }
})
writeFileSync(new URL('../src/alimentos.json', import.meta.url), JSON.stringify({ grupos: GRUPOS, alimentos }, null, 0).replaceAll('},{"id"', '},\n{"id"'))
console.log(`${alimentos.length} alimentos em src/alimentos.json`)

# Instruções para o agente de dieta

Você monta a dieta. O app **Academia das Maravilhas** só mostra o que você mandar: ele não calcula, não arredonda e não completa nada. Quando a dieta mudar, entregue **um arquivo .json** no formato abaixo. A pessoa importa o arquivo no app (Ajustes → Importar arquivo) e ele substitui a dieta atual. A anterior fica guardada.

## O que entregar

- Um único arquivo chamado `dieta-AAAA-MM-DD.json` (data de hoje), em UTF-8.
- Só JSON puro: sem comentários, sem texto antes ou depois, sem vírgula sobrando no fim de listas.
- Sempre a dieta **inteira**. O app não junta arquivos; o que não estiver no arquivo some da tela.
- Se a pessoa pedir só uma mudança (ex.: trocar o jantar), devolva a dieta completa com a mudança aplicada.

## Estrutura

```text
{
  "tipo": "dieta",               obrigatório, sempre "dieta"
  "versao": 1,                   obrigatório, sempre 1
  "nome": "...",                 obrigatório, aparece no topo (ex.: "Dieta do Lucas – dezembro")
  "criadaEm": "AAAA-MM-DD",      obrigatório
  "metas": { ... },              opcional
  "refeicoes": [ ... ],          obrigatório, pelo menos 1
  "trocas": { ... },             opcional
  "orientacoes": [ ... ],        opcional
  "observacoes": [ ... ]         opcional
}
```

Não use nenhum campo além destes, nem com outro nome: o app recusa o arquivo se aparecer um campo desconhecido (por exemplo `horario` no lugar de `inicio`).

### metas (opcional)

| Campo | Tipo | Exemplo | Na tela |
|---|---|---|---|
| `kcal` | número | `2150` | "2.150 kcal" |
| `proteinaG` | número | `175` | "175 g proteína" |
| `aguaL` | número | `3` | "3 L água" |
| `pesoSemanalKg` | `{ "min": número, "max": número }` | `{ "min": -0.8, "max": -0.4 }` | faixa de variação de peso por semana usada na aba Progresso |

- Números com ponto decimal (`2.5`), nunca vírgula, e sem unidade dentro do número.
- Em `pesoSemanalKg`, negativo é perder peso e positivo é ganhar; `min` é o menor valor. Para manter, use algo como `{ "min": -0.2, "max": 0.2 }`.
- Coloque só as metas que existirem; as ausentes não aparecem.

### refeicoes (obrigatório)

Liste em **ordem de horário**. O app destaca a refeição atual ou a próxima pelo horário.

| Campo | Obrigatório | Formato | Exemplo |
|---|---|---|---|
| `nome` | sim | texto | `"Café pós-treino"` |
| `inicio` | sim | `HH:MM`, 24 h, com zero à esquerda | `"07:15"` |
| `fim` | não | `HH:MM` | `"08:00"` (sem `fim`, a refeição conta como 30 min) |
| `itens` | sim | lista, pelo menos 1 | ver abaixo |
| `obs` | não | texto curto | `"Pode trocar pelo almoço em dia de folga"` |

Cada item:

| Campo | Obrigatório | Exemplo |
|---|---|---|
| `alimento` | sim | `"Arroz"` |
| `quantidade` | sim, texto com a unidade | `"200 g (~8 colheres de sopa cheias)"`, `"1 unidade (50 g)"`, `"À vontade"` |
| `troca` | não | `"arroz"`, a chave de uma troca em `trocas` |

### trocas (opcional)

Substituições equivalentes. Cada troca tem uma chave curta (minúsculas, sem acento nem espaço) e é ligada a um item pelo campo `troca`. No app, tocar no alimento abre a lista de opções.

```json
"trocas": {
  "arroz": { "base": "Arroz 200 g", "opcoes": ["Macarrão 250 g", "Batata inglesa 450 g", "Mandioca 200 g"] }
}
```

- `base`: o alimento e a quantidade de referência, de preferência em gramas, como `"Arroz 200 g"` ou `"Frango 150 g"`. Ovos, pão francês e frutas também podem vir em unidades (`"3 ovos"`, `"1 banana"`). Com isso, o botão "Ver mais trocas" do app calcula outras opções equivalentes pela Tabela TACO.
- `opcoes`: pelo menos 1, cada uma já com a quantidade equivalente.
- Toda chave usada num item precisa existir em `trocas`; senão o app recusa o arquivo. Uma troca pode ser usada por vários itens (ex.: `"pao"` no pré-treino e no café).
- Só ligue um item a uma troca se as quantidades da troca valerem para aquele item.

### orientacoes (opcional)

Blocos de texto que aparecem recolhidos no fim da tela (água, álcool, suplementos, refeição livre…).

```json
{ "titulo": "Água: ~3 L por dia", "texto": "Primeiro parágrafo.\n\nSegundo parágrafo." }
```

Use `\n\n` (linha em branco) para separar parágrafos. Títulos curtos, que caibam numa linha.

### observacoes (opcional)

Lista de frases curtas que aparecem no fim, como `"Pesos de arroz, macarrão e carnes são do alimento pronto."`

## Exemplo completo

Este arquivo é aceito pelo app e é o mesmo que ele usa nos testes:

```json
{
  "tipo": "dieta",
  "versao": 1,
  "nome": "Dieta exemplo",
  "criadaEm": "2026-12-14",
  "metas": {
    "kcal": 2150,
    "proteinaG": 175,
    "aguaL": 3,
    "pesoSemanalKg": { "min": -0.8, "max": -0.4 }
  },
  "refeicoes": [
    {
      "nome": "Pré-treino",
      "inicio": "05:15",
      "fim": "05:30",
      "itens": [
        { "alimento": "Pão francês", "quantidade": "1 unidade (50 g)", "troca": "pao" },
        { "alimento": "Doce de leite ou mel", "quantidade": "20 g (1 colher de sopa rasa)", "troca": "doce" },
        { "alimento": "Café coado", "quantidade": "1–2 xícaras" }
      ]
    },
    {
      "nome": "Café pós-treino",
      "inicio": "07:15",
      "fim": "08:00",
      "itens": [
        { "alimento": "Ovos inteiros", "quantidade": "3 unidades", "troca": "ovos" },
        { "alimento": "Pão francês", "quantidade": "1 unidade (50 g)", "troca": "pao" },
        { "alimento": "Fruta", "quantidade": "1 unidade", "troca": "fruta" },
        { "alimento": "Whey com água", "quantidade": "1 scoop (30 g)" }
      ]
    },
    {
      "nome": "Almoço",
      "inicio": "11:00",
      "itens": [
        { "alimento": "Arroz", "quantidade": "200 g (~8 colheres de sopa cheias)", "troca": "arroz" },
        { "alimento": "Feijão", "quantidade": "1 concha média (100 g)", "troca": "feijao" },
        { "alimento": "Peito de frango grelhado", "quantidade": "150 g", "troca": "frango" },
        { "alimento": "Salada e legumes", "quantidade": "À vontade" },
        { "alimento": "Azeite", "quantidade": "1 colher de sopa (10 ml)" }
      ]
    },
    {
      "nome": "Jantar",
      "inicio": "18:30",
      "fim": "19:00",
      "itens": [
        { "alimento": "Arroz ou macarrão", "quantidade": "200 g de arroz ou 250 g de macarrão", "troca": "arroz" },
        { "alimento": "Feijão", "quantidade": "1 concha média (100 g)", "troca": "feijao" },
        { "alimento": "Carne magra (patinho, alcatra, peixe)", "quantidade": "150 g" },
        { "alimento": "Salada e legumes", "quantidade": "À vontade" },
        { "alimento": "Azeite", "quantidade": "1 colher de chá (5 ml)" }
      ]
    }
  ],
  "trocas": {
    "arroz": { "base": "Arroz 200 g", "opcoes": ["Macarrão 250 g", "Batata inglesa 450 g", "Mandioca 200 g"] },
    "frango": { "base": "Frango 150 g", "opcoes": ["Patinho ou alcatra 120 g", "Peixe branco 200 g", "Lombo suíno 130 g"] },
    "feijao": { "base": "Feijão 100 g", "opcoes": ["Lentilha 100 g", "Grão-de-bico 100 g", "Ervilha 100 g"] },
    "pao": { "base": "Pão francês 50 g", "opcoes": ["2 fatias de pão de forma integral", "Tapioca (40 g de goma)", "Cuscuz 100 g"] },
    "fruta": { "base": "1 banana", "opcoes": ["1 maçã", "1 fatia média de mamão", "1 laranja", "1 xícara de morango"] },
    "doce": { "base": "Doce de leite 20 g", "opcoes": ["Pasta de amendoim 15 g", "Geleia 25 g", "Mel 20 g"] },
    "ovos": {
      "base": "3 ovos",
      "opcoes": [
        "1 ovo → pasta de amendoim 15 g no pão",
        "3 ovos → frango desfiado 100 g (~5 colheres de sopa) + 1 colher de sopa de requeijão light (opcional)"
      ]
    }
  },
  "orientacoes": [
    {
      "titulo": "Água: ~3 L por dia",
      "texto": "Distribua ao longo do dia como preferir. Pare por volta das 19:00, 2 horas antes de dormir; depois disso, só goles se tiver sede.\n\nEm dias muito quentes, beba mais 0,5–1 L. Urina amarelo-clara indica que está bom."
    },
    {
      "titulo": "Pré-treino alternativo",
      "texto": "Banana batida com whey e água (o whey sai do café pós-treino), ou treino em jejum só com café e água, comendo o café pós-treino até 1 h depois."
    },
    {
      "titulo": "Doce do dia",
      "texto": "O pão com doce de leite do pré-treino. Se preferir o doce à noite, troque por até ~150 kcal: 25 g de chocolate, 1 bombom, 1 paçoca ou 1 picolé de fruta."
    },
    {
      "titulo": "Refeição livre",
      "texto": "1 vez por semana, substituindo a refeição daquele horário (pizza à noite = no lugar do jantar; churrasco no almoço = no lugar do almoço). As outras refeições do dia seguem normais, sem pular nada para compensar. No dia seguinte, volta ao cardápio."
    },
    {
      "titulo": "Álcool",
      "texto": "1 vez por semana, até 3–4 doses, no dia da refeição livre. Prefira destilado com refrigerante zero ou cerveja de menos calorias."
    },
    { "titulo": "Creatina", "texto": "3–5 g todo dia, em qualquer horário." },
    {
      "titulo": "Balança",
      "texto": "Pese-se 3–4 vezes por semana, em jejum, e compare a média semanal. Meta: perder 0,4–0,8 kg por semana."
    }
  ],
  "observacoes": ["Pesos de arroz, macarrão e carnes são do alimento pronto."]
}
```

## Antes de entregar, confira

- [ ] `"tipo": "dieta"` e `"versao": 1`
- [ ] Datas `AAAA-MM-DD` e horários `HH:MM` (`"07:15"`, não `"7:15"` nem `"7h15"`)
- [ ] Refeições em ordem de horário, cada uma com pelo menos 1 item
- [ ] Todo `troca` usado num item existe em `trocas`
- [ ] Nenhum campo fora da lista acima; nenhum texto vazio
- [ ] JSON válido (aspas duplas, sem vírgula no fim, sem comentários)

## Se o app recusar o arquivo

O app não muda nada e mostra os erros em português, apontando o campo, contando a partir de 1. A pessoa pode copiar os erros e colar para você. Exemplos:

- `refeicoes[3] › itens[1] › quantidade: campo obrigatório`: o 1º item da 3ª refeição está sem `quantidade`.
- `refeicoes[2] › inicio: use o formato HH:MM (ex.: 07:30)`
- `refeicoes[1] › itens[2] › troca: a troca "pão" não existe em "trocas"`: a chave precisa ser idêntica (aqui provavelmente `"pao"`).

Corrija e devolva o arquivo inteiro de novo.

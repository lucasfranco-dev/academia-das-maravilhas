# Academia das Maravilhas

Dieta e treino atuais no celular, com registro de cargas e de peso. Os planos vêm de arquivos gerados pelos agentes de dieta e de treino; o app só mostra e registra, sem calcular nada. Tudo fica guardado no próprio celular: nada vai para servidor.

**Link do app: https://lucasfranco-dev.github.io/academia-das-maravilhas/**

## Instalar

O app funciona offline depois de instalado. Instale pelo navegador indicado: em outro navegador a opção pode não aparecer.

**iPhone (Safari)**

1. Abra o link no **Safari**.
2. Toque em **Compartilhar** (o quadrado com a seta para cima).
3. Role e toque em **Adicionar à Tela de Início**, depois em **Adicionar**.
4. Abra sempre pelo ícone da tela inicial. Aberto pelo Safari, ele é outro app, com outros dados.

**Android (Chrome)**

1. Abra o link no **Chrome**.
2. Toque no menu **⋮** e em **Instalar app** (em alguns celulares, **Adicionar à tela inicial** e depois **Instalar**).
3. Abra pelo ícone **Academia**.

## Primeiro uso

1. Peça ao agente de dieta o arquivo `.json` da sua dieta, e ao agente de treino o do seu treino.
2. Salve o arquivo no celular:
   - **iPhone:** no WhatsApp, toque no arquivo, depois em Compartilhar e **Salvar em Arquivos**.
   - **Android:** baixe o arquivo normalmente, ou veja o atalho abaixo.
3. No app: **Ajustes → Importar arquivo**, escolha o arquivo e confirme na prévia.

Atalho no Android: no WhatsApp, abra o arquivo, toque em **Compartilhar** e escolha **Academia**. O app abre direto na prévia.

Cada celular tem um perfil só: cada um importa a própria dieta e o próprio treino.

## No dia a dia

- **Dieta:** refeições por horário, com a atual ou a próxima em azul. Toque num alimento com ⇄ para ver as trocas. Em **Ver mais trocas**, o app calcula outras opções do mesmo grupo pela Tabela TACO (Unicamp), com a quantidade que mantém o macro principal e a que mantém as calorias. As orientações ficam no fim da tela.
- **Treino:** abre no dia de hoje. Toque no GIF para ver o exercício maior. Anote carga e repetições: os campos já vêm com a última vez. Marque ✓ em cada série para começar o descanso, e toque em **Finalizar treino** no fim.
- **Progresso:** registre o peso nas pesagens que a sua dieta pede. Ali você vê a média semanal comparada à meta da dieta, o histórico dos treinos e a evolução de carga em cada exercício.

## Trocar de dieta ou de treino

Importe o arquivo novo do mesmo jeito. O plano antigo vai para **Ajustes → Planos anteriores**, e dá para voltar a ele com **Usar de novo**. O histórico de cargas e de peso continua.

Se o app recusar o arquivo, nada muda. Toque em **Copiar erros** e cole a mensagem para o agente corrigir.

## Planos e progresso na nuvem

Em vez de importar arquivos, a dieta e o treino podem chegar sozinhos. Eles ficam num repositório privado (`academia-planos`), com uma pasta por pessoa. O app confere essa pasta sempre que é aberto e aplica o que mudou. Se houver um treino em andamento, o treino novo só entra depois de **Finalizar treino**.

No sentido contrário, o progresso (cargas, pesagens, histórico e planos) é salvo sozinho como `backup.json` na mesma pasta, alguns segundos depois de cada mudança e ao sair do app. Num celular novo ou reinstalado, ao conectar, o progresso volta sozinho. O histórico do repositório guarda todas as versões anteriores.

Para ligar, uma vez em cada celular:

1. No GitHub, crie uma chave em [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new):
   - **Repository access:** Only select repositories → `academia-planos`
   - **Permissions → Contents:** Read and write
   - **Expiration:** No expiration (ou a mais longa disponível; quando vencer, gere outra e conecte de novo).
2. No app: **Ajustes → Planos e progresso na nuvem**, cole a chave, toque em **Conectar** e escolha de quem é o celular.

A chave fica guardada só no celular e não vai no backup. Ela dá acesso apenas a esse repositório.

Para publicar um plano novo: `node scripts/publicar-plano.mjs <arquivo.json> <pessoa>`. O script valida o arquivo com as mesmas regras do app e só publica se estiver tudo certo.

## Backup

Em **Ajustes → Exportar backup**, salve o arquivo em Arquivos, no Drive ou numa conversa. Para recuperar tudo, num celular novo ou depois de reinstalar, importe esse arquivo em **Importar arquivo**.

Faça backup com frequência, principalmente no iPhone: o iOS pode apagar os dados de um app da tela inicial que fique semanas sem ser aberto. Depois de 14 dias sem backup, aparece um ponto azul na aba Ajustes.

## Bom saber

- **Atualizações:** chegam sozinhas quando o app é aberto com internet. Se algo novo não aparecer, feche o app e abra de novo.
- **Timer:** com a tela bloqueada, o timer não apita. Ao voltar, o tempo aparece certo.
- **Tela acesa:** a tela fica acesa enquanto há um treino em andamento.
- **GIFs:** os de um treino novo são baixados na primeira vez que você abre a aba Treino com internet. Depois disso funcionam offline.

## Para os agentes

A pasta [`agentes/`](agentes/) tem o que os agentes precisam: [instruções da dieta](agentes/INSTRUCOES-AGENTE-DIETA.md), [instruções do treino](agentes/INSTRUCOES-AGENTE-TREINO.md) e o [catálogo de exercícios](agentes/catalogo-exercicios.csv). Coloque as instruções no agente e, no de treino, anexe também o catálogo.

## Desenvolvimento

Vite + Preact + TypeScript, PWA com vite-plugin-pwa. Cada push na `main` roda os testes e publica no GitHub Pages.

```sh
npm install
npm run dev     # servidor local; ?exemplo carrega dados de demonstração
npm test        # testes (formatos, regras, instruções dos agentes)
npm run build
```

- Os formatos dos arquivos estão em `src/formatos.ts`.
- O catálogo vem do ExerciseDB: `scripts/baixar-exercisedb.mjs`, `scripts/checar-gifs.mjs` e `scripts/gerar-catalogo.mjs`, que gera `src/catalogo.json` e o CSV dos agentes.
- Os GIFs não ficam no repositório: o app carrega cada um de `static.exercisedb.dev` e guarda no celular.

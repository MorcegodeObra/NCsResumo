# Spec 009: Ronda da obra dentro do app

**Data**: 2026-12-10 | **Pedido**: dono do projeto, depois da 008

## Objetivo

A Ronda vira uma página do app, com o mesmo login e visual, os dados no mesmo banco das NCs e nenhuma marcação perdida.

## Requisitos

- **R1** Página `/ronda`, só do dono nesta primeira versão, com as abas **Por bloco**, **Por serviço** e **Liberados**.
- **R2** São 1.224 células (bloco + pavimento + serviço), as mesmas de `referencia/catalogo.json`. Cada uma tem **Obra** (não iniciado, em andamento, pronto), **FVS** e **Fiscalização** (pendente, OK, não conforme).
- **R3** Tocar num botão passa ao próximo estado, como hoje. Entrar em não conforme soma 1 ao contador da célula, até 9.
- **R4** A situação e a cadeia de liberação seguem `referencia/logica-cadeia.js`: Concretagem → Alvenaria → Elétrica de paredes → Graute → Pré-laje do pavimento de cima → Concretagem. A concretagem do radier libera a alvenaria do térreo. Serviço fora da cadeia não tem liberação.
- **R5** Filtros: Todos, Liberados, Aguardando qualidade, Aguardando fiscalização, Não conforme, Não iniciado, Em andamento e Pronto. O topo mostra os totais.
- **R6** Três folhas de impressão: aguardando qualidade e aguardando fiscalização (do mais antigo ao mais novo, com os dias) e disponíveis para executar (por serviço e bloco).
- **R7** Exportar para Excel, com as mesmas colunas: Bloco, Pavimento, Serviço, Situação na obra, FVS, Fiscalização e Etapa.
- **R8** Toda mudança registra quem, quando, o valor de antes e o de depois.
- **R9** A mudança aparece na hora. Se a gravação falhar, volta ao valor anterior e avisa. Mudanças em campos diferentes da mesma célula não se atropelam.
- **R10** A página atualiza ao abrir, ao voltar para ela e no botão **Atualizar**.

## Migração

- **R11** As marcações do Redis passam para o Postgres por um roteiro que o dono executa. Ele aceita os dois formatos, simula antes de gravar e mostra o que não reconheceu.
- **R12** O site antigo fica no ar, só para consulta, até a conferência terminar. Depois da virada, ninguém marca nele.

## Critérios de aceite

Bloco 1, tudo não iniciado.

| # | Ação | Resultado |
|---|---|---|
| C1 | Nenhuma | Alvenaria do térreo: "Bloqueado: aguarda Concretagem (Radier)" |
| C2 | Concluir a concretagem do radier | Alvenaria do térreo: Liberado. Elétrica de paredes do térreo: "Bloqueado: aguarda Alvenaria (Térreo)" |
| C3 | Concluir alvenaria e elétrica do térreo | Graute do térreo: Liberado |
| C4 | Concluir o graute do térreo | Pré-laje do 2º: Liberado. Concretagem do 2º: bloqueada pela pré-laje |
| C5 | Concluir pré-laje e concretagem do 2º | Alvenaria do 2º: Liberado |
| C6 | Alvenaria do 2º pronta, com FVS não conforme pela 2ª vez | "NC qualidade (2ª vez)", e a elétrica do 2º bloqueada |
| C7 | Alvenaria do 2º pronta, FVS OK há 10 dias | "Aguardando fiscalização · 10 d" |
| C8 | Nenhuma marcação em nenhum bloco | 24 células em Liberados |
| C9 | Exportar do site antigo e do novo depois da migração | Planilhas iguais nas seis primeiras colunas |
| C10 | A equipe abre `/ronda` ou chama a rota | Aviso na tela e 403 na rota |

## Fora desta spec

Importar Excel (a migração substitui), foto, uso sem internet e a equipe marcando na Ronda.

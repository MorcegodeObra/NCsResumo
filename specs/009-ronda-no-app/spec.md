# Spec 009: Ronda da obra dentro do app

**Data**: 2026-12-10 | **Pedido**: dono do projeto, depois da 008

## Objetivo

A Ronda vira uma página do app, com o mesmo login e visual, os dados no mesmo banco das NCs e nenhuma marcação perdida.

## Requisitos

- **R1** Página `/ronda`, só do dono nesta primeira versão, com as abas **Por bloco**, **Por serviço** e **Liberados**.
- **R2** São 1.272 células (bloco + pavimento + serviço), do catálogo revisto em 11/12/2026 (seção "Revisão do catálogo"). O catálogo do site antigo (`referencia/catalogo.json`, 1.224 células) só serve à migração. Cada uma tem **Obra** (não iniciado, em andamento, pronto), **FVS** e **Fiscalização** (pendente, OK, não conforme).
- **R3** Tocar num botão passa ao próximo estado, como hoje. Entrar em não conforme soma 1 ao contador da célula, até 9.
- **R4** A situação segue `referencia/logica-cadeia.js` (Concluído, NC, Aguardando, Em execução, Liberado, Bloqueado). A cadeia de liberação é a da revisão de 11/12/2026: uma célula fica liberada quando todos os antecessores dela estão prontos (obra pronta, FVS e fiscalização OK).
- **R5** Filtros: Todos, Liberados, Aguardando qualidade, Aguardando fiscalização, Não conforme, Não iniciado, Em andamento e Pronto. O topo mostra os totais.
- **R6** Três folhas de impressão: aguardando qualidade e aguardando fiscalização (do mais antigo ao mais novo, com os dias) e disponíveis para executar (por serviço e bloco).
- **R7** Exportar para Excel, com as mesmas colunas: Bloco, Pavimento, Serviço, Situação na obra, FVS, Fiscalização e Etapa.
- **R8** Toda mudança registra quem, quando, o valor de antes e o de depois.
- **R9** A mudança aparece na hora. Se a gravação falhar, volta ao valor anterior e avisa. Mudanças em campos diferentes da mesma célula não se atropelam.
- **R10** A página atualiza ao abrir, ao voltar para ela e no botão **Atualizar**.

## Padrão das páginas (11/12/2026, pedido pelo dono no teste no celular)

- **R13** Filtros: busca, botão **Filtros** com quantos estão ativos e, ao tocar, um painel (no celular, sobe de baixo) com os filtros, **Limpar** e **Ver N**. Os filtros ativos aparecem embaixo da busca como etiquetas que tiram o filtro.
- **R14** Ações: um botão **Ações ⋯** com a lista; só a ação mais usada da página fica à vista (o WhatsApp em Cards). Os atalhos do kanban para os sistemas também vão para Ações.
- **R15** Vale para Cards, Kanban e Ronda. A Agenda não tem filtros nem ações além das abas e fica como está. No celular, todo campo tem letra de 16 px, para o navegador não dar zoom ao tocar.

## Revisão do catálogo (11/12/2026, pedida pelo dono antes da virada; Chumbamento, Cerâmica e Textura acrescentados no mesmo dia)

| Serviço | Pavimentos | Junta, do site antigo | Depende de |
|---|---|---|---|
| Radier | Radier | formas, tela, concretagem, desforma, elétrica e hidrossanitário do piso térreo | nada |
| Laje | 2º à Cobertura | pré-laje, tela, elétrica na laje, industrialização da laje, forma e industrialização da escada, concretagem | Graute do pavimento de baixo |
| Alvenaria | Térreo à Cobertura | alvenaria e impermeabilização da fiada de assentamento | Radier (no térreo) ou Laje do pavimento |
| Elétrica na alvenaria | Térreo ao 4º | tubulações de paredes | Alvenaria |
| Chumbamento de caixas e quadros | Térreo ao 4º | o mesmo (no 3º e 4º, novo) | Alvenaria |
| Graute | Térreo à Cobertura | o mesmo | Elétrica na alvenaria; na Cobertura, a Alvenaria |
| Gás | Térreo ao 4º | novo | Laje de cima |
| Hidrossanitário | Térreo ao 4º | novo (ramais e prumadas) | Laje de cima |
| Shaft | Térreo ao 4º | novo | Hidrossanitário |
| Reboco interno | Térreo ao 4º | novo | Chumbamento, Gás, Hidrossanitário e Shaft |
| Reboco externo (emboço) | Térreo à Cobertura | novo | Gás; na Cobertura, o Graute |
| Cerâmica | Térreo ao 4º | novo | Reboco interno |
| Textura da fachada | Térreo à Cobertura | novo | Reboco externo |

Todo serviço amarra outro: só o Radier não tem antecessor, e só Cerâmica e Textura não liberam nada (um teste confere).

Na migração, Radier e Laje herdam o estado da concretagem; os outros serviços juntados neles são descartados. Os serviços novos começam zerados.

## Migração

> **11/12/2026:** o site antigo foi apagado e o backup se perdeu. Não haverá migração: a Ronda começa zerada. O roteiro (R11) fica no repositório, sem uso.

- **R11** As marcações do Redis passam para o Postgres por um roteiro que o dono executa. Ele aceita os dois formatos, simula antes de gravar e mostra o que não reconheceu.
- **R12** O site antigo fica no ar, só para consulta, até a conferência terminar. Depois da virada, ninguém marca nele.

## Critérios de aceite

Bloco 1, tudo não iniciado.

| # | Ação | Resultado |
|---|---|---|
| C1 | Nenhuma | Alvenaria do térreo: "Bloqueado: aguarda Radier" |
| C2 | Concluir o radier | Alvenaria do térreo: Liberado. Elétrica na alvenaria do térreo: "Bloqueado: aguarda Alvenaria (Térreo)" |
| C3 | Concluir alvenaria e elétrica do térreo | Graute do térreo: Liberado (o chumbamento não segura) |
| C4 | Concluir o graute do térreo | Laje do 2º: Liberado. Alvenaria do 2º: "Bloqueado: aguarda Laje (2º pav.)" |
| C5 | Concluir a laje do 2º | Alvenaria do 2º, Gás e Hidrossanitário do térreo: Liberado. Reboco interno do térreo: "Bloqueado: aguarda Chumbamento de caixas e quadros, Gás, Hidrossanitário e Shaft (Térreo)" |
| C6 | Alvenaria do 2º pronta, com FVS não conforme pela 2ª vez | "NC qualidade (2ª vez)", e a elétrica do 2º bloqueada |
| C7 | Alvenaria do 2º pronta, FVS OK há 10 dias | "Aguardando fiscalização · 10 d" |
| C8 | Nenhuma marcação em nenhum bloco | 24 células em Liberados (o Radier de cada bloco) |
| C9 | Comparar a Ronda nova com o Excel do site antigo depois da migração | Alvenaria, Elétrica, Chumbamento e Graute iguais; Radier e Laje com o estado da concretagem; os serviços novos zerados |
| C10 | A equipe abre `/ronda` ou chama a rota | Aviso na tela e 403 na rota |

## Fora desta spec

Importar Excel (a migração substitui), foto, uso sem internet e a equipe marcando na Ronda.

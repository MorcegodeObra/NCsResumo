# Spec 010: ligar agenda, Ronda e NCs

**Data**: 2026-12-10 | **Pedido**: dono do projeto, depois da 009

## Objetivo

O que acontece numa parte aparece nas outras: card com NC vira sugestão de visita, obra em andamento ou pronta vira sugestão de FVS, e a Ronda mostra as NCs abertas da planilha. O card passa a mostrar quando a NC foi aberta e há quantos dias.

## Requisitos

### A mesma célula

- **R1** Cada pacote da planilha é ligado a uma célula da Ronda por bloco, pavimento e serviço, conforme [contracts/mapa-servicos.md](contracts/mapa-servicos.md). Sem correspondência segura, fica sem ligação: o site não adivinha.
- **R2** A importação passa a guardar o nome completo da tarefa, porque o nome curto não separa parede de chumbamento. O card continua mostrando o nome curto.
- **R3** Se a equipe editou o bloco ou o pavimento do card, vale o editado.

### NCs na Ronda

- **R4** A célula com pacote em Aberto ou Corrigido mostra um selo com a quantidade de NCs, que leva à ficha.
- **R5** O selo **não muda** FVS, Fiscalização nem a liberação. O filtro **Divergência** mostra célula com FVS e Fiscalização OK e NC ainda aberta na planilha.

### Sugestões na agenda

- **R6** A agenda do dono ganha **Sugestões**, numa coluna ao lado das tarefas (no celular, embaixo), em dois grupos de até 10 (respostas do dono em 11/12/2026):
  - **NCs**: cards em Aberto e Corrigido (os de /cards), um item por bloco e pavimento, pelo prazo mais próximo.
  - **Fazer FVS**: células da Ronda com a obra **em andamento ou pronta** e a FVS **pendente**, das mais antigas para as mais novas. A Fiscalização não entra.
- **R7** **Agendar** abre o lançamento preenchido. Se o horário encontrado passa do prazo, avisa.
- **R8** O que já tem tarefa em aberto na agenda não é sugerido de novo. **Agora não** esconde a sugestão até o dia seguinte, só naquele aparelho.
- **R9** A ficha do pacote e a célula da Ronda também têm **Agendar**, só para o dono.

### Fechar o ciclo

- **R10** Ao concluir pela agenda uma tarefa ligada a uma célula, o site pergunta se a FVS ficou **OK**, **Não conforme** ou **não mudar**, e atualiza a Ronda.
- **R11** Concluir a visita não muda as NCs: quem conclui NC é a planilha, o dono ou a marcação da equipe.

### Data de abertura da NC

- **R12** A importação guarda a data da primeira inspeção de cada NC (a menor `Data Inspeção` das linhas dela). Se uma planilha nova trouxer uma data mais tarde, vale a mais antiga já guardada.
- **R13** O card de /cards (junto do prazo, também na impressão) e o card do kanban mostram, em letra pequena, a abertura da NC mais antiga do card e os dias desde então: "Aberta 02/11/2026 · 39 dias".

## Critérios de aceite

| # | Situação | Resultado |
|---|---|---|
| L1 | Importar planilha com alvenaria do térreo do Bloco 7 reprovada | A célula mostra o selo e abre a ficha |
| L2 | "Instalações elétricas" de parede e de chumbamento no mesmo pavimento | Cada uma na sua célula |
| L3 | Pacote "Fundação reservatório 2" | Sem ligação, e o card continua normal |
| L4 | Dois pacotes com NC (um Aberto, um Corrigido) no Bloco 3, 3º pavimento | Uma sugestão, com o menor prazo |
| L5 | Agendar a sugestão e reabrir a agenda | Ela não aparece mais; cancelar a tarefa a traz de volta |
| L6 | Concluir a tarefa com FVS OK | A célula fica com FVS OK, com o nome no histórico |
| L7 | Pacotes importados antes da 010 | Sem ligação até a próxima importação, sem erro |
| L8 | Concluir a tarefa direto no Notion | A sugestão é reavaliada quando a agenda é aberta |
| L9 | NC com inspeções em 02/11 e 20/11, vista em 11/12 | O card mostra "Aberta 02/11/2026 · 39 dias" |
| L10 | NC importada antes da 010 | O card fica sem a linha de abertura até a próxima importação, sem erro |

Com o catálogo novo da 009, a hidráulica (ramais e prumadas) e o gás passam a se ligar. Ficam sem ligação a fundação, as obras especiais e os locais que a Ronda não tem.

## Fora desta spec

Agendar sozinho, mudar NC a partir da Ronda e acrescentar serviços novos ao catálogo.

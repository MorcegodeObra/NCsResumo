# Spec 008: agenda diária no Notion

**Data**: 2026-12-10 | **Pedido**: dono do projeto

## Objetivo

O dono dita o que precisa fazer, e o site encaixa a tarefa entre 8h e 17h no calendário do Notion, com um tempo padrão. No escritório, ele decide o que fica.

## Situação do Notion (levantada em 10/12/2026)

- O calendário usa duas bases: **Fiscalizações** (visitas) e **Atividades administrativas** (escritório).
- Em Fiscalizações, o horário está em `Realizado em`. O campo `Agendamento` está vazio nos 84 registros.
- O status está vazio em 80 das 84 fiscalizações.

## Requisitos

### Lançar

- **R1** A página `/agenda`, só do dono, tem um campo de texto em foco e o botão **Lançar**. A fala usa o microfone do teclado do celular.
- **R2** O site identifica o tipo da tarefa e, se ditos, o dia, a hora e a duração. O título é o texto sem dia, hora e duração.
- **R3** Sem duração dita, vale o tempo padrão. Tarefa não reconhecida recebe 60 minutos.
- **R4** Tarefa de campo vai para Fiscalizações, e de escritório para Atividades administrativas. Não reconhecida vai para Atividades administrativas.
- **R5** A tarefa entra como **A fazer**. A tela mostra o que entendeu, com **Alterar** e **Desfazer**.
- **R6** Se o Notion falhar, o texto continua na tela com **Tentar de novo**, e a nova tentativa não duplica a tarefa.

### Encaixar

- **R7** Jornada de segunda a sexta, das 8h às 17h, com almoço das 12h às 13h.
- **R8** A tarefa entra no primeiro espaço em que cabe inteira, a partir de agora, arredondado para cima em 15 minutos. Se passaria das 17h, vai para o próximo dia útil.
- **R9** As duas bases contam como ocupadas. Registro cancelado, sem data ou só com o dia não ocupa. Registro com início e sem fim ocupa 60 minutos.
- **R10** Tarefa com mais de 4 horas começa às 8h e pode passar pelo almoço. Com mais de 9 horas, o site pede para dividir.
- **R11** Só o dia dito: procura a partir das 8h daquele dia (ou de agora, se for hoje). Hora dita: usa essa hora; com conflito ou fora da jornada, mostra o problema e pergunta antes de gravar.
- **R12** Nenhuma tarefa existente é movida.

### Planejar e fechar o dia

- **R13** A aba **Planejar** mostra o próximo dia útil, com as tarefas A fazer em destaque. Cada uma pode ser confirmada (Agendada), movida, ter a duração mudada ou ser cancelada.
- **R14** Cancelar muda o status, tira a data do calendário e anota em `Observações` a data que tinha. Nada é apagado.
- **R15** **Ficou para trás** lista as tarefas não concluídas dos últimos 7 dias, com **Reagendar**. Nada é reagendado sozinho.
- **R16** A aba **Hoje** lista as duas bases por horário. Ao concluir, o site sugere a duração planejada como tempo real. Em fiscalização, pede o resultado (Aprovado, Com ressalvas ou Reprovado).
- **R17** Status vazio é tratado como Agendada. Mudança feita no Notion aparece ao abrir ou atualizar a página.

### Navegação

- **R18** O site passa a se chamar **App Obra** e pode ser instalado no celular, abrindo em `/agenda`.
- **R19** No celular, a barra de baixo tem no máximo 5 itens. A 009 acrescenta a Ronda.
- **R20** A página inicial continua sendo o kanban, e a equipe não vê a agenda.

### Reorganização (pedido do Gabriel em 10/12/2026)

- **R21** O menu tem só **Kanban** (início, o painel das NCs), **Cards** (o gerenciamento das NCs) e **Agenda** (só o dono). O kanban tem atalhos para os sistemas: Cards e, para o dono, Agenda. O Apontamento entra com a 009.
- **R22** A página **Tabela** sai do site. O **Arquivo** vira uma janela aberta pela página Cards (só o dono), e **Importar** passa a ser aberto pela página Cards.
- **R23** A página Cards tem o botão **Concluídos**: os pacotes inteiros que ficaram concluídos desde a penúltima importação (saíram da planilha, foram concluídos pelo dono ou ficaram sem NC aberta). NC resolvida sozinha não entra, porque o card só sai do quadro quando o pacote inteiro conclui. Cada pacote aparece resumido, e a lista vale até a próxima importação.
- **R24** Em **Hoje** e **Planejar**, as tarefas ficam em duas colunas lado a lado, **Manhã** (antes das 12h) e **Tarde**, e embaixo **Dia todo**, só quando houver tarefa sem hora.

## Tempos padrão

"Agenda" é a duração planejada nos registros do Notion, e não tempo medido.

| Tarefa | Min | Base | Origem |
|---|---|---|---|
| Fiscalização completa de alvenaria | 300 | Fiscalizações | dono (4 a 5 h) |
| Marcação de alvenaria | 45 | Fiscalizações | agenda |
| Medidas, esquadro e prumo | 90 | Fiscalizações | agenda |
| Laje | 75 | Fiscalizações | agenda |
| Graute | 75 | Fiscalizações | agenda |
| Concretagem | 60 | Fiscalizações | agenda |
| Chumbamento | 60 | Fiscalizações | agenda |
| Elétrica, hidráulica ou gás | 60 | Fiscalizações | agenda |
| Alvenaria (sem outra palavra) | 60 | Fiscalizações | agenda |
| Reconferir NCs | 45 | Fiscalizações | agenda |
| Treinamento | 60 | Fiscalizações | agenda |
| Fichas de medição | 225 | Administrativas | agenda (1 registro) |
| Montar ficha | 30 | Administrativas | estimativa |
| Reunião ou alinhamento | 60 | Administrativas | agenda |
| Organizar o próximo dia | 45 | Administrativas | agenda |
| Não reconhecida | 60 | Administrativas | estimativa |

## Critérios de aceite

Quinta, 10/12/2026, 10h30. Ocupado das 8h às 12h e das 13h às 15h15. Sexta e segunda livres. Cada caso parte dessa agenda.

| # | O dono diz | Resultado |
|---|---|---|
| A1 | "montar ficha do bloco 3" | Hoje, 15h15 às 15h45, Administrativas |
| A2 | "conferir graute bloco 8 segundo pavimento" | Hoje, 15h15 às 16h30, Fiscalizações |
| A3 | "fichas de medição, 2 horas" | Sexta, 8h às 10h (hoje terminaria às 17h15) |
| A4 | "fiscalização completa de alvenaria bloco 7" | Sexta, 8h às 13h |
| A5 | "treinamento segunda às 14h" | Segunda, 14/12, 14h às 15h |
| A6 | "reunião hoje às 14h" | Avisa o conflito e não grava |
| A7 | "ligar para o fornecedor" | Hoje, 15h15 às 16h15, Administrativas |
| A8 | A1, e depois mover para 16h no Notion | O site mostra 16h ao atualizar |
| A9 | A1, e depois cancelar | Sai do calendário, e o registro continua na base |
| A10 | A1 com o Notion fora do ar | O texto fica na tela; tentar de novo cria uma só tarefa |
| A11 | A equipe abre `/agenda` ou chama `/api/agenda` | Aviso na tela e 403 na rota |
| A12 | `NOTION_TOKEN` ausente | O kanban funciona; a agenda avisa que falta configurar |

## Fora desta spec

WhatsApp, notificações, feriados (o dono move a tarefa), calendários pessoais do Google e IA na interpretação.

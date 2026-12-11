# Spec 010: ligar agenda, Ronda e NCs

**Data**: 2026-12-10 | **Pedido**: dono do projeto, depois da 009

## Objetivo

O que acontece numa parte aparece nas outras: NC corrigida vira sugestão de reconferência, obra pronta vira sugestão de FVS, e a Ronda mostra as NCs abertas da planilha.

## Requisitos

### A mesma célula

- **R1** Cada pacote da planilha é ligado a uma célula da Ronda por bloco, pavimento e serviço, conforme [contracts/mapa-servicos.md](contracts/mapa-servicos.md). Sem correspondência segura, fica sem ligação: o site não adivinha.
- **R2** A importação passa a guardar o nome completo da tarefa, porque o nome curto não separa parede de chumbamento. O card continua mostrando o nome curto.
- **R3** Se a equipe editou o bloco ou o pavimento do card, vale o editado.

### NCs na Ronda

- **R4** A célula com pacote em Aberto ou Corrigido mostra um selo com a quantidade de NCs, que leva à ficha.
- **R5** O selo **não muda** FVS, Fiscalização nem a liberação. O filtro **Divergência** mostra célula com FVS e Fiscalização OK e NC ainda aberta na planilha.

### Sugestões na agenda

- **R6** A agenda do dono ganha **Sugestões**, numa coluna ao lado das tarefas (no celular, embaixo), em dois grupos de até 10:
  - **Reconferir**: pacotes em Corrigido, um item por bloco e pavimento, pelo prazo mais próximo.
  - **Fazer FVS**: células da Ronda com a obra **em andamento ou pronta** e a FVS ainda **pendente ou não conforme**, das mais antigas para as mais novas (pedido do dono em 11/12/2026: "se está em andamento ou concluído e não tem FVS ou tem NC, fica disponível para pôr na agenda").
- **R7** **Agendar** abre o lançamento preenchido. Se o horário encontrado passa do prazo, avisa.
- **R8** O que já tem tarefa em aberto na agenda não é sugerido de novo. **Agora não** esconde a sugestão até o dia seguinte, só naquele aparelho.
- **R9** A ficha do pacote e a célula da Ronda também têm **Agendar**, só para o dono.

### Fechar o ciclo

- **R10** Ao concluir pela agenda uma tarefa ligada a uma célula, o site pergunta se a FVS ficou **OK**, **Não conforme** ou **não mudar**, e atualiza a Ronda.
- **R11** Concluir a visita não muda as NCs: quem conclui NC é a planilha, o dono ou a marcação da equipe.

## Critérios de aceite

| # | Situação | Resultado |
|---|---|---|
| L1 | Importar planilha com alvenaria do térreo do Bloco 7 reprovada | A célula mostra o selo e abre a ficha |
| L2 | "Instalações elétricas" de parede e de chumbamento no mesmo pavimento | Cada uma na sua célula |
| L3 | Pacote "Fundação reservatório 2" | Sem ligação, e o card continua normal |
| L4 | Dois pacotes em Corrigido no Bloco 3, 3º pavimento | Uma sugestão, com o menor prazo |
| L5 | Agendar a sugestão e reabrir a agenda | Ela não aparece mais; cancelar a tarefa a traz de volta |
| L6 | Concluir a tarefa com FVS OK | A célula fica com FVS OK, com o nome no histórico |
| L7 | Pacotes importados antes da 010 | Sem ligação até a próxima importação, sem erro |
| L8 | Concluir a tarefa direto no Notion | A sugestão é reavaliada quando a agenda é aberta |

Com a planilha de 10/12/2026, 60 dos 72 pacotes se ligam a uma célula. Os 12 restantes são fundação, hidráulica e locais que a Ronda não tem.

## Fora desta spec

Agendar sozinho, mudar NC a partir da Ronda e acrescentar serviços novos ao catálogo.

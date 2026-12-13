# Spec 011: login por e-mail, visual novo e página Início

**Data**: 2026-12-13 | **Pedido**: dono do projeto, depois da 010 em uso | **Branch**: `011-visual-login`

## Objetivo

Cada pessoa entra com o seu e-mail e a sua senha, e o histórico passa a mostrar quem fez cada mudança sem que ninguém precise digitar o nome. O app ganha um visual de painel escuro, com um botão para o tema claro. No computador há também uma página **Início**, que resume NCs, agenda e Ronda.

Referências (decisões do dono em 13/12/2026):
- **Cores**: Figma "Sales Management Dashboard" (`MWasEf9MR3OAPGEXQqG8uP`, nó `1:2`). Fundo grafite, cartões um tom acima, acento verde-água, e amarelo, rosa e azul nos indicadores. Cantos arredondados e letra sem serifa.
- **Estrutura**: Figma "Multi-Purpose Dashboard" (`av6Cnu4q3cvPGFgqYb9X5q`, nó `2015:96`). Menu lateral com ícone e nome, barra do topo com título, busca e usuário, cartões de resumo, tabela e botão Claro/Escuro.

Ordem de entrega: **login** (A), **visual** (B) e **Início** (C). Cada parte pode ser publicada sozinha.

## Requisitos

### A. Login por e-mail

- **R1** Para entrar, a pessoa informa o e-mail e a sua senha. A senha compartilhada da equipe, a senha do dono e o campo "Seu nome" deixam de existir.
- **R2** Cada pessoa tem um cadastro com nome, e-mail (único, sem diferença entre maiúsculas e minúsculas), papel (**equipe** ou **dono**) e situação (**ativa** ou **desativada**). Os papéis dão os mesmos acessos de hoje.
- **R3** O primeiro dono é criado por um comando no terminal, rodado pelo dono, como o da migração do banco. O comando pede nome, e-mail e senha e recusa se o e-mail já existir.
- **R4** O dono tem a tela **Pessoas**, onde cadastra uma pessoa (nome, e-mail, papel e senha inicial), muda o papel, desativa, reativa e define uma senha nova. Não há envio de e-mail.
- **R5** O dono não pode desativar a si mesmo nem tirar o próprio papel de dono, para nunca ficar sem dono ativo.
- **R6** A senha tem no mínimo 8 caracteres. Ela é guardada só de forma irreversível e nunca aparece em tela, resposta ou registro.
- **R7** Com e-mail ou senha errados, a mensagem é sempre "E-mail ou senha incorretos.", sem dizer se o e-mail existe. A resposta leva o mesmo tempo nos dois casos.
- **R8** Depois de 5 tentativas erradas para o mesmo e-mail em 15 minutos, o login desse e-mail fica bloqueado até completar 15 minutos da primeira tentativa, mesmo com a senha certa. A mensagem diz para esperar.
- **R9** A sessão continua durando 12 horas e passa a identificar a pessoa. Se a pessoa for desativada ou tiver a senha trocada pelo dono, a sessão dela deixa de valer no pedido seguinte.
- **R10** Cada pessoa pode trocar a própria senha. Para isso, informa a atual e a nova.
- **R11** Todo registro de autoria (histórico do pacote, Ronda, importação e agenda) usa o nome do cadastro de quem está logado. O nome enviado pela tela é ignorado. O histórico antigo continua com os nomes como estão.

### B. Visual novo

- **R12** O tema **escuro** é o padrão. Um botão **Claro/Escuro** no menu troca o tema na hora, e a escolha fica guardada no aparelho. Antes da primeira escolha, vale o escuro.
- **R13** Nos dois temas, texto e ícones têm contraste mínimo de 4,5:1 (3:1 para texto grande e contornos de controle).
- **R14** A impressão, em especial a de /cards em A4, continua em fundo branco e sai igual à de hoje nos dois temas.
- **R15** **Computador**: menu lateral com ícone e nome de cada página. Ele recolhe como hoje, e a página atual fica destacada em verde-água. A barra do topo mostra o título da página, a busca da página (onde ela já existe) e o nome e o papel de quem está logado. Clicar no nome abre **Trocar senha** e **Sair**.
- **R16** **Celular**: continua a barra de navegação embaixo, com no máximo 5 itens (R19 da 005), agora no estilo novo. O celular não mostra gráficos.
- **R17** Kanban, Cards, ficha, Agenda, Ronda, Importar e Pessoas passam a usar os mesmos cartões, botões, campos, abas, etiquetas e tabelas do visual novo. Nenhuma função, filtro ou atalho deixa de existir.
- **R18** As cores que têm significado continuam a ter o mesmo, nos dois temas: urgência, situação da NC, estados da Ronda e verde/vermelho da agenda. O visual novo pode mudar o tom, mas não a regra.

### C. Página Início

- **R19** Uma nova página **Início** passa a ser a primeira do menu e a página aberta depois do login. O Kanban continua no menu.
- **R20** Cartões de resumo, no computador e no celular:
  - **NCs abertas**: NCs em Aberto e Corrigido.
  - **Urgentes**: pela mesma regra de urgência dos cards.
  - **Concluídas na semana**: de segunda até hoje, no horário da obra.
  - **Tarefas de hoje** (só o dono): quantas há e quantas estão pendentes.
  - Cada cartão leva à página com a lista correspondente.
- **R21** Só no computador, **NCs no tempo**: gráfico de linhas das últimas 12 semanas, com as NCs abertas e as concluídas por semana. O gráfico tem legenda, e passar o mouse ou focar uma semana mostra os números dela.
- **R22** Só no computador e só para o dono, **Ronda por pavimento**: barras com a porcentagem de serviços concluídos (FVS e Fiscalização OK) em cada pavimento, com link para a Ronda.
- **R23** Só no computador, **Mais antigas**: os 5 cards abertos há mais tempo (pela NC mais antiga de cada um), com o código, o local, os dias abertos (com uma barra proporcional) e o link para a ficha.
- **R24** A equipe vê só o que é de NCs (R20 sem Tarefas de hoje, R21 e R23). O dono vê tudo.
- **R25** Cada gráfico tem também um resumo em texto para o leitor de tela. Sem dados, mostra "Sem dados no período" em vez de um gráfico vazio.

## Critérios de aceite

| # | Situação | Resultado |
|---|---|---|
| E1 | Banco sem pessoas; o dono roda o comando com nome, e-mail e senha | Entra com o e-mail e cai no Início |
| E2 | E-mail certo com senha errada, e e-mail inexistente | A mesma mensagem nos dois casos |
| E3 | 6ª tentativa errada em 10 minutos, depois a senha certa | Continua bloqueado; passados os 15 minutos, entra |
| E4 | Dono cadastra "Ana" como equipe; Ana entra e marca uma NC | O histórico mostra "Ana", sem perguntar o nome |
| E5 | Dono desativa Ana com ela logada | No próximo clique, Ana volta para o login |
| E6 | Ana abre /agenda ou a tela Pessoas | Recebe o mesmo bloqueio que a equipe recebe hoje |
| E7 | Dono tenta desativar a si mesmo | Recusado, com explicação |
| E8 | Tela enviando `autor: "Outro"` | O histórico grava o nome de quem está logado |
| V1 | Primeiro acesso num aparelho novo | Tema escuro; ao trocar para claro e recarregar, continua claro |
| V2 | Imprimir /cards no tema escuro | Folha branca, igual à de antes da 011 |
| V3 | Celular em pé, em todas as páginas | Barra embaixo com até 5 itens, sem rolagem horizontal e sem gráficos |
| V4 | Verificar o contraste das páginas nos dois temas | Nenhum texto abaixo de 4,5:1 |
| V5 | Usar o menu, o tema, a troca de senha e o Sair só pelo teclado | Tudo funciona, com o foco visível |
| I1 | Dono no computador | Vê os 4 cartões, os dois gráficos e a tabela |
| I2 | Equipe no computador | Vê 3 cartões, NCs no tempo e a tabela; não vê Agenda nem Ronda |
| I3 | NC aberta em 02/11 e concluída em 20/11 | Conta como aberta na semana de 02/11 e como concluída na de 20/11 |
| I4 | Semana sem nenhuma NC | A semana aparece com zero, e o gráfico não quebra |

## Suposições

- "Concluída" é a NC que saiu da planilha ou foi concluída no app, pelas mesmas datas que o arquivo (005) e a ficha (004) já usam.
- A sessão aberta no momento da publicação deixa de valer, e todos entram de novo pelo e-mail. Antes de publicar, o dono cria o próprio cadastro e os da equipe.
- A busca da barra do topo é a mesma que cada página já tem, só que em outro lugar. Não há busca global nesta spec.
- Os gráficos são desenhados pelo próprio app, sem biblioteca nova.

## Fora desta spec

Recuperar a senha por e-mail, login com Google, papéis além de equipe e dono, busca global, gráficos no celular e mudanças nas regras de NC, agenda e Ronda.

## Constituição

Exige emenda (MINOR): na seção de segurança, "A equipe entra com uma senha compartilhada… Login individual exige emenda" passa a "Cada pessoa entra com e-mail e senha própria, cadastrada pelo dono; a autoria vem da sessão". O dono aprovou em 13/12/2026, nesta conversa.

# Tarefas 008

Entrada: [spec.md](spec.md), [plan.md](plan.md), [contracts/](contracts/). Teste primeiro em todas.

## Preparação

- [ ] T001 [Gabriel] Fazer commit e push do que está pendente (`.specify/PENDENCIAS.md`, item 12) e trocar as chaves (item 1)
- [X] T002 [Gabriel] Ligar o Notion: `contracts/notion.md`, última seção
- [X] T003 [Gabriel] Aprovar a emenda 1.7.0 do plano com `/speckit-constitution`
- [X] T004 Criar a branch `008-agenda-notion` e apontar `.specify/feature.json` para `specs/008-agenda-notion`

## Regras puras

- [X] T005 Testes e `back/dominio/agenda/fuso.ts`: ida e volta entre UTC e São Paulo, e virada do dia às 21h de Brasília
- [X] T006 Testes e `back/dominio/agenda/{tempos,interpretar}.ts`: todas as linhas da tabela de tempos, A1 a A7, e os títulos reais do plano (R2 a R4)
- [X] T007 Testes e `back/dominio/agenda/encaixar.ts`: A1 a A7, sexta para segunda, 16h50, tarefa de exatamente 4 h e de 9 h, bloqueios sobrepostos e bloqueio que atravessa o almoço (R7 a R12)

## Notion e banco

- [X] T008 `compartilhado/agenda/tipos.ts` e `back/servidor/agenda/RepositorioAgenda.ts`
- [X] T009 Testes (fetch simulado) e `back/servidor/agenda/{AgendaNotion,propriedades}.ts`: paginação, status vazio, data só com dia, 429, campo ausente, e página de outra base recusada (R9, R17)
- [X] T010 `agenda_lancamentos` em `back/db/schema.sql`; conferir que aplicar duas vezes não dá erro
- [X] T011 Testes e `ServicoAgenda`: lançar, repetir o mesmo `id`, falha depois de o Notion gravar, mover, confirmar, cancelar e concluir (R5, R6, R13 a R16). Ligar em `servicos/index.ts`
- [X] T012 Testes e rotas `agenda.ts` e `agendaTarefa.ts`, com as reexportações em `app/api/` (A11, A12)

## Telas

- [X] T013 Testes e `front/lib/api/ApiAgenda.ts`
- [X] T014 Testes e `front/componentes/agenda/{Agenda,Lancar}.tsx` e `app/agenda/page.tsx`: lançar, conflito, Alterar, Desfazer e Tentar de novo (R1, R5, R6, R11)
- [X] T015 Testes e `Hoje.tsx` e `CartaoTarefa.tsx` (R16, R17)
- [X] T016 Testes e `Planejar.tsx` (R13 a R15)
- [X] T017 Testes e `Moldura.tsx`: Agenda no menu do dono, barra com 5 itens e **Mais**, utilizável por teclado e sem rolagem em 360 px (R18 a R20)
- [X] T018 `app/manifest.ts` e o nome App Obra em `app/layout.tsx` e na `Moldura` (R18)

## Fechamento

- [X] T019 README (páginas, `NOTION_TOKEN`, o que sai do navegador)
- [X] T020 Portões, um de cada vez
- [X] T023 Pedido do Gabriel (10/12): aviso "Falando com o Notion…" em toda gravação e "Atualizando…" no Atualizar
- [X] T024 Pedido do Gabriel (10/12): sem duração dita, usa a mediana das tarefas parecidas já lançadas (`agenda_lancamentos`, corrigida pelo Mover) antes da tabela, e mostra o tempo previsto para o Alterar
- [X] T025 Testes e remoção da Tabela; menu com Kanban, Cards e Agenda, sem **Mais**; atalhos no kanban (R21, R22)
- [X] T026 Testes e `Janela` (popup) com o Arquivo dentro da página Cards; botão Importar na página Cards (R22)
- [X] T027 Testes e `GET /api/pacotes/resolvidas` e o botão **Resolvidas** na página Cards (R23)
- [X] T028 Testes e Manhã, Tarde e Dia todo em Hoje e Planejar, com o cartão novo (R24)
- [X] T029 README e portões
- [ ] T021 [Gabriel] Migrar o Neon (`npm run db:migrar`) **antes** do deploy, cadastrar `NOTION_TOKEN` no Vercel e publicar (migração feita em 10/12)
- [ ] T022 [Gabriel] Conferir A1 a A10 no celular, com tarefas de teste, e usar por uma semana

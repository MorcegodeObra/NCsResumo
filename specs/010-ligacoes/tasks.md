# Tarefas 010

Entrada: [spec.md](spec.md), [plan.md](plan.md), [contracts/mapa-servicos.md](contracts/mapa-servicos.md). Teste primeiro.

## Preparação

- [X] T001 [Gabriel] 009 em uso e site antigo desligado
- [X] T002 [Gabriel] Aprovar a emenda 1.9.0 com `/speckit-constitution`
- [X] T003 Criar a branch `010-ligacoes` e apontar `.specify/feature.json`

## A mesma célula

- [X] T004 Testes e `compartilhado/obra/mapa.ts`: uma tarefa fictícia para cada regra do contrato, os dois formatos de pavimento e os casos sem ligação (L2, L3)
- [ ] T005 Colunas e tabela novas em `back/db/schema.sql` (colunas feitas; a tabela `agenda_ligacoes` entra com a T009)
- [X] T006 Testes e `tarefaCompleta` em `front/planilha/importar.ts`, `back/servidor/validar.ts` e `ServicoImportacao`: carga sem o campo mantém o valor gravado (R2, L7)
- [X] T007 Testes e `celula` na `PacoteVisao`, com bloco e pavimento editados (R1, R3)

## Data de abertura da NC

- [X] T017 Testes e `abertaEm` em `importar.ts`, `validar.ts` e `ServicoImportacao` (fica a mais antiga), coluna `ncs.aberta_em` (R12, L10)
- [X] T018 Testes e `abertoEm` na `PacoteVisao`, com a linha "Aberta … · N dias" no card de /cards e no do kanban (R13, L9)

## NCs na Ronda

- [X] T008 Testes e selo de NC em `Celula.tsx`, com o filtro Divergência em `Ronda.tsx` (R4, R5, L1)

## Agenda

- [ ] T009 Testes e ligação no `ServicoAgenda` e nas rotas: grava, encerra ao concluir ou cancelar, e reavalia o que mudou no Notion (R8, L5, L8)
- [ ] T010 Testes e `back/dominio/sugestoes.ts`, `ServicoSugestoes` e a rota (R6, R8, L4)
- [ ] T011 Testes e `Sugestoes.tsx`, com **Agendar**, aviso de prazo e **Agora não** (R6 a R8)
- [ ] T012 Testes e **Agendar** na ficha e na célula, só para o dono (R9)
- [ ] T013 Testes e pergunta da FVS ao concluir, com aviso se a Ronda falhar (R10, R11, L6)

## Fechamento

- [ ] T014 README (o que vai para o servidor) e portões, um de cada vez
- [ ] T015 [Gabriel] Migrar o Neon antes do deploy, publicar e importar a planilha do dia
- [ ] T016 [Gabriel] Conferir L1 a L8 e anotar os pacotes que ficaram sem ligação

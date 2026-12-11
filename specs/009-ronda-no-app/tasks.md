# Tarefas 009

Entrada: [spec.md](spec.md), [plan.md](plan.md), [contracts/api.md](contracts/api.md), [referencia/](referencia/). Teste primeiro.

## Preparação

- [X] T001 [Gabriel] 008 em uso e aprovada (confirmado pelo Gabriel em 10/12; o teste de uma semana ficou para depois)
- [X] T002 [Gabriel] Aprovar a emenda 1.8.0 com `/speckit-constitution`
- [X] T003 Criar a branch `009-ronda-no-app` e apontar `.specify/feature.json`

## Regras puras

- [X] T004 Teste e `compartilhado/obra/{tipos,catalogo}.ts`: 1.224 células, iguais às de `referencia/catalogo.json`
- [X] T005 Testes C1 a C8 e `compartilhado/obra/cadeia.ts`; um teste compara com `referencia/logica-cadeia.js` em 500 estados sorteados com semente fixa
- [X] T006 Testes e `back/dominio/ronda/ler-redis.ts`: três dígitos, formato novo, chave ausente com FVS padrão 0 e 1, e chave desconhecida

## Servidor

- [X] T007 `ronda_celulas` e `ronda_eventos` em `back/db/schema.sql`
- [X] T008 Testes e `ServicoRonda`: mudar um campo, mesmo valor, contador até 9, célula ausente e dois campos ao mesmo tempo (R3, R8, R9)
- [X] T009 Testes e rotas de `contracts/api.md` (C10)
- [X] T010 Testes e `back/scripts/migrar-ronda.mjs`: simula por padrão, `--gravar`, recusa com chave desconhecida ou com uso real (R11). Conferir: backup vazio resulta em 260 células com FVS OK

## Telas

- [X] T011 Testes e `front/lib/api/ApiRonda.ts`
- [X] T012 Testes e `Ronda.tsx`, `GrupoCelulas.tsx` e `Celula.tsx`: abas, totais, filtros, toque com volta em caso de erro e rótulo acessível em cada botão (R1 a R3, R5, R9, R10)
- [X] T013 Testes e `Liberados.tsx` (R4)
- [X] T014 Testes e `FolhaRonda.tsx`, com o CSS de impressão (R6)
- [X] T015 Testes e `front/lib/ronda/exportar.ts` (R7)
- [X] T016 `app/ronda/page.tsx` e Ronda no menu do dono, respeitando o limite de 5 itens no celular

## Revisão do catálogo (11/12/2026)

- [X] T021 Testes e catálogo novo (`compartilhado/obra/catalogo.ts`, 1.008 células); o antigo vai para `back/dominio/ronda/catalogoAntigo.ts`, só para a migração
- [X] T022 Testes C1 a C8 da cadeia nova, com mais de um antecessor (Reboco interno); sai a comparação com o site antigo, que tinha outra cadeia
- [X] T023 Migração converte para o catálogo novo (Radier e Laje herdam a concretagem); spec, plano, contrato e README

- [X] T024 Chumbamento do Térreo ao 4º segurando o Reboco interno; Reboco externo (emboço) na Cobertura; Cerâmica e Textura da fachada; teste de que todo serviço amarra outro
- [X] T025 Elétrica na alvenaria só até o 4º; na Cobertura, a Alvenaria libera o Graute

## Padrão das páginas (11/12/2026)

- [X] T026 Campos com 16 px no celular (o zoom ao tocar soltava a barra de baixo)
- [X] T027 Testes e `PainelFiltros`, `Etiquetas` e `MenuAcoes` em `front/componentes/ui/` (R13, R14)
- [X] T028 Cards, Ronda e Kanban no padrão; Exportar e GerenciarNcs viram hooks para o menu (R15)

## Virada

- [X] T017 README e portões, um de cada vez
- [ ] T018 [Gabriel] Migrar o esquema do Neon e publicar
- [X] T019 ~~Roteiro da virada~~ cancelada em 11/12/2026: o site antigo foi apagado e o backup se perdeu; a Ronda começa zerada e o dono marca tudo de novo
- [ ] T020 [Gabriel] Usar por uma semana

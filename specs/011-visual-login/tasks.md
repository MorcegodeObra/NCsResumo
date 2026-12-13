# Tarefas 011

Entrada: [spec.md](spec.md), [plan.md](plan.md), [contracts/api.md](contracts/api.md), [contracts/tema.md](contracts/tema.md). Teste primeiro, com fixtures fictícias.

## Preparação

- [X] T001 [Gabriel] 010 em uso (Neon migrado e conferido em 13/12/2026)
- [X] T002 [Gabriel] Aprovar a emenda 1.10.0 (aplicada em 13/12/2026)
- [X] T003 Criar a branch `011-visual-login` e apontar `.specify/feature.json`
- [X] T004 [Gabriel] Confirmar a barra do celular (plan.md, 13/12/2026)

## A. Login por e-mail

- [X] T005 Testes e `back/dominio/senha.ts`: o hash confere, a senha errada não confere, dois hashes da mesma senha saem diferentes, texto malformado dá falso (R6)
- [X] T006 Bloqueio: 4 erros passam, 5 em 15 min bloqueiam, depois de 15 min libera (R8, E3). Contado em SQL dentro do `ServicoPessoas` (teste lá), sem `bloqueio.ts`
- [X] T007 Tabelas `pessoas` e `login_tentativas` em `back/db/schema.sql`
- [X] T008 Testes e cookie novo em `back/servidor/sessao.ts` (`id.versao.exp.assinatura`); cookie antigo de 3 partes recusado; saem `SENHA_EQUIPE` e `SENHA_DONO`
- [X] T009 Testes e `ServicoPessoas` (entrar, listar, cadastrar, mudar, trocarSenha), ligado em `index.ts` sem exigir variável no construtor: mesma mensagem para e-mail inexistente e senha errada, 409 para e-mail repetido, recusa de desativar a si mesmo e de deixar de ser dono, `versao_sessao` subindo (R2, R4, R5, R7, R9, E2, E7)
- [X] T010 Testes e `rota()` com `exigirPessoa` (async, lê a pessoa) e `Pedido.quem`; pessoa desativada ou com outra versão → 401 (R9, E5, E6)
- [X] T011 Testes e rotas `sessao` (POST com e-mail, GET com nome, PUT `/senha`), `pessoas` e `pessoas/[id]`, reexportadas em `app/api/` (R1, R4, R10)
- [X] T012 Testes e autoria pela sessão em todas as rotas que liam `autor` e nas ações do dono que usavam `AUTOR_DONO` (R11, E4, E8)
- [X] T013 Front: `Entrar.tsx` com e-mail e senha; tirar `front/lib/nome.ts` e o `autor` das chamadas da api; `Moldura` lê `{ nome, papel }`
- [X] T014 Testes e tela `Pessoas` (`app/pessoas`, só o dono) e a janela **Trocar senha** (R4, R10)
- [X] T015 `back/scripts/criar-dono.mjs` (+ `--trocar-senha`) e `npm run pessoas:criar-dono`; README (variáveis, primeiro acesso)
- [X] T016 Portões, um de cada vez, e commit da parte A
- [ ] T017 [Gabriel] Migrar o Neon, criar o dono, cadastrar a equipe no preview, publicar e tirar `SENHA_EQUIPE`/`SENHA_DONO` do Vercel; conferir E1 a E8

## B. Visual novo

- [X] T018 Testes de contraste (`front/estilos/tema.test.ts`) e variáveis dos dois temas em `globals.css`, com o `@media print` claro (R13, R14)
- [X] T019 Testes e `front/estilos/tema.ts` + script anti-piscar em `app/layout.tsx` + `BotaoTema` (R12, V1)
- [X] T020 Testes e `Moldura` nova: menu lateral, barra do topo com título e menu do usuário (a busca continua na barra de cada página) (Trocar senha, Sair); no celular, a barra combinada com **Mais** (R15, R16, V3, V5)
- [X] T021 Componentes de `front/componentes/ui/` no estilo novo (botão, etiquetas, janela, filtros, estado)
- [X] T022 Páginas no estilo novo, uma por vez, sem perder função: Kanban, Cards (conferir a impressão, V2), ficha, Agenda, Ronda, Importar, Pessoas (R17, R18)
- [X] T023 Portões e commit da parte B
- [ ] T024 [Gabriel] Conferir V1 a V5 no celular (no sol) e no computador, e imprimir /cards no tema escuro

## C. Página Início

- [ ] T025 Testes e `back/dominio/inicio.ts` (`resumoInicio`): cartões, 12 semanas com zeros, semana de segunda a domingo em São Paulo, pavimentos, 5 mais antigas (R20 a R23, I3, I4)
- [ ] T026 Testes e `ServicoInicio` + rota `GET /api/inicio`: equipe sem agenda e sem Ronda, Notion fora do ar sem derrubar a resposta (R24)
- [ ] T027 Testes e `front/componentes/inicio/`: cartões com link, `GraficoSemanas` e `BarrasPavimento` em SVG com tabela para leitor de tela e "Sem dados no período", `MaisAntigas`; gráficos escondidos no celular (R21 a R25)
- [ ] T028 Início em `/` e Kanban em `/kanban`; corrigir os links internos; menu com Início primeiro (R19)
- [ ] T029 README, portões e commit da parte C
- [ ] T030 [Gabriel] Conferir I1 a I4 como dono e como equipe

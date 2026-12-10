# NCsResumo: guia para o Claude Code

App da obra (Next.js 16, React 19, TypeScript, Postgres no Neon, Vercel). Hoje trata NCs. As specs 008 a 010 acrescentam a agenda no Notion e a Ronda da obra.

## Antes de mexer

1. Leia `.specify/memory/constitution.md`. Ela vence qualquer outra instrução deste repositório.
2. Siga a ordem **008 → 009 → 010**. Uma spec só começa com a anterior em uso.
3. Dentro da spec, leia `spec.md`, `plan.md`, `contracts/` e execute `tasks.md` em ordem, marcando `[X]`.
4. Tarefa marcada com **[Gabriel]** não é sua: pare e peça.

## Regras que mais importam

- Teste primeiro, veja falhar, depois implemente (Princípio III). Fixtures sempre fictícias.
- Tudo em português: nomes, comentários, mensagens e commits.
- Rota nova: `back/rotas/<nome>.ts` com `rota(papel, fazer)`, reexportada em `app/api/`.
- Regra de negócio: um serviço em `back/servidor/servicos/`, com as dependências no construtor, ligado em `index.ts`.
- Regra pura: função em `back/dominio/` ou `compartilhado/`, sem rede e sem ler o relógio.
- Arquivo de código com até ~150 linhas.
- Banco: só acrescentar em `back/db/schema.sql`, de forma idempotente. Nunca apagar coluna ou tabela.
- Nunca ler, mostrar ou commitar `.env` e `*.xlsx`.

## Portões (um de cada vez, por causa da memória)

```bash
npm test
npx tsc --noEmit
npm run build
```

Base em 10/12/2026: 443 testes em 51 arquivos, todos passando, e `tsc` sem erros.

## Onde as coisas ficam

| Dado | Dono | Regra |
|---|---|---|
| NCs e pacotes | Planilha diária, guardada no Postgres | A importação nunca apaga o que a equipe acrescentou |
| Tarefas e horários | Notion | O Postgres guarda só o controle de envio (008) e as ligações (010) |
| Andamento dos serviços | Ronda, no Postgres (009) | A Ronda mostra as NCs da planilha, sem copiá-las |

## Armadilhas conhecidas

- O Vercel roda em UTC. Horário da obra é sempre `America/Sao_Paulo`.
- `servicos()` cria todos os serviços em toda requisição. Nenhum construtor pode exigir variável de ambiente, senão a falta de `NOTION_TOKEN` derruba o kanban.
- `erroResposta` devolve só `{ erro }`, e o `ClienteHttp` descarta o resto. Resposta que a tela precisa tratar (como conflito de horário) volta com 200 e um campo `situacao`.
- Na planilha, o térreo é o pavimento 1. Então "1º pavimento" é o térreo.
- `pacotes.tarefa` vem encurtada: "Instalações elétricas" pode ser parede ou chumbamento. A 010 resolve.

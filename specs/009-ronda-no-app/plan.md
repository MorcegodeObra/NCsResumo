# Plano 009: Ronda da obra dentro do app

**Data**: 2026-12-10 | **Spec**: [spec.md](spec.md) | **Contrato**: [api.md](contracts/api.md)

## Decisões

| Decisão | Motivo |
|---|---|
| Postgres (Neon) no lugar do Redis | O app já usa Postgres. Dá histórico, junta com as NCs na 010 e evita um segundo banco |
| Todas as células do catálogo gravadas | No site antigo, 260 nascem com FVS OK e o valor padrão **não fica no Redis**. Copiar só o Redis perderia essas 260 |
| Gravar um campo por vez | O site antigo grava a célula inteira, e o último toque apaga o do outro aparelho |
| Sem atualização a cada 20 s | Consultas constantes impedem o Neon de hibernar e gastam a cota |
| Reescrever em React | O HTML atual monta a tela inteira de uma vez e não atende os testes e o teclado que a constituição pede |

## Constitution Check

| Princípio | Situação |
|---|---|
| I Leitura local | Saem do navegador: bloco, pavimento, serviço, campo, valor e nome. Todos são necessários para gravar. |
| II IA do dono | Não usa IA. |
| III Test-First | `cadeia.ts` começa pelos testes C1 a C8. |
| IV Contratos fixos | Não muda. |
| V Planilha como fonte | **Emenda 1.8.0** (abaixo). |
| Acesso | `rota("dono", …)`. |

### Emenda 1.8.0 (MINOR), para o dono aprovar com `/speckit-constitution`

Acrescentar ao Princípio V, na lista do que o servidor guarda:

> (f) o andamento dos serviços na Ronda (Obra, FVS, Fiscalização e contador de não conformes por bloco, pavimento e serviço) e o histórico dessas mudanças. A importação da planilha MUST NOT alterar a Ronda.

## Estrutura

```text
back/db/schema.sql                        + ronda_celulas, ronda_eventos
compartilhado/obra/catalogo.ts            blocos, pavimentos, serviços e células (revisão de 11/12, 1.296 células)
back/dominio/ronda/catalogoAntigo.ts      catálogo do site antigo (referencia/catalogo.json), só para a migração
compartilhado/obra/cadeia.ts              antecessores e situação de cada célula (pura; recebe "hoje")
compartilhado/obra/tipos.ts
back/servidor/servicos/ServicoRonda.ts    listar, mudar
back/rotas/ronda.ts, rondaCelula.ts       + reexportações em app/api/ronda/
back/dominio/ronda/ler-redis.ts           valor antigo → célula (pura)
back/scripts/migrar-ronda.mjs             backup JSON → Postgres
front/lib/api/ApiRonda.ts
front/lib/ronda/exportar.ts
front/componentes/ronda/                  Ronda, GrupoCelulas, Celula, Liberados, FolhaRonda
app/ronda/page.tsx
```

O catálogo fica compacto: cada serviço diz os pavimentos em que existe, e os blocos são de 1 a 24. Um teste confere as 1.296 células do catálogo novo, e outro que o catálogo antigo é igual às 1.224 de `referencia/catalogo.json`.

Um grupo fechado não monta as suas células, porque são 1.296 linhas com 3 botões.

## Banco

```sql
-- (f) andamento dos serviços (specs/009)
CREATE TABLE IF NOT EXISTS ronda_celulas (
  bloco        smallint NOT NULL CHECK (bloco BETWEEN 1 AND 24),
  pavimento    text     NOT NULL,
  servico      text     NOT NULL,
  obra         smallint NOT NULL DEFAULT 0 CHECK (obra BETWEEN 0 AND 2),
  fvs          smallint NOT NULL DEFAULT 0 CHECK (fvs BETWEEN 0 AND 2),
  fiscalizacao smallint NOT NULL DEFAULT 0 CHECK (fiscalizacao BETWEEN 0 AND 2),
  nao_conformes smallint NOT NULL DEFAULT 0 CHECK (nao_conformes BETWEEN 0 AND 9),
  mudou_em     timestamptz,
  PRIMARY KEY (bloco, pavimento, servico)
);
CREATE TABLE IF NOT EXISTS ronda_eventos (
  id bigserial PRIMARY KEY,
  bloco smallint NOT NULL, pavimento text NOT NULL, servico text NOT NULL,
  campo text NOT NULL, antes smallint NOT NULL, depois smallint NOT NULL,
  autor text NOT NULL, em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ronda_eventos_celula ON ronda_eventos (bloco, pavimento, servico, id DESC);
```

`servico` guarda o nome do catálogo, igual ao do site antigo.

## Formato do Redis

Hash `ronda-palm-coast`, com a chave `Bloco 1|2º pav.|Nome do serviço`.

| Valor | Significado |
|---|---|
| `210` | Formato antigo: Obra 2, FVS 1, Fiscalização 0 |
| `2202\|19999` | Formato novo: Obra 2, FVS 2, Fiscalização 0, 2 não conformes, mudou no dia 19999 (dias desde 01/01/1970) |
| chave ausente | Valor padrão: `0`, FVS **1 se o 4º campo da célula no catálogo é 0**, Fiscalização `0` |

O dia vira `mudou_em` ao meio-dia de São Paulo. Sem dia, fica nulo.

O roteiro lê o backup no catálogo antigo (com o FVS padrão dele) e converte para o novo: cada serviço novo herda de um antigo (`ORIGEM` em `ler-redis.ts`); Radier e Laje herdam a concretagem.

## Roteiro da virada

1. **[Gabriel]** Abrir o site antigo em cada aparelho que o usa e esperar a sincronização, porque há cópia local.
2. **[Gabriel]** Exportar o Excel do site antigo.
3. **[Gabriel]** Baixar o backup. O comando pede a senha sem mostrá-la: `read -rs SENHA && curl -fsS -H "x-senha: $SENHA" https://SEU-SITE/api/estado -o ronda-backup.json; unset SENHA`
4. `node --env-file=.env back/scripts/migrar-ronda.mjs ronda-backup.json` só simula e mostra: células lidas, padrões aplicados e chaves desconhecidas.
5. Com `--gravar`, grava tudo em uma transação. Recusa se houver chave desconhecida ou se `ronda_eventos` já tiver registro, para não apagar uso real.
6. **[Gabriel]** Conferir o C9 e parar de marcar no site antigo.

`ronda-backup.json` entra no `.gitignore`.

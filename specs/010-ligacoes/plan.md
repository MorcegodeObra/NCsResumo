# Plano 010: ligar agenda, Ronda e NCs

**Data**: 2026-12-10 | **Spec**: [spec.md](spec.md) | **Contrato**: [mapa-servicos.md](contracts/mapa-servicos.md)

## Resumo

A ligação é **calculada na leitura**, e não copiada: corrigir o mapa corrige tudo. O banco ganha só o nome completo da tarefa, a data de abertura de cada NC e a ligação entre a tarefa do Notion e a célula ou os pacotes.

## Constitution Check

| Princípio | Situação |
|---|---|
| I Leitura local | **Dois campos novos saem do navegador: o nome completo da tarefa** (até 300 caracteres), necessário porque o nome curto junta serviços diferentes, e **a data da primeira inspeção de cada NC**. Nenhum tem nome de pessoa, empresa nem CNPJ. |
| II IA do dono | Não usa IA. |
| III Test-First | O mapa começa pelos testes do contrato, com nomes de tarefa fictícios no mesmo formato. |
| IV Contratos fixos | A entrada continua com as 29 colunas; `Tarefa` já era lida. O CSV não muda. |
| V Planilha como fonte | **Emenda 1.9.0**, aplicada em 11/12/2026. |

### Emenda 1.9.0 (MINOR), aprovada e aplicada em 11/12/2026

> No Princípio V, (a) passa a incluir o nome completo da tarefa do pacote e a data da primeira inspeção de cada NC (data de abertura). Acrescentar: (g) a ligação entre uma tarefa da agenda e a célula da Ronda ou os pacotes que ela atende. A ligação entre pacote e célula MUST ser calculada na leitura e MUST NOT mudar a situação da NC nem a da Ronda.

## Banco

```sql
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS tarefa_completa text NOT NULL DEFAULT '';
ALTER TABLE ncs     ADD COLUMN IF NOT EXISTS aberta_em date;   -- primeira inspeção; a importação só troca por uma mais antiga

-- (g) o que cada tarefa da agenda atende (specs/010)
CREATE TABLE IF NOT EXISTS agenda_ligacoes (
  pagina_id    text PRIMARY KEY,
  bloco        smallint,
  pavimento    text,
  servico      text,              -- vazio quando atende vários pacotes
  codigos      text[] NOT NULL DEFAULT '{}',
  encerrada_em timestamptz        -- concluída ou cancelada
);
```

## Estrutura

```text
compartilhado/obra/mapa.ts                 pacote → célula (pura)
front/planilha/importar.ts                 + tarefaCompleta na carga
back/servidor/validar.ts                   + tarefaCompleta (300), opcional
back/servidor/servicos/ServicoImportacao.ts + tarefa_completa no INSERT e no UPDATE
back/servidor/pacotes/LeituraPacotes.ts    + celula na PacoteVisao
back/dominio/sugestoes.ts                  pacotes + células + ligações → sugestões (pura)
back/servidor/servicos/ServicoSugestoes.ts + rota GET /api/agenda/sugestoes (dono)
back/servidor/servicos/ServicoAgenda.ts    grava e encerra a ligação
front/componentes/agenda/Sugestoes.tsx
front/componentes/ronda/Celula.tsx         selo de NC e Agendar
front/componentes/ficha/AcoesFicha.tsx     Agendar
```

## Contratos que mudam

- `CargaImportacao.pacotes[].tarefaCompleta?: string`. Opcional, para uma aba aberta antes do deploy continuar importando. Quando falta, a importação mantém o valor que já estava gravado.
- `CargaImportacao.ncs[].abertaEm?: string` (aaaa-mm-dd), opcional pelo mesmo motivo. `PacoteVisao.abertoEm: string | null`, a menor das NCs visíveis.
- `PacoteVisao.celula: { bloco: number; pavimento: string; servico: string } | null`.
- `POST /api/agenda` aceita `ligacao?: { bloco?, pavimento?, servico?, codigos?: string[] }`, validada no catálogo e nos pacotes existentes.
- `PATCH /api/agenda/:pagina` com `concluir` aceita `fvs?: 1 | 2`, só se a ligação tem célula, e exige `autor`.
- `GET /api/agenda/sugestoes` → `{ ncs: Sugestao[], fvs: Sugestao[] }`, com `Sugestao = { texto, prazo: string | null, ligacao }`.

Ao concluir com FVS, o Notion é gravado primeiro. Se a Ronda falhar depois, a tarefa continua concluída e a tela avisa para marcar a Ronda à mão.

Ao listar a agenda, uma ligação cuja página veio concluída, ou que não veio por estar cancelada, é encerrada. A consulta por ids em aberto usa `GET /v1/pages/{id}`, no máximo 10 por vez.

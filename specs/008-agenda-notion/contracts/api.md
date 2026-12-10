# Contrato da API: agenda (008)

Todas as rotas exigem o dono: 401 sem sessão e 403 para a equipe.

```ts
type BaseAgenda = "fiscalizacoes" | "administrativas";
type StatusTarefa = "A fazer" | "Agendada" | "Em andamento" | "Com ressalvas" | "Concluída" | "Cancelada";
interface Tarefa {
  pagina: string;            // id da página no Notion
  base: BaseAgenda;
  titulo: string;
  status: StatusTarefa;      // vazio no Notion → "Agendada"
  inicio: string | null;     // ISO com deslocamento, ex.: 2026-12-10T15:15:00-03:00
  fim: string | null;
  duracao: number | null;    // minutos
  tempoReal: number | null;
  url: string;
}
```

## GET /api/agenda?de=aaaa-mm-dd&ate=aaaa-mm-dd

200 `{ tarefas: Tarefa[] }`, por início. Intervalo de até 31 dias; senão, 400. Canceladas não vêm.

## POST /api/agenda

Corpo `{ id: uuid, texto: string (1 a 300), inicio?: string, duracao?: number, base?: BaseAgenda, confirmarConflito?: boolean }`.
`inicio`, `duracao` e `base` vêm do **Alterar** e vencem o que foi entendido.

200, com uma destas situações:

| `situacao` | Campos | Gravou? |
|---|---|---|
| `criada` | `tarefa` | Sim |
| `conflito` | `proposta`, `com: Tarefa[]` | Não |
| `fora_da_jornada` | `proposta` | Não |
| `dividir` | `duracao` | Não |
| `sem_espaco` | | Não |

`proposta` = `{ titulo, base, inicio, fim, duracao }`. Com `confirmarConflito: true`, grava mesmo em conflito ou fora da jornada.

## PATCH /api/agenda/:pagina

| Corpo | Efeito |
|---|---|
| `{ acao: "confirmar" }` | Status Agendada |
| `{ acao: "mover", inicio, duracao, confirmarConflito? }` | Nova data e duração; mesmas situações do POST, com `movida` no lugar de `criada` |
| `{ acao: "cancelar" }` | Status Cancelada, tira a data e anota em Observações |
| `{ acao: "concluir", tempoReal, resultado? }` | Conclui; `resultado` é obrigatório em fiscalização |

200 `{ tarefa }` (ou a situação, no mover). 404 se a página não existe **ou não é de uma das duas bases**. 400 se o corpo é inválido.

## Erros do Notion

| Caso | Resposta |
|---|---|
| `NOTION_TOKEN` ausente, ou 401/403 do Notion | 503 "A agenda não está ligada ao Notion." |
| Base ou campo não encontrado | 503 com o nome do campo que falta |
| 429, 5xx ou demora acima de 10 s | 503 "O Notion não respondeu. Tente de novo." |

Leitura com 429 é repetida uma vez, depois do `Retry-After` (até 3 s). Criação não é repetida sozinha.

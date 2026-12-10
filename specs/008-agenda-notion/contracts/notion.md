# Contrato com o Notion (008)

## Bases

| | fiscalizacoes | administrativas |
|---|---|---|
| `data_source_id` | `56a26458-08ca-4137-82ea-de682bab959a` | `ff99e637-667f-4ab3-a39e-7d0160905cd7` |
| Título | `Fiscalização` | `Atividade` |
| Data | `Realizado em` | `Agendamento` |
| Status (select) | `Status` | `Status` |
| Duração (número) | `Duração estimada (min)` | `Duração estimada (min)` |
| Tempo real (número) | `Tempo real (min)` | `Tempo real (min)` |
| Observações (texto) | `Observações` | `Observações` |
| Resultado (select) | `Resultado` | não tem |
| Opções de status | A fazer, Agendada, Com ressalvas, Concluída, Cancelada | A fazer, Agendada, Em andamento, Concluída, Cancelada |

Nenhuma mudança é necessária no Notion. Resultado "Com ressalvas" grava o status "Com ressalvas"; os outros gravam "Concluída".

## Chamadas

Cabeçalhos: `Authorization: Bearer $NOTION_TOKEN`, `Notion-Version: 2026-03-11`, `Content-Type: application/json`.

| Uso | Chamada |
|---|---|
| Listar | `POST /v1/data_sources/{id}/query?filter_properties[]=…` |
| Criar | `POST /v1/pages` com `parent: { type: "data_source_id", data_source_id }` |
| Ler e conferir a base | `GET /v1/pages/{id}` |
| Mudar | `PATCH /v1/pages/{id}` |

- Envie sempre `filter_properties`: a versão `2026-12-01` devolve só o título sem ele.
- Filtre a data com `on_or_after` e `on_or_before`, e siga `next_cursor` até o fim.
- O limite médio é de 3 requisições por segundo.

## Datas

```json
{ "Realizado em": { "date": { "start": "2026-12-10T15:15:00-03:00", "end": "2026-12-10T16:30:00-03:00" } } }
```

Na leitura, aceite qualquer deslocamento, inclusive `Z`. Data sem hora não ocupa a agenda.

## Ligar o site ao Notion [Gabriel]

1. No portal de desenvolvedores do Notion, crie uma conexão interna **App Obra**, com ler, inserir e atualizar conteúdo.
2. Dê a ela acesso à página **Acompanhamento de obra e fiscalizações**, que contém as bases.
3. Coloque o token em `NOTION_TOKEN`, no `.env` e no Vercel. Nunca no chat nem no Git.

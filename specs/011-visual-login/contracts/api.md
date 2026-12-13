# Contrato da API 011

Erros continuam como `{ erro }`. Na tabela, "dono" quer dizer que a rota exige o papel de dono e "todos" quer dizer qualquer pessoa com sessão.

| Rota | Quem | Corpo | Resposta |
|---|---|---|---|
| `POST /api/sessao` | aberta | `{ email, senha }` | 200 `{ nome, papel }` + cookie; 401 "E-mail ou senha incorretos."; 429 "Muitas tentativas. Espere alguns minutos." |
| `GET /api/sessao` | todos | | `{ nome, papel }` |
| `DELETE /api/sessao` | aberta | | `{ ok: true }` e apaga o cookie |
| `PUT /api/sessao/senha` | todos | `{ atual, nova }` | `{ ok: true }` + cookie novo; 400 se a senha atual estiver errada ou a nova for curta |
| `GET /api/pessoas` | dono | | `{ pessoas: { id, nome, email, papel, ativa }[] }`, nunca o hash |
| `POST /api/pessoas` | dono | `{ nome, email, papel, senha }` | `{ pessoa }`; 409 "Já existe alguém com esse e-mail." |
| `PATCH /api/pessoas/:id` | dono | `{ nome?, papel?, ativa?, senha? }` | `{ pessoa }`; 400 "Você não pode desativar a si mesmo nem deixar de ser dono." |
| `GET /api/inicio` | todos | | ver abaixo |

## Autoria
Todas as rotas que hoje leem `autor` do corpo passam a usar `quem.nome` e ignoram o campo: marcações, ajustes, categoria, importação, Ronda e agenda. `AUTOR_DONO` sai das ações do dono e também passa a usar `quem.nome`.

## `GET /api/inicio`
```ts
{
  cartoes: { abertas: number; urgentes: number; concluidasSemana: number;
             tarefasHoje?: { total: number; pendentes: number } };      // só o dono
  semanas: { inicio: string /* aaaa-mm-dd, segunda */; abertas: number; concluidas: number }[]; // 12, da mais antiga para a mais nova
  pavimentos?: { pavimento: string; concluidas: number; total: number }[]; // só o dono; células "Concluído" da Ronda
  antigas: { codigo: string; local: string; dias: number }[];            // até 5 cards, pela NC mais antiga
}
```
- `abertas`: NCs visíveis em Aberto ou Corrigido. `urgentes`: as que estão em cards `urgente`. Arquivadas não contam.
- `concluidasSemana`: as concluídas de segunda-feira 00:00 até agora, no horário de São Paulo (mesma regra de [research.md](../research.md)).
- Se o Notion falhar, a resposta sai sem `tarefasHoje` e o cartão mostra "Agenda indisponível". O Início não cai por causa disso.

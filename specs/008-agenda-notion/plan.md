# Plano 008: agenda diária no Notion

**Data**: 2026-12-10 | **Spec**: [spec.md](spec.md) | **Contratos**: [api.md](contracts/api.md) · [notion.md](contracts/notion.md)

## Resumo

As tarefas ficam só no Notion. O servidor lê as duas bases, calcula o horário com funções puras e grava pela API. O Postgres guarda apenas o identificador de cada lançamento, para não duplicar.

## Constitution Check

| Princípio | Situação |
|---|---|
| I Leitura local | Saem do navegador: texto ditado, identificador do lançamento, e as mudanças da tarefa (horário, duração, resultado). Todos são necessários para gravar. O servidor manda ao Notion o título, a data, a duração, o status, o resultado e a observação do cancelamento. |
| II IA do dono | Não usa IA. |
| III Test-First | Testes de A1 a A7 antes do código; o Notion é simulado nos testes. |
| IV Contratos fixos | Não muda a planilha nem o CSV. |
| V Planilha como fonte | **Emenda 1.7.0** (abaixo), porque guarda um dado novo. |
| Acesso | Todas as rotas com `rota("dono", …)`. |

### Emenda 1.7.0 (MINOR), para o dono aprovar com `/speckit-constitution`

Acrescentar ao Princípio V, na lista do que o servidor guarda:

> (e) o controle de envio da agenda: o identificador de cada lançamento, o título e o horário propostos e a página criada no Notion. As tarefas em si ficam só no Notion, que é a fonte da verdade da agenda.

E às Restrições Técnicas:

> **Agenda**: só o dono lê e grava. O site MUST NOT apagar página do Notion e MUST recusar mudança em página que não seja das duas bases da agenda.

## Estrutura

```text
back/db/schema.sql                         + agenda_lancamentos
back/dominio/agenda/tempos.ts              tabela de tempos padrão e jornada
back/dominio/agenda/interpretar.ts         texto + hoje → tarefa entendida
back/dominio/agenda/encaixar.ts            duração + ocupados + agora → horário
back/dominio/agenda/fuso.ts                conversão de e para America/Sao_Paulo
back/servidor/agenda/RepositorioAgenda.ts  interface (listar, criar, mudar, procurar)
back/servidor/agenda/AgendaNotion.ts       implementação com fetch, sem dependência nova
back/servidor/agenda/propriedades.ts       conversão das propriedades do Notion
back/servidor/servicos/ServicoAgenda.ts    recebe Banco e RepositorioAgenda
back/rotas/agenda.ts, agendaTarefa.ts      rotas do dono
app/api/agenda/route.ts, app/api/agenda/[pagina]/route.ts
compartilhado/agenda/tipos.ts              Tarefa, BaseAgenda, RespostaLancar
front/lib/api/ApiAgenda.ts
front/componentes/agenda/                  Agenda, Lancar, Hoje, Planejar, CartaoTarefa
front/componentes/Moldura.tsx              menu novo e Mais
app/agenda/page.tsx, app/manifest.ts
```

## Banco

```sql
-- (e) controle de envio da agenda; as tarefas ficam no Notion (specs/008)
CREATE TABLE IF NOT EXISTS agenda_lancamentos (
  id        uuid PRIMARY KEY,
  titulo    text NOT NULL,
  base      text NOT NULL CHECK (base IN ('fiscalizacoes', 'administrativas')),
  inicio    timestamptz NOT NULL,
  fim       timestamptz NOT NULL,
  pagina_id text,
  em        timestamptz NOT NULL DEFAULT now()
);
```

Fluxo do lançamento:

1. Se o `id` já tem `pagina_id`, devolve essa tarefa.
2. Se o `id` existe sem `pagina_id`, procura no Notion uma página com o mesmo título e início. Achou: grava o `pagina_id` e devolve. Não achou: recria a proposta.
3. Senão, lê a agenda, encaixa, insere a linha, cria a página e grava o `pagina_id`.

Dois pedidos simultâneos são serializados com `pg_advisory_lock`, que precisa da mesma conexão: use `Transacao`/`banco.transacao` com `pg_advisory_xact_lock(4242_0002)`. O tempo limite do Notion dentro dela é de 10 segundos. Para a linha sobreviver a uma falha do Notion, o passo de inserir é gravado numa transação própria, antes da chamada.

## Encaixe

```text
encaixar(duração, ocupados, aPartirDe, jornada):
  duração > 9 h → "dividir"
  para cada dia útil desde aPartirDe, até 30 dias:
    início = maior(8h, aPartirDe), arredondado para cima em 15 min
    se duração > 4 h:
      se início > 8h → próximo dia
      bloqueios = ocupados;  candidatos = [8h]
    senão:
      bloqueios = ocupados + almoço, unidos quando se sobrepõem
      candidatos = início e o fim de cada bloqueio depois do início
    devolve o primeiro candidato que termina até 17h e não cruza bloqueio
  → "sem_espaco"
```

## Interpretação

1. Retira dia ("hoje", "amanhã", "segunda", "14/12"), hora ("às 14h", "14:30", "9 e meia") e duração ("2 horas", "40 min", "uma hora e meia"). Dia da semana é sempre o próximo; se for o de hoje, é hoje.
2. Compara sem acento e em minúsculas, do mais específico ao mais geral: medição; NC; treinamento; reunião/alinhamento; organizar; montar/fazer ficha; marcação de alvenaria; medidas/esquadro/prumo; fiscalização/completa + alvenaria; graute; chumbamento; laje; concretagem; elétrica/hidráulica/gás; alvenaria.
3. Sem correspondência: 60 minutos, Atividades administrativas.

Cuidado: "2º" e "2 pav" são pavimento, e não duração. Os testes usam títulos no formato real: "Chumbamento B2 2°/B3 3°", "Elétricas NCs bloco 14 térreo/2°", "Grauteamento hidraulica bloco 7 2,3 pav".

## Composição

`AgendaNotion` lê `NOTION_TOKEN` só quando é chamada. `servicos()` passa a receber um segundo parâmetro opcional, `agenda: RepositorioAgenda = new AgendaNotion()`, usado nos testes para simular o Notion.

# Contrato: da planilha para a célula da Ronda (010)

Refeito em 11/12/2026 para o catálogo novo da 009 (Radier, Laje, Alvenaria, Elétrica na alvenaria, Chumbamento de caixas e quadros, Graute, Gás, Hidrossanitário, Shaft, Reboco interno e externo, Cerâmica, Textura da fachada).

Entradas: `tarefa_completa`, bloco (`Etapa`) e pavimento (`Local`) do pacote, já com a edição da equipe (R3). Compare sem acento, em minúsculas e com espaços simples. A célula só vale se existir no catálogo (`noCatalogo`).

## Bloco

`Bloco N`, com N de 1 a 24. Qualquer outro valor ("Fundação reservatório 2") → sem ligação.

## Pavimento

| Texto contém | Pavimento da Ronda |
|---|---|
| começa com `radier` | Radier |
| `terreo`, ou `1º pav` | Térreo (na planilha, o térreo é o pavimento 1) |
| `cobertura` | Cobertura |
| `2`, `3` ou `4`, seguido de `º` e `pav` | 2º pav., 3º pav. ou 4º pav. |
| outro ("Bloco 16 - 16", "Eletrodutos para parede - 2") | sem ligação |

O banco já guarda "TÉRREO" e "3º PAV." (função `pavimento()`), e as regras servem para os dois formatos.

## Serviço (a primeira regra que bater)

| # | A tarefa contém | Serviço da Ronda |
|---|---|---|
| 1 | `obras especiais` | sem ligação |
| 2 | `graute` | Graute |
| 3 | `execucao de alvenaria`, ou `impermeabilizacao` e `polimerica` | Alvenaria |
| 4 | `radier`, `eletricas no piso` ou `no piso terreo` | Radier, **no pavimento Radier**, qualquer que seja o `Local` |
| 5 | `pre laje`, `tubulacao na laje`, `industrializacao de laje` ou `escada` | Laje |
| 6 | `tubulacoes de paredes` | Elétrica na alvenaria |
| 7 | `chumbamento` | Chumbamento de caixas e quadros |
| 8 | a palavra `gas` | Gás |
| 9 | `ramal`, `ramais` ou `prumada`, junto de `esgoto`, `hidraul`, `agua` ou `pluvial` | Hidrossanitário |
| | nenhuma | sem ligação |

A 2 vem antes da 3 porque o nome do graute também traz "alvenaria". A 4 vem antes da 9 porque o esgoto do piso é do radier.

## Sem ligação, por decisão

- Fundação, obras especiais e tudo o que não bate numa regra.
- Serviço fora dos pavimentos do catálogo (ex.: Elétrica na alvenaria na Cobertura): `noCatalogo` recusa.

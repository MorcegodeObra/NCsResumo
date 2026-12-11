# Contrato: da planilha para a célula da Ronda (010)

> **Atenção (11/12/2026):** a 009 revisou o catálogo da Ronda (Radier, Laje, Alvenaria, Elétrica na alvenaria, Chumbamento, Graute, Gás, Hidrossanitário, Shaft, Reboco interno e externo, Cerâmica, Textura da fachada). Os nomes de serviço abaixo são os do catálogo antigo: refazer esta tabela antes de começar a 010.

Entradas: `tarefa_completa`, bloco (`Etapa`) e pavimento (`Local`) do pacote. Compare sem acento, em minúsculas e com espaços simples. A célula só vale se existir no catálogo.

## Bloco

`Bloco N`, com N de 1 a 24. Qualquer outro valor ("Fundação reservatório 2") → sem ligação.

## Pavimento

| Texto contém | Pavimento da Ronda |
|---|---|
| `terreo`, ou `1º pav` | Térreo |
| começa com `radier` | Radier |
| `cobertura` | Cobertura |
| `2`, `3` ou `4`, seguido de `º` e `pav` | 2º pav., 3º pav. ou 4º pav. |
| outro ("Bloco 16 - 16", "Eletrodutos para parede - 2") | sem ligação |

O banco já guarda "TÉRREO" e "3º PAV." (função `pavimento()`), e as regras servem para os dois formatos.

## Serviço (a primeira regra que bater)

| # | A tarefa contém | Serviço da Ronda |
|---|---|---|
| 1 | `obras especiais` | sem ligação |
| 2 | `graute` | Execução de grauteamento da alvenaria - 15cm **térreo** (no Térreo) ou **pavto tipo** (nos outros) |
| 3 | `execucao de alvenaria` | Execução de alvenaria - 15cm **térreo** ou **pavto tipo** |
| 4 | `concretagem de radier` | Concretagem de radier |
| 5 | `concretagem de pre laje` | Concretagem de pre laje 2° pavto tipo a/d e pavimento tipo a |
| 6 | `tela soldada` e depois `pre laje` | Corte e dobra de tela soldada - pre laje 2 pavimento |
| 7 | `tela soldada` e depois `radier` | Corte e dobra de tela soldada radier |
| 8 | `desmontagem de formas` e `radier` | Desmontagem de formas de madeira radier |
| 9 | `montagem de formas` e `radier` | Montagem de formas de madeira radier |
| 10 | `industrializacao de laje` | Industrialização de laje pré moldada (produção, transporte e montagem) |
| 11 | `industrializacao de escada` | Industrialização de escada pré moldada |
| 12 | `forma, producao` e `escada` | Forma, produção e transporte de escada pré moldada |
| 13 | `pre laje com armadura negativa` | Pré laje com armadura negativa |
| 14 | `tubulacao na laje` | Elétrica - tubulação na laje |
| 15 | `tubulacoes de paredes` | Instalações elétricas - tubulações de paredes (apartamentos) |
| 16 | `chumbamento` | Instalações elétricas - chumbamento de caixas de passagem e quadros |
| 17 | `eletricas no piso` | Instalações elétricas no piso térreo |
| 18 | `impermeabilizacao` e `polimerica` | Execução de impermeabilização com argamassa polimérica fiada de assentamento térreo |
| 19 | `no piso terreo` | Instalações de esgoto/pluvial/água no piso térreo |
| | nenhuma | sem ligação |

A regra 8 vem antes da 9 porque "desmontagem" contém "montagem". A 2 vem antes da 3 porque o nome do graute também traz "alvenaria".

## Sem ligação, por decisão

- Chumbamento no 3º e no 4º pavimento: a Ronda só tem no térreo e no 2º.
- Tela soldada da pré-laje no 2º: a Ronda só tem do 3º para cima.
- Ramais e prumadas de hidráulica e esgoto: a Ronda não tem.

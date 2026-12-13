# Contrato do tema 011

- `<html data-tema="escuro|claro">`. Sem o atributo, vale o escuro.
- A escolha fica guardada em `localStorage["nc-tema"]` (`escuro` ou `claro`).
- Os componentes usam só variáveis, nunca a cor escrita direto:

| Variável | Uso |
|---|---|
| `--fundo`, `--superficie`, `--superficie-2`, `--borda` | página, cartões, campos e linhas |
| `--texto`, `--texto-2` | texto principal e secundário |
| `--acento`, `--acento-texto` | página atual, botão de destaque, foco |
| `--ok`, `--alerta`, `--perigo`, `--info` | verde/amarelo/vermelho/azul com significado (agenda, urgência, situação) |
| `--ronda-*` | estados da Ronda (os nomes atuais, um par por tema) |

- **Teste de contraste** (`front/estilos/tema.test.ts`): calcula a razão WCAG de cada par texto/fundo nos dois temas. Os pares `--texto`/`--fundo`, `--texto-2`/`--superficie`, `--acento-texto`/`--acento` e cada cor com significado sobre `--superficie` precisam dar ≥ 4,5.
- **Impressão**: `@media print` fixa as cores claras de hoje, seja qual for o tema.

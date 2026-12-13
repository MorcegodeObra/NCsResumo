# Pesquisa 011

## Hash da senha
- **Decisão**: `scrypt` do `node:crypto` (N=16384, r=8, p=1, 64 bytes, sal aleatório de 16 bytes), gravado como `scrypt$16384$sal$hash`, e conferência com `timingSafeEqual`.
- **Por quê**: já vem no Node, sem dependência nova, e é resistente a GPU. Os parâmetros ficam no próprio texto, então dá para subir o custo depois sem quebrar os hashes antigos.
- **Alternativas**: bcrypt/argon2 (dependência nativa, problema no Vercel) e PBKDF2 (mais fraco por custo).

## Não revelar se o e-mail existe
- **Decisão**: e-mail inexistente ou pessoa desativada → o hash é conferido contra um hash falso fixo, com o mesmo custo, e a resposta é a mesma 401 "E-mail ou senha incorretos.".
- **Bloqueio**: antes de conferir, conta as tentativas do e-mail nos últimos 15 minutos. Com 5 ou mais, responde 429 "Muitas tentativas. Espere alguns minutos." e não confere a senha. A tentativa é contada para qualquer e-mail, exista ou não, para não vazar por aí.

## Sessão e R9
- **Decisão**: o cookie é `id.versao.exp.assinatura` (HMAC com `SEGREDO_SESSAO`). `exigirPessoa` valida a assinatura e a validade e depois lê `pessoas` por id. Recusa se a pessoa não existe, está desativada ou tem outra `versao_sessao`. O papel vem do banco, e não do cookie.
- **Alternativa**: guardar o papel no cookie e conferir só a assinatura. Seria mais rápido, mas a pessoa desativada continuaria entrando por até 12 h, o que contraria R9.
- Os cookies antigos (`equipe.exp.sig`) têm 3 partes e caem sozinhos, porque o formato novo tem 4.

## Primeiro dono
- **Decisão**: `back/scripts/criar-dono.mjs`, no mesmo molde do `migrar.mjs`. Ele lê `DATABASE_URL` do ambiente e pergunta nome, e-mail e senha (sem eco da senha). Importa `senha.ts` com extensão, como o `migrar-ronda.mjs` faz. Com `--trocar-senha`, redefine a senha de um dono que já existe.

## Tema sem piscar
- **Decisão**: `<script>` inline no `<head>` que lê `localStorage["nc-tema"]` e põe `data-tema` no `<html>` antes da primeira pintura, com `suppressHydrationWarning` no `<html>`. Sem escolha salva, vale o escuro (o padrão do CSS).
- **Impressão**: `@media print { :root, [data-tema] { …cores claras de hoje… } }`, de modo que /cards sai igual nos dois temas.

## Cores (Figma "Sales Management Dashboard")
- Escuro: fundo `#171821`, superfície `#21222d`, borda `#2b2b36`, texto `#ffffff`, texto secundário `#a0a0ae`, acento `#a9dfd8`, com amarelo `#fcb859`, rosa `#f2c8ed` e azul `#20aef3`.
- Claro: fundo `#f4f6fa`, superfície `#ffffff`, texto `#1b1c24`, e o acento escurecido para `#2a7f76`, para ter 4,5:1 sobre o branco.
- As cores com significado (urgência, situação, Ronda, verde/vermelho da agenda) ganham uma variável por tema. Os pares são conferidos por um teste de contraste ([contracts/tema.md](contracts/tema.md)).

## "Concluídas por semana"
- **Decisão**: conta eventos `nc_situacao_mudou` com `detalhe.depois = 'concluida'`, mais um por NC do pacote em `pacote_saiu` e em `pacote_concluido`. A semana é a do evento, de segunda a domingo, em `America/Sao_Paulo`. "Abertas por semana" usa `coalesce(aberta_em, criada_em)`.
- `shortcut:` uma NC concluída pelo dono que a planilha depois também conclui conta duas vezes. Se o número incomodar, passar a contar NCs distintas.

## Gráficos
- **Decisão**: SVG feito à mão, com `viewBox` e escala linear simples (`escala.ts`, pura e testada). Cada ponto tem um `<title>` e é focável. Abaixo do gráfico vai uma `<table class="escondido">` com os números, para o leitor de tela (R25).
- **Alternativa**: Recharts ou Chart.js. Seriam 100 kB ou mais para dois gráficos simples.

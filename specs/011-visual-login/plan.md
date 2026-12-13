# Plano 011: login por e-mail, visual novo e página Início

**Data**: 2026-12-13 | **Spec**: [spec.md](spec.md) | **Contratos**: [api.md](contracts/api.md), [tema.md](contracts/tema.md) | **Pesquisa**: [research.md](research.md)

## Resumo

- **A. Login**: uma tabela `pessoas` substitui as duas senhas do `.env`. O cookie passa a levar o id da pessoa e a versão da sessão, e `rota()` confere a pessoa no banco a cada pedido (R9). A autoria sai de `quem.nome`, e o campo `autor` do corpo é ignorado (R11).
- **B. Visual**: tudo vira variável de CSS em `globals.css`, com `[data-tema="claro"]` sobrescrevendo o escuro. Um script curto no `<head>` aplica o tema antes de pintar a tela, e `@media print` volta para as cores claras de hoje. Os componentes continuam os mesmos e só a moldura muda de estrutura.
- **C. Início**: `GET /api/inicio` devolve números já prontos, calculados por uma função pura. Os gráficos são SVG desenhados pelo próprio app.

Não entra nenhuma dependência nova.

## Constitution Check

| Princípio | Situação |
|---|---|
| I Leitura local | Nada muda no que sai do navegador junto com a planilha. A importação deixa de enviar `autor`. |
| II IA do dono | Não usa IA. |
| III Test-First | Hash, bloqueio, sessão, `resumoInicio` e as escalas dos gráficos começam pelo teste. As fixtures usam pessoas e e-mails fictícios (`ana@exemplo.test`). |
| IV Contratos fixos | A planilha e o CSV não mudam. |
| V Planilha como fonte | **Emenda 1.10.0**, aplicada em 13/12/2026: item (h), com o cadastro e as tentativas. Acesso: login individual, com a autoria vindo da sessão. |
| Segurança | A senha é guardada com scrypt e sal. O login não revela se o e-mail existe (o hash falso tem o mesmo custo) e bloqueia depois de 5 erros em 15 minutos. O cookie continua HttpOnly, Secure, SameSite=Lax e assinado com `SEGREDO_SESSAO`. |

## Banco (só acrescenta)

```sql
-- (h) quem entra no site (specs/011)
CREATE TABLE IF NOT EXISTS pessoas (
  id            bigserial PRIMARY KEY,
  nome          text NOT NULL,
  email         text NOT NULL,                 -- guardado em minúsculas
  papel         text NOT NULL CHECK (papel IN ('equipe', 'dono')),
  ativa         boolean NOT NULL DEFAULT true,
  senha_hash    text NOT NULL,                 -- "scrypt$N$sal$hash", base64url
  versao_sessao integer NOT NULL DEFAULT 1,    -- sobe ao desativar ou trocar a senha
  criada_em     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS pessoas_email ON pessoas (email);

CREATE TABLE IF NOT EXISTS login_tentativas (
  email text NOT NULL,
  em    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_tentativas_email ON login_tentativas (email, em);
```

As tentativas erradas são gravadas uma por linha. Um login certo apaga as do e-mail, e cada login apaga as que passaram de 1 dia. Detalhes em [data-model.md](data-model.md).

## Estrutura

```text
A. Login
back/dominio/senha.ts                       gerarHash / conferir (scrypt, pura e sem relógio)
back/dominio/bloqueio.ts                    bloqueado(tentativas, agora) (pura)
back/servidor/sessao.ts                     cookie "id.versao.exp.assinatura"; fim de SENHA_EQUIPE/SENHA_DONO
back/servidor/rota.ts                       exigirPessoa (async) → Pedido.quem { id, nome, papel }
back/servidor/servicos/ServicoPessoas.ts    entrar, listar, cadastrar, mudar, trocarSenha (ligado em index.ts)
back/rotas/sessao.ts                        POST { email, senha }; GET → { nome, papel }; DELETE
back/rotas/pessoas.ts, pessoa.ts, senha.ts  tela Pessoas (dono) e Trocar senha (todos)
back/rotas/*.ts                             autor(b?.autor) → quem.nome; AUTOR_DONO → quem.nome
back/scripts/criar-dono.mjs                 npm run pessoas:criar-dono
front/componentes/Entrar.tsx                e-mail + senha
front/componentes/Pessoas.tsx + app/pessoas/page.tsx
front/lib/nome.ts                           apagado; as chamadas da api deixam de mandar autor

B. Visual
front/estilos/globals.css                   variáveis dos dois temas, componentes no estilo novo, print claro
front/estilos/tema.ts                       lerTema / guardarTema + script anti-piscar (app/layout.tsx)
front/componentes/Moldura.tsx               menu lateral, barra do topo, menu do usuário
front/componentes/moldura/MenuUsuario.tsx   Trocar senha e Sair
front/componentes/moldura/BotaoTema.tsx

C. Início
back/dominio/inicio.ts                      resumoInicio(dados, hoje) → cartões, semanas, pavimentos, antigas (pura)
back/servidor/servicos/ServicoInicio.ts     junta pacotes, eventos, Ronda e agenda (agenda só do dono)
back/rotas/inicio.ts + app/api/inicio
front/componentes/inicio/{Inicio,Cartoes,GraficoSemanas,BarrasPavimento,MaisAntigas}.tsx
app/page.tsx                                → Início; o Kanban vai para /kanban
```

Nos componentes do celular, os gráficos não são montados. Eles ficam escondidos com `display:none` abaixo de 800 px e a API manda os dados do mesmo jeito. `shortcut:` os dados vêm junto mesmo no celular. São cerca de 12 semanas, 7 pavimentos e 5 NCs, então não vale a pena criar uma rota separada.

## Barra do celular (R16, limite de 5 itens)

O dono passa a ter 6 páginas (Início, Kanban, Cards, Agenda, Ronda e Pessoas), além de Tema, Trocar senha e Sair. Proposta para a barra:
- **Dono**: Início, Kanban, Agenda, Ronda e **Mais**. O Mais abre Cards, Pessoas, Tema, Trocar senha e Sair, aproveitando a linha do Mais que a R19 já prevê.
- **Equipe**: Início, Kanban, Cards e **Mais**, com Tema, Trocar senha e Sair.

Confirmada pelo dono em 13/12/2026.

## Ordem e publicação

1. **A**, com testes primeiro. Antes de publicar, o dono roda `db:migrar`, depois `pessoas:criar-dono` e cadastra a equipe na tela Pessoas, ainda pelo preview. Feito isso, tira `SENHA_EQUIPE` e `SENHA_DONO` do Vercel.
2. **B**: tema e moldura, depois as páginas uma a uma, conferindo a impressão de /cards.
3. **C**: Início.

Cada parte é um commit e pode ir para o ar sozinha.

## Riscos

- **R9 consulta o banco em todo pedido**: é uma consulta por chave primária, uma por pedido. Se ficar lenta, guardar a pessoa por 60 s na memória da função.
- **O dono fica sem acesso se esquecer a senha**: o mesmo `pessoas:criar-dono --trocar-senha` redefine a senha pelo terminal.
- **Mudar `/` para o Início**: os favoritos e o PWA (`manifest.ts`, `start_url`) continuam abrindo `/`, que agora é o Início, e o Kanban vai para `/kanban`. Os links internos para `/` são revistos na B.

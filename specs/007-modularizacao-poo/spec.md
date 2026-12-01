# Spec 007: modularização com POO e SOLID

**Data**: 2026-11-27 | **Pedido**: dono do projeto, na revisão da 006

## Objetivo

Reorganizar o back e o front em módulos com uma responsabilidade cada, com classes onde há dependência a injetar
(banco, HTTP, IA), **sem mudar nada do que o usuário vê nem dos contratos** (API, banco, CSV, planilha).
A rede de segurança são os testes de hoje: os de rota e de componente não mudam; só mudam os que chamam
diretamente o que foi reorganizado.

## Como fica

### Back

- **S (uma responsabilidade)**: `back/servidor/repositorio.ts` (412 linhas, tudo junto) vira:
  - `back/servidor/pacotes/LeituraPacotes.ts`: monta a `PacoteVisao` (listar, buscar, filtrar) e o histórico.
  - `back/servidor/pacotes/RegistroEventos.ts`: grava os eventos.
  - `back/servidor/pacotes/Transacao.ts`: o que toda mudança usa dentro da transação (ler, travar o pacote,
    gravar evento, derrubar a conclusão e o arquivo que deixaram de valer).
  - Um serviço por assunto em `back/servidor/servicos/`: `ServicoImportacao`, `ServicoConclusao`,
    `ServicoArquivo`, `ServicoMarcacoes`, `ServicoEdicao` (ajustes, resolução, urgência, categoria),
    `ServicoResumo` e `ServicoExclusao`.
- **D (depender da abstração)**: os serviços recebem o `Banco` (interface que já existe) no construtor; o
  `ServicoResumo` recebe também o gerador de resumo (a IA), para ser testado sem rede.
- **O (aberto para extensão)**: `back/servidor/rota.ts` faz o que toda rota repete (sessão, papel, código,
  corpo, erro → resposta). Rota nova é só o que ela tem de próprio.
- **Raiz de composição**: `back/servidor/servicos/index.ts` cria os serviços com o banco de produção; as rotas
  pedem a ele o serviço que usam.
- O domínio puro (`back/dominio`, `compartilhado/dominio`) e a validação continuam em funções: não têm estado
  nem dependência, e virar classe só acrescentaria código.

### Front

- **S e I (interfaces pequenas)**: `front/lib/api.ts` vira `front/lib/api/`: `ClienteHttp` (fetch, erro, sessão
  expirada) e um cliente por assunto que o recebe no construtor: `ApiSessao`, `ApiImportacao`, `ApiPacotes`.
  Cada tela importa só o cliente que usa.
- **Componentes padrão** em `front/componentes/ui/`: `Botao` (ícone + texto, também como link), `Estado`
  (carregando, erro e vazio, hoje repetidos em cada tela) e `SoDono`.
- **S na ficha**: `Ficha.tsx` (249 linhas) se divide em `AcoesFicha`, `ListaNcs`, `NcsArquivadas` e
  `Resolucao`, com a ficha só compondo.
- Componentes continuam funções (o React recomenda); a POO no front fica nos clientes da API.

## Ajuste do card de `/cards` (pedido do dono, 27/11/2026)

- A faixa mostra só "QUALIDADE" ou "FISCALIZAÇÃO" (sem "ORIGEM:") e a empresa numa linha só, cortada com "…".
- O rodapé fica só com **Prazo** e **Possível resolução**; saem Responsável (repetia a empresa) e Reconferida.
  Sem resolução, o espaço fica em branco para escrever à mão no card impresso. Só os detalhes e a resolução
  crescem na impressão. A exportação em texto não muda.

## Urgentes para o grupo do WhatsApp (pedido do dono, 27/11/2026)

- Em `/cards`, o botão **Só urgentes** mostra só os cards urgentes (soma com a busca); Copiar, CSV e Imprimir
  passam a valer só para eles.
- **Copiar para WhatsApp** copia uma mensagem pronta para colar no grupo: título com a data ("NCs urgentes" ou
  "NCs do dia"), quantos cards, e um bloco numerado por card com local em negrito, serviço e empresa, origem e
  prazo, as NCs em tópicos e a possível resolução. Nada é enviado pelo sistema: a pessoa cola no grupo.

## Critérios de aceite

- Os 414 testes passam; os de rota (`back/rotas/*.test.ts`) e de componente não mudam, salvo imports.
- `npx tsc --noEmit` e `npm run build` passam.
- Nenhum contrato muda: mesmas URLs, corpos, respostas, mensagens de erro, schema e eventos.
- `repositorio.ts` e `api.ts` deixam de existir; nenhum arquivo de código passa de ~150 linhas.

## Constitution Check

Não toca nos princípios I a V: nada novo sai do aparelho, a IA continua só do dono, os contratos de formato e a
planilha como fonte não mudam. Test-First (III): é refatoração; os testes existentes garantem o comportamento, e
o que é novo (`rota.ts`, `ClienteHttp`) ganha teste próprio. Sem dependência nova. Sem migração do banco.

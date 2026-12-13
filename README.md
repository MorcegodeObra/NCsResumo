# App Obra

Site da obra: acompanha as não conformidades (NCs) a partir da planilha diária de inspeções e
encaixa as tarefas do dono na agenda do Notion. Pode ser instalado no celular (abre na agenda).

A especificação está em `specs/001-mvp-planilha-kanban/`, `specs/002-paginas-resolucao-descricao/`,
`specs/003-kanban-enxuto-edicao-impressao/`, `specs/004-ficha-conclusao-quadro/`, `specs/005-arquivo-urgencia-visual/`, `specs/006-recorrentes-projetos/`, `specs/008-agenda-notion/`, `specs/009-ronda-no-app/` e `specs/010-ligacoes/`.

## Páginas

- **Kanban** (`/`): a página inicial, painel das NCs e porta para os sistemas (em **Ações**: **Gerenciar NCs**, **Importar planilha** e, para o dono, **Agenda** e **Ronda**). Quadro que cabe na tela, com o local e o serviço de cada card; clicar abre a ficha, e arrastar ou o botão move. Cada coluna mostra os 10 cards mais recentes, com os urgentes no topo, e **Ver mais** traz mais 10; a busca procura em todos. No celular, uma coluna por vez, em abas. Só o dono vê Concluído.
  As colunas **Recorrentes** e **Projetos** guardam os cards com essa categoria; arrastar para lá dá a categoria, e arrastar de volta para a coluna da situação tira.
- **Cards** (`/cards`): cards de Aberto e Corrigido em tamanho fixo, com a possível resolução (até 3 linhas na tela), selo de categoria, busca, exportação e **Resumir todos**. A busca aceita vários termos em qualquer ordem (ex.: "alvenaria bloco 1"). A busca do kanban e a de Cards ficam guardadas no aparelho: voltar de uma ficha ou recarregar não as apaga. Enquanto uma mudança grava, a tela fica travada com um círculo girando; o Voltar da ficha volta para a tela de onde se veio. Os filtros (não impressos, urgentes, categoria, serviço, data da NC e ordem) ficam no botão **Filtros**, e os ativos aparecem como etiquetas embaixo da busca; as outras ações (copiar, CSV, imprimir, resumir, importar, Concluídos e Arquivo) ficam em **Ações**. **Copiar para WhatsApp** fica à vista e copia a mensagem pronta para o grupo diário de NCs.
  Cada card (aqui e no kanban) mostra, pequeno, quando a NC mais antiga foi aberta (a primeira inspeção dela na planilha) e há quantos dias: "Aberta 02/11/2026 · 39 dias".
  É também onde se gerencia as NCs: **Importar planilha**, **Concluídos** (os pacotes inteiros que ficaram concluídos desde a penúltima importação, resumidos, para tirar do quadro; a lista vale até a próxima importação) e, só para o dono, o **Arquivo** numa janela: cards e NCs que não vão ser resolvidos, com **Desarquivar**.
- **Ficha** (`/cards/<código>`): tudo de um pacote numa página: NCs, marcação, edição, possível resolução, histórico, impressão, IA, conclusão e exclusão. O dono tem **Agendar visita**, que abre a agenda com o lançamento preenchido.
- **Importar** (`/importar`, aberto pela página Cards): passo a passo e resultado da importação.
- **Agenda** (`/agenda`, só o dono): o dono dita a tarefa (o microfone do teclado do celular serve) e
  toca **Lançar**. O site entende o tipo e, se ditos, o dia, a hora e a duração; sem duração, usa o
  tempo das tarefas parecidas já lançadas (com as correções do Alterar) ou, sem nenhuma, o tempo
  padrão (`back/dominio/agenda/tempos.ts`), e mostra o tempo previsto para você alterar. A tarefa entra como **A fazer** no primeiro espaço
  livre entre 8h e 17h, de segunda a sexta, fora do almoço, em **Fiscalizações** (campo) ou
  **Atividades administrativas** (escritório). Hora dita com conflito ou fora da jornada só grava
  depois de confirmar. **Alterar** e **Desfazer** corrigem o lançamento; se o Notion falhar, o texto
  fica na tela com **Tentar de novo**, que não duplica a tarefa.
  As abas **Hoje** e **Planejar** mostram **Manhã** e **Tarde** em duas colunas lado a lado e, embaixo, **Dia todo**.
  A aba **Hoje** lista as duas bases por horário, com **Concluir** (tempo real e, em fiscalização, o
  resultado). Ao concluir, o horário no Notion vira o real: termina em **Terminou às** (vem com a hora de
  agora; mude se lançar depois), arredondado para cima a 15 minutos, e começa no fim menos o tempo real,
  no múltiplo de 15 minutos mais próximo. Em cada turno,
  as pendentes (em vermelho) ficam em cima e as feitas (em verde) embaixo. A aba **Planejar** mostra o próximo dia útil para confirmar, mover ou cancelar, e
  **Ficou para trás** traz o que não foi concluído nos últimos 7 dias. Cancelar não apaga: tira a data
  e anota em Observações. Mudanças feitas no Notion aparecem ao abrir ou ao tocar em **Atualizar**.
  Ao lado (no celular, embaixo), **Sugestões**: **NCs** (cards de Aberto e Corrigido, um por bloco e
  pavimento, pelo prazo mais próximo) e **Fazer FVS** (células da Ronda com a obra em andamento ou pronta e
  a FVS pendente, das mais antigas), até 10 de cada. **Agendar** preenche o lançamento (dá para completar
  o texto com o dia e a hora) e avisa se o horário passa do prazo; **Agora não** esconde até o dia seguinte,
  neste aparelho. O que já tem tarefa em aberto não aparece. Ao concluir uma tarefa ligada a uma célula, o
  site pergunta a FVS (**OK**, **Não conforme** ou **Não mudar**) e marca a Ronda; concluir não muda as NCs.
- **Ronda** (`/ronda`, só o dono): o andamento dos serviços nas 1.272 células (bloco, pavimento e
  serviço), em **Por bloco**, **Por serviço** e **Liberados**. Cada célula tem **Obra** (não iniciado,
  em andamento, pronto), **FVS** e **Fiscalização** (pendente, OK, não conforme); tocar passa ao
  próximo estado e grava na hora; se falhar, volta e avisa. Entrar em não conforme soma 1 ao contador.
  A situação segue a cadeia Radier (ou Laje) → Alvenaria → Elétrica e Chumbamento → Graute → Laje de cima →
  Gás e Hidrossanitário de baixo → Shaft → Reboco → Cerâmica e Textura da fachada (tabela em `specs/009-ronda-no-app/spec.md`).
  Filtros com os totais, três folhas de impressão (aguardando qualidade, aguardando fiscalização e
  disponíveis) e **Exportar Excel**. Relê ao abrir, ao voltar para a página e no **Atualizar**.
  A célula ligada a um pacote em Aberto ou Corrigido mostra um selo com as NCs, que leva à ficha; o selo
  não muda a situação. O filtro **Divergência** mostra as células com FVS e Fiscalização OK e NC ainda aberta
  na planilha. Cada célula tem **Agendar FVS**. A ligação do pacote com a célula é calculada pelo nome
  completo da tarefa, o bloco e o pavimento (`specs/010-ligacoes/contracts/mapa-servicos.md`); sem
  correspondência segura, fica sem ligação.
  A migração do site antigo: `node --env-file=.env back/scripts/migrar-ronda.mjs ronda-backup.json`
  só simula; com `--gravar`, grava (roteiro em `specs/009-ronda-no-app/plan.md`).

O menu fica na lateral no computador (o botão do topo recolhe e a escolha fica salva) e numa barra embaixo no celular,
com **Kanban**, **Cards** e, para o dono, **Agenda** e **Ronda** (no máximo 5 itens contando o Sair).
Ele mostra o nome, o papel e o botão **Sair**, que apaga a sessão e o nome guardado no aparelho.

## Importar a planilha

1. Exporte do sistema de inspeção a planilha **"Base de Dados de Inspeções"** (`.xlsx`).
2. No site, entre com o seu e-mail e a sua senha, abra **Importar** e escolha o arquivo em **Planilha de inspeções (.xlsx)**.
3. Aparece um card por pacote. A NC bem descrita (a descrição diz mais que o item) tem linha própria,
   com a descrição dela; as demais ficam agrupadas por item de inspeção, os locais e a
   contagem (ex.: "Esquadro entre alvenarias (AP 1-2-3, HALL A-B) ×19"). Toque numa linha para ver
   as NCs dela.

Cada importação é gravada no servidor e o quadro fica igual para todos, em qualquer aparelho. Os
pacotes ficam num kanban **Aberto → Corrigido → Concluído**, na coluna da NC menos avançada:

- **Concluída**: a inspeção mais recente do item não é `REPROVADA` (aprovada, aprovada após
  inspeção ou "não se aplica"). A NC sai do card e fica no histórico.
- **Corrigida**: o item continua reprovado, mas tem `Data Real Correção` ou foi marcado pela equipe.
- **Aberta**: os demais casos.

Um pacote que estava no quadro e não veio na planilha do dia vai para Concluído, com a data em que
saiu (a planilha só traz pacotes reprovados). Importar a mesma planilha de novo não duplica nada.

O dono também pode **Mover para Concluído** um pacote em Corrigido, e desfazer. A conclusão cai sozinha
quando aparece NC nova ou alguma NC volta a ficar aberta. A equipe não recebe os pacotes concluídos.

Só o dono **arquiva** (na ficha) o que não vai ser resolvido: o card inteiro ou NC por NC. O card arquivado sai do
kanban, de `/cards`, da exportação e da impressão, e volta sozinho se a planilha trouxer NC nova. A NC
arquivada sai do card e fica arquivada até o dono desfazer; card com todas as NCs arquivadas vai para o Arquivo. O
dono também marca um card como **urgente**: o selo aparece para todos e o card sobe para o topo da coluna.

A equipe e o dono dão ao card a categoria **Recorrente** (problema que se repete) ou **Projeto** (problema dos
projetistas), na ficha ou arrastando no kanban. A categoria não muda a situação das NCs, fica no histórico com o nome,
e sai quando o dono conclui o card. A busca acha por "recorrente" e "projeto".

Em cada ficha, a equipe marca as NCs corrigidas (ou usa **Mover para Corrigido**, que marca todas as
abertas) e vê o **Histórico**, sempre com o nome e o horário. O dono escreve a **possível resolução**,
que todos leem. Em **Editar**, qualquer pessoa corrige empresa, serviço, bloco, pavimento, prazo e a
descrição e o local de cada NC; vazio volta ao valor da planilha. A importação seguinte não apaga nada disso.

**O arquivo é lido no seu aparelho e não sai dele.** Se faltar alguma das 29 colunas, a
importação é recusada inteira, com o nome da coluna que falta. Quando um pacote tem NC de
fiscalização aberta, o card mostra só as de fiscalização; as de FVS aparecem quando a
fiscalização termina.

### O que vai para o servidor

Só estes campos, já formatados: código, serviço, bloco, pavimento e empresa do pacote; e, de cada
NC, o identificador, o item de inspeção, a origem (FVS ou fiscalização), o tipo, a descrição, o
local, o prazo, a data real de correção, a situação e a data da inspeção mais recente do item e a
data da primeira inspeção da NC (abertura). Do pacote vai também o nome completo da tarefa, para ligá-lo à
célula da Ronda.
**Não saem** os nomes de inspetores e colaboradores (`Usuário Inspeção`, `Colaborador NC`), o
endereço, as ações tomadas, nem os itens sem NC. Além disso vão o nome que a pessoa informou, para
o histórico, e a possível resolução escrita pelo dono e as edições dos cards.

Na agenda, saem do navegador o texto ditado, o identificador do lançamento e as mudanças da tarefa
(horário, duração, tempo real e resultado). O servidor manda ao Notion o título, a data, a duração, o
status, o resultado e a anotação do cancelamento, e guarda no Postgres só o controle de envio
(`agenda_lancamentos`): o identificador, o título e o horário propostos e a página criada. Ao agendar
uma sugestão, vai também a ligação (a célula da Ronda ou os códigos dos pacotes), guardada em
`agenda_ligacoes` até a tarefa ser concluída ou cancelada; ao concluir, a FVS escolhida e o nome de quem marcou.

Na Ronda, saem do navegador o bloco, o pavimento, o serviço, o campo, o valor e o nome de quem mudou.
O Postgres guarda o estado das células (`ronda_celulas`) e o histórico das mudanças (`ronda_eventos`).

## Exportar

Os botões da página **Cards** usam só os pacotes de Aberto e Corrigido que estão na busca:

- **Copiar texto**: os cards em texto, para o WhatsApp.
- **Baixar CSV**: colunas B a K da aba NCs da planilha de controle, mais a possível resolução na L; cole a partir de **B2**.
- **Imprimir**: os cards na íntegra, em duas colunas, sem os botões (em **Cards**).

## Só o dono: IA, conclusão e exclusão

- **Resumir com IA** (um card) e **Resumir todos** (um por vez) juntam itens parecidos em menos linhas.
  Os locais e as contagens são calculados pelo servidor, e o resumo que deixar alguma NC de fora é
  recusado. O resumo fica gravado para todos, com o selo **IA**, e deixa de valer quando as NCs do
  card mudam. Se a IA falhar ou não estiver configurada, o card não muda e aparece um aviso.
- Quando o **dono** importa, os cards sem resumo são resumidos depois de a importação estar gravada.
  Três falhas seguidas param a fila. A importação da equipe nunca chama a IA.
- **Vai para a IA** só: o serviço do pacote e, de cada NC (até 300), um número curto, o item, a
  descrição e o local. Empresa, bloco, pavimento, prazos e nomes não vão.
- **Excluir** apaga de vez o pacote, as NCs, as marcações e a possível resolução dele. O histórico fica. Se
  o pacote ainda estiver na planilha, a próxima importação o traz de volta como novo.

## Início e visual

A página inicial (`/`) é o **Início**: cartões com NCs abertas, urgentes, concluídas na semana e (para o
dono) as tarefas de hoje. No computador, também o gráfico de NCs por semana, a Ronda por pavimento
(dono) e os cards abertos há mais tempo. O kanban fica em `/kanban`.

O tema é **escuro** por padrão; o botão **Claro/Escuro** fica no menu (no celular, em **Mais**) e a
escolha vale para aquele aparelho. A impressão sai sempre clara.

## Acesso

Cada pessoa entra com o **seu e-mail e a sua senha** (specs/011). Há dois papéis, verificados no servidor:

- **Equipe**: kanban, cards, marcações e importação.
- **Dono**: tudo da equipe, mais IA, conclusão, arquivo, exclusão definitiva, agenda, Ronda e a tela
  **Pessoas**, onde cadastra, muda o papel, desativa e redefine a senha de cada pessoa.

O nome que vai para o histórico é o do cadastro de quem está logado. Depois de 5 senhas erradas em
15 minutos, o e-mail fica bloqueado por 15 minutos. Desativar alguém ou redefinir a senha dela
derruba a sessão na hora.

A sessão fica num cookie assinado com `SEGREDO_SESSAO` e dura 12 horas. Sem o segredo (ou com
menos de 32 caracteres), **ninguém entra** ("Acesso não configurado no servidor.").

**Primeiro acesso**: depois de migrar o banco, crie o dono num terminal:

```bash
node --env-file=.env back/scripts/criar-dono.mjs                 # pede nome, e-mail e senha
node --env-file=.env back/scripts/criar-dono.mjs --trocar-senha  # se o dono esquecer a senha
```

## Rodar no seu computador

```bash
npm install
# crie o .env com as variáveis da tabela abaixo
node --env-file=.env back/scripts/migrar.mjs   # cria as tabelas (pode rodar de novo sem problema)
npm run dev                  # http://localhost:3000
npm test                     # testes (Vitest)
```

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Banco Postgres (Neon), URL com pooling |
| `SEGREDO_SESSAO` | Assina o cookie de sessão; 32+ caracteres aleatórios (`openssl rand -base64 48`) |
| `LLM_API_KEY` | Chave da IA do dono (opcional) |
| `LLM_BASE_URL` | API compatível com a da OpenAI (opcional; padrão: Groq) |
| `LLM_MODEL` | Modelo (opcional; padrão: `openai/gpt-oss-120b`) |
| `NOTION_TOKEN` | Token da conexão interna **App Obra** do Notion, com acesso à página das bases (opcional: sem ele, só a agenda avisa que falta configurar) |

No Vercel, crie o banco pelo marketplace (**Storage → Neon**) e ligue ao projeto: isso cria a
`DATABASE_URL`. Rode `npm run db:migrar` com essa URL uma vez (e de novo sempre que o
`back/db/schema.sql` mudar). As outras variáveis ficam em **Settings → Environment Variables**
(Production e Preview). **Nunca
commite o `.env`.**

## Estrutura

```
app/              casca exigida pelo Next.js: só aponta as páginas para front/ e as rotas para back/
front/            interface: componentes, estilos, leitura da planilha, exportação e cliente da API
back/             servidor: rotas, banco, sessão, validação, IA, regras, db/schema.sql e migração
compartilhado/    tipos e regras que os dois lados usam, e a planilha fictícia dos testes
specs/            especificação, plano e tarefas (Spec Kit)
```

Por dentro (specs/007):

```
back/rotas/                  uma rota por arquivo, só o que ela tem de próprio; o resto fica em back/servidor/rota.ts
back/servidor/servicos/      um serviço por assunto (importação, conclusão, arquivo, marcações, edição, resumo, exclusão),
                             cada um recebe o Banco no construtor; index.ts liga tudo ao banco de produção
back/servidor/pacotes/       LeituraPacotes (monta a PacoteVisao), RegistroEventos e Transacao (travar, registrar, coerência)
front/lib/api/               ClienteHttp e um cliente por assunto: sessaoApi, importacaoApi, pacotesApi
front/componentes/ui/        peças padrão: Botao, estadoDaCarga (carregando e erro), SoDono
front/componentes/ficha/     partes da ficha: ações, NCs, NCs arquivadas, resolução
```

O domínio puro (`back/dominio`, `compartilhado/dominio`) continua em funções: não tem estado nem dependência.

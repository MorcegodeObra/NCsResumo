-- Esquema do MVP (specs/001-mvp-planilha-kanban/data-model.md). Idempotente: pode rodar várias vezes.

-- (a) campos da planilha + (d) resumo da IA
CREATE TABLE IF NOT EXISTS pacotes (
  codigo            text PRIMARY KEY CHECK (codigo ~ '^[0-9]+$'),
  tarefa            text NOT NULL,
  bloco             text NOT NULL,
  pavimento         text NOT NULL,
  equipes           text NOT NULL,
  saiu_em           timestamptz,
  atualizado_em     timestamptz NOT NULL DEFAULT now(),
  resumo_ia         jsonb,
  resumo_assinatura text,
  resumo_em         timestamptz
);

-- (b) possível resolução, escrita só pelo dono; a importação nunca escreve aqui (specs/002)
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS resolucao text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS ncs (
  id              text PRIMARY KEY,
  codigo_pacote   text NOT NULL REFERENCES pacotes(codigo) ON DELETE CASCADE,
  id_item         text NOT NULL,
  item            text NOT NULL,
  origem          text NOT NULL CHECK (origem IN ('fvs', 'fiscalizacao')),
  tipo            text NOT NULL,
  descricao       text NOT NULL,
  sublocal        text NOT NULL,
  prazo           date,
  data_correcao   date,
  situacao_item   text NOT NULL,
  -- hora local da obra, como vem da planilha (sem fuso)
  ultima_inspecao timestamp,
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ncs_codigo_pacote ON ncs (codigo_pacote);

-- (b) acréscimos da equipe; a importação nunca escreve aqui
CREATE TABLE IF NOT EXISTS marcacoes (
  id_nc text PRIMARY KEY REFERENCES ncs(id) ON DELETE CASCADE,
  autor text NOT NULL,
  em    timestamptz NOT NULL DEFAULT now()
);

-- (b) edições da equipe por cima do que veio da planilha; a importação nunca escreve aqui (specs/003)
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS ajustes jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE ncs     ADD COLUMN IF NOT EXISTS ajustes jsonb NOT NULL DEFAULT '{}'::jsonb;

-- (b) conclusão dada pelo dono e as NCs que ela cobre; a importação só a derruba (specs/004)
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS concluido_em  timestamptz;
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS concluido_ncs jsonb NOT NULL DEFAULT '[]'::jsonb;

-- (b) arquivo e urgência dados pelo dono; a importação só derruba o arquivo do card (specs/005)
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS arquivado_em  timestamptz;
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS arquivado_ncs jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS urgente       boolean NOT NULL DEFAULT false;
ALTER TABLE ncs     ADD COLUMN IF NOT EXISTS arquivada_em  timestamptz;
-- quando a NC entrou; as que já existiam ficam com a data da migração
ALTER TABLE ncs     ADD COLUMN IF NOT EXISTS criada_em     timestamptz NOT NULL DEFAULT now();

-- (b) categoria dada pela equipe ou pelo dono; a importação não mexe (specs/006)
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS categoria text CHECK (categoria IN ('recorrente', 'projeto'));

-- (a) nome completo da tarefa, para ligar o pacote à célula da Ronda; e a primeira inspeção de cada NC (specs/010)
ALTER TABLE pacotes ADD COLUMN IF NOT EXISTS tarefa_completa text NOT NULL DEFAULT '';
ALTER TABLE ncs     ADD COLUMN IF NOT EXISTS aberta_em date;

-- (c) histórico; sem FK para sobreviver à exclusão do pacote
CREATE TABLE IF NOT EXISTS eventos (
  id            bigserial PRIMARY KEY,
  codigo_pacote text NOT NULL,
  id_nc         text,
  tipo          text NOT NULL,
  detalhe       jsonb NOT NULL DEFAULT '{}'::jsonb,
  autor         text NOT NULL,
  em            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS eventos_codigo_pacote ON eventos (codigo_pacote, id DESC);

CREATE TABLE IF NOT EXISTS importacoes (
  id        bigserial PRIMARY KEY,
  autor     text NOT NULL,
  em        timestamptz NOT NULL DEFAULT now(),
  contagens jsonb NOT NULL
);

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

-- (f) andamento dos serviços na Ronda e o histórico dessas mudanças (specs/009)
CREATE TABLE IF NOT EXISTS ronda_celulas (
  bloco         smallint NOT NULL CHECK (bloco BETWEEN 1 AND 24),
  pavimento     text     NOT NULL,
  servico       text     NOT NULL,
  obra          smallint NOT NULL DEFAULT 0 CHECK (obra BETWEEN 0 AND 2),
  fvs           smallint NOT NULL DEFAULT 0 CHECK (fvs BETWEEN 0 AND 2),
  fiscalizacao  smallint NOT NULL DEFAULT 0 CHECK (fiscalizacao BETWEEN 0 AND 2),
  nao_conformes smallint NOT NULL DEFAULT 0 CHECK (nao_conformes BETWEEN 0 AND 9),
  mudou_em      timestamptz,
  PRIMARY KEY (bloco, pavimento, servico)
);
CREATE TABLE IF NOT EXISTS ronda_eventos (
  id        bigserial PRIMARY KEY,
  bloco     smallint NOT NULL,
  pavimento text     NOT NULL,
  servico   text     NOT NULL,
  campo     text     NOT NULL CHECK (campo IN ('obra', 'fvs', 'fiscalizacao')),
  antes     smallint NOT NULL,
  depois    smallint NOT NULL,
  autor     text     NOT NULL,
  em        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ronda_eventos_celula ON ronda_eventos (bloco, pavimento, servico, id DESC);

-- (g) o que cada tarefa da agenda atende: célula da Ronda ou pacotes (specs/010)
CREATE TABLE IF NOT EXISTS agenda_ligacoes (
  pagina_id    text PRIMARY KEY,
  bloco        smallint,
  pavimento    text,
  servico      text,
  codigos      text[] NOT NULL DEFAULT '{}',
  em           timestamptz NOT NULL DEFAULT now(),
  encerrada_em timestamptz        -- concluída ou cancelada
);

-- (h) quem entra no site: e-mail e senha própria, cadastrada pelo dono (specs/011)
CREATE TABLE IF NOT EXISTS pessoas (
  id            bigserial PRIMARY KEY,
  nome          text NOT NULL,
  email         text NOT NULL,                 -- em minúsculas
  papel         text NOT NULL CHECK (papel IN ('equipe', 'dono')),
  ativa         boolean NOT NULL DEFAULT true,
  senha_hash    text NOT NULL,                 -- scrypt$N$sal$hash (back/dominio/senha.ts)
  versao_sessao integer NOT NULL DEFAULT 1,    -- sobe ao desativar, mudar o papel ou trocar a senha
  criada_em     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS pessoas_email ON pessoas (email);
-- coordenador (pedido em 14/12/2026): só alarga a lista de papéis aceitos
ALTER TABLE pessoas DROP CONSTRAINT IF EXISTS pessoas_papel_check;
ALTER TABLE pessoas ADD CONSTRAINT pessoas_papel_check CHECK (papel IN ('equipe', 'coordenador', 'dono'));

-- (h) senhas erradas recentes, só para o bloqueio por excesso
CREATE TABLE IF NOT EXISTS login_tentativas (
  email text NOT NULL,
  em    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_tentativas_email ON login_tentativas (email, em);

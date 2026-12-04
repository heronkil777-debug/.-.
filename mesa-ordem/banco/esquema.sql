-- Mesa — Ordem Paranormal
-- Esquema do banco (Supabase / Postgres). É este o desenho que o site espera:
-- se você criar um projeto novo, rode este arquivo inteiro no SQL Editor antes
-- de abrir o site pela primeira vez.
--
-- Regras de acesso: as tabelas ficam com RLS ligado e só o servidor do site
-- (chave service_role, nunca exposta no navegador) lê e escreve. Quem controla
-- o que cada pessoa vê é a camada de código: o código do mestre vira papel de
-- mestre, o código da ficha vira papel de jogador.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- a mesa
-- ---------------------------------------------------------------------------

create table if not exists campanha (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null default 'Mesa',
  codigo_mestre  text not null unique,
  codigo_convite text not null,
  -- qual mapa está na tela dos jogadores (null = nenhum); preenchido depois
  -- pela aba Mapas, por isso não é uma referência declarada aqui
  mapa_atual     uuid,
  criado_em      timestamptz not null default now()
);


-- ---------------------------------------------------------------------------
-- a ficha
-- ---------------------------------------------------------------------------

create table if not exists personagem (
  id             uuid primary key default gen_random_uuid(),
  campanha_id    uuid not null references campanha(id) on delete cascade,
  codigo         text not null unique,          -- o "login" do jogador
  nome           text not null default 'Novo agente',
  jogador        text not null default '',
  classe         text not null default 'combatente',
  nex            integer not null default 5,
  agi            integer not null default 1,    -- o site chama de "agilidade"
  forca          integer not null default 1,
  intelecto      integer not null default 1,
  presenca       integer not null default 1,
  vigor          integer not null default 1,
  pv_atual       integer,                       -- nulo = cheio
  pe_atual       integer,
  san_atual      integer,
  pv_bonus       integer not null default 0,
  pe_bonus       integer not null default 0,
  san_bonus      integer not null default 0,
  defesa_bonus   integer not null default 0,
  -- bloqueio = Fortitude (do treino) + natural + externos. Natural é 0 por
  -- padrão: só habilidade/item dá; externos é o que a mesa combinar.
  bloqueio_natural integer not null default 0,
  bloqueio_bonus   integer not null default 0,
  origem         text not null default '',
  trilha         text not null default '',
  trilha_pv      integer not null default 0,   -- efeito da trilha no total
  trilha_pe      integer not null default 0,
  trilha_san     integer not null default 0,
  nota           text not null default '',
  retrato        text,
  marcos         jsonb not null default '{}'::jsonb,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index if not exists personagem_campanha_idx on personagem (campanha_id);

-- perícias: chave é (personagem, nome da perícia), não tem id
create table if not exists pericia (
  personagem_id uuid not null references personagem(id) on delete cascade,
  nome          text not null,
  grau          integer not null default 0,     -- 0 leigo, 1 treinado, 2 veterano, 3 expert
  primary key (personagem_id, nome)
);

create table if not exists item (
  id            uuid primary key default gen_random_uuid(),
  personagem_id uuid not null references personagem(id) on delete cascade,
  tipo          text not null default 'item',   -- arma | protecao | item
  nome          text not null default '',
  detalhe       text not null default '',
  qtd           integer not null default 1,
  ordem         integer not null default 0
);

create table if not exists poder (
  id            uuid primary key default gen_random_uuid(),
  personagem_id uuid not null references personagem(id) on delete cascade,
  tipo          text not null default 'poder',  -- poder | ritual
  nome          text not null default '',
  circulo       integer,
  custo         text not null default '',
  descricao     text not null default '',
  ordem         integer not null default 0
);

-- ---------------------------------------------------------------------------
-- o que o mestre guarda
-- ---------------------------------------------------------------------------

create table if not exists npc (
  id          uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references campanha(id) on delete cascade,
  nome        text not null default '',
  nota        text not null default '',
  retrato     text,
  criado_em   timestamptz not null default now()
);

create table if not exists ameaca (
  id          uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references campanha(id) on delete cascade,
  nome        text not null default '',
  vd          text not null default '',
  pv          integer not null default 10,
  defesa      integer not null default 10,
  nota        text not null default '',
  retrato     text,
  criado_em   timestamptz not null default now()
);

-- para_personagem nulo = todo o grupo vê; preenchido = só aquele jogador
create table if not exists handout (
  id              uuid primary key default gen_random_uuid(),
  campanha_id     uuid not null references campanha(id) on delete cascade,
  nome            text not null default '',
  nota            text not null default '',
  imagem          text not null default '',
  para_personagem uuid references personagem(id) on delete set null,
  criado_em       timestamptz not null default now()
);

create table if not exists mapa (
  id          uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references campanha(id) on delete cascade,
  nome        text not null default '',
  imagem      text not null default '',
  colunas     integer not null default 20,
  linhas      integer not null default 20,
  metros      numeric not null default 1.5,      -- lado de cada quadrado
  nota        text not null default '',
  criado_em   timestamptz not null default now()
);


-- O mapa que o mestre solta para o grupo é uma referência a mapa(id): a coluna
-- é criada agora, depois da tabela mapa existir.
alter table campanha drop constraint if exists campanha_mapa_atual_fkey;
alter table campanha
  add constraint campanha_mapa_atual_fkey foreign key (mapa_atual) references mapa(id) on delete set null;

-- ---------------------------------------------------------------------------
-- combate e rolagens
-- ---------------------------------------------------------------------------

create table if not exists combate (
  id          uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references campanha(id) on delete cascade,
  ativo       boolean not null default true,
  rodada      integer not null default 1,
  turno       integer not null default 0,
  criado_em   timestamptz not null default now()
);

create table if not exists combate_participante (
  id            uuid primary key default gen_random_uuid(),
  combate_id    uuid not null references combate(id) on delete cascade,
  nome          text not null default '',
  personagem_id uuid references personagem(id) on delete set null,
  pv            integer not null default 0,
  pv_max        integer not null default 0,
  -- defesa do participante: vem da ficha (10 + AGI + proteção) ou é digitada
  -- para a ameaça; é contra ela que o ataque é rolado
  defesa        integer not null default 10,
  -- em que rodada este participante já gastou a reação de defesa (bloquear,
  -- esquivar ou contra-atacar): o livro dá uma só por rodada
  reacao_rodada integer not null default 0,
  iniciativa    integer not null default 0,
  condicoes     text not null default '',
  inimigo       boolean not null default false,
  ordem         integer not null default 0
);

create table if not exists rolagem (
  id            uuid primary key default gen_random_uuid(),
  campanha_id   uuid not null references campanha(id) on delete cascade,
  personagem_id uuid references personagem(id) on delete set null,
  quem          text not null default '',
  tipo          text not null default 'livre',  -- livre | pericia
  rotulo        text not null default '',
  detalhe       text not null default '',
  total         integer not null default 0,
  criado_em     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- acesso
-- ---------------------------------------------------------------------------

-- Nada é lido pelo navegador direto do banco: quem conversa com o Supabase é o
-- servidor do site, com a chave service_role. Ainda assim, fechamos as tabelas
-- para o público — se um dia alguma chave pública vazar, não abre nada.
alter table campanha             enable row level security;
alter table personagem           enable row level security;
alter table pericia              enable row level security;
alter table item                 enable row level security;
alter table poder                enable row level security;
alter table npc                  enable row level security;
alter table ameaca               enable row level security;
alter table handout              enable row level security;
alter table mapa                 enable row level security;
alter table combate              enable row level security;
alter table combate_participante enable row level security;
alter table rolagem              enable row level security;

-- ---------------------------------------------------------------------------
-- imagens
-- ---------------------------------------------------------------------------

-- Balde privado onde ficam retratos, handouts e mapas. O site sobe o arquivo e
-- mostra por link assinado de algumas horas; o balde não fica público.
insert into storage.buckets (id, name, public)
values ('mesa', 'mesa', false)
on conflict (id) do nothing;

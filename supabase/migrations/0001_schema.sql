-- ============================================================
-- MESA — schema
-- Escala usada: SCA (Specialty Coffee Association), 0–10 por atributo.
-- Nota final = média dos 5 atributos × 10 → 0 a 100.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- produtores ----------
create table if not exists public.produtores (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null unique,
  regiao      text not null,
  estado      char(2) not null default 'MG',
  altitude_m  integer check (altitude_m between 0 and 4000),
  criado_em   timestamptz not null default now()
);

-- ---------- lotes ----------
create table if not exists public.lotes (
  id            uuid primary key default gen_random_uuid(),
  produtor_id   uuid not null references public.produtores(id) on delete cascade,
  nome          text not null,
  variedade     text not null,
  processo      text not null check (processo in (
                  'natural','cereja descascado','honey','semi-lavado',
                  'fermentacao anaerobica','fermentacao induzida')),
  torra         text not null check (torra in ('clara','media clara','media','media escura','escura')),
  data_torra    date,
  safra         text,
  notas         text,
  criado_em     timestamptz not null default now(),
  unique (produtor_id, nome)
);

-- ---------- provas ----------
create table if not exists public.provas (
  id          uuid primary key default gen_random_uuid(),
  lote_id     uuid not null references public.lotes(id) on delete cascade,
  data        date not null default current_date,
  provador    text not null default 'casa',
  metodo      text not null check (metodo in (
                'v60','aeropress','espresso','prensa francesa','moka','sifao','cold brew')),
  dose_g      numeric(5,1) check (dose_g > 0),
  agua_ml     numeric(6,1) check (agua_ml > 0),
  -- 0–100 °C: métodos quentes ficam em 60–100, cold brew em 4–25.
  temp_c      numeric(5,1) check (temp_c between 0 and 100),
  -- até 48 h: cold brew passa fácil de 12 h (3600 s era curto demais).
  tempo_s     integer check (tempo_s between 0 and 172800),
  moagem      text check (moagem in ('fina','media fina','media','media grossa','grossa')),
  ratio       numeric(6,2) generated always as (agua_ml / nullif(dose_g, 0)) stored,

  nota_aroma  numeric(4,1) not null check (nota_aroma between 0 and 10),
  nota_acidez numeric(4,1) not null check (nota_acidez between 0 and 10),
  nota_corpo  numeric(4,1) not null check (nota_corpo between 0 and 10),
  nota_docura numeric(4,1) not null check (nota_docura between 0 and 10),
  nota_final  numeric(4,1) not null check (nota_final between 0 and 10),

  -- nota SCA: média dos 5 atributos × 10
  total       numeric(5,1) generated always as (
                ((nota_aroma + nota_acidez + nota_corpo + nota_docura + nota_final) / 5.0) * 10
              ) stored,

  comentario  text,
  criado_em   timestamptz not null default now(),
  unique (lote_id, data, metodo, provador)
);

create index if not exists provas_data_idx on public.provas (data desc);
create index if not exists provas_total_idx on public.provas (total desc);

-- ---------- view de leitura ----------
create or replace view public.vw_provas
with (security_invoker = true) as
select
  p.id, p.data, p.provador, p.metodo, p.dose_g, p.agua_ml, p.temp_c, p.tempo_s,
  p.moagem, p.ratio, p.total, p.comentario,
  p.nota_aroma, p.nota_acidez, p.nota_corpo, p.nota_docura, p.nota_final,
  l.id as lote_id, l.nome as lote, l.variedade, l.processo, l.torra, l.safra,
  pr.nome as produtor, pr.regiao, pr.estado, pr.altitude_m
from public.provas p
join public.lotes l on l.id = p.lote_id
join public.produtores pr on pr.id = l.produtor_id;

-- ============================================================
-- Segurança: leitura pública, escrita não.
-- A chave publishable vai para o navegador — o RLS é o que protege.
-- ============================================================
alter table public.produtores enable row level security;
alter table public.lotes      enable row level security;
alter table public.provas     enable row level security;

drop policy if exists "leitura publica" on public.produtores;
drop policy if exists "leitura publica" on public.lotes;
drop policy if exists "leitura publica" on public.provas;

create policy "leitura publica" on public.produtores for select using (true);
create policy "leitura publica" on public.lotes      for select using (true);
create policy "leitura publica" on public.provas     for select using (true);

-- remove qualquer escrita herdada dos grants padrão do Supabase
revoke all on public.produtores, public.lotes, public.provas from anon, authenticated;
grant select on public.produtores, public.lotes, public.provas to anon, authenticated;
grant select on public.vw_provas to anon, authenticated;

revoke all on public.vw_provas from anon, authenticated;
grant select on public.vw_provas to anon, authenticated;

comment on table public.provas is 'Fichas de prova. Nota em escala SCA: média dos 5 atributos x 10.';

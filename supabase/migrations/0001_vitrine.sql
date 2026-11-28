-- Vitrine — schema Postgres.
-- O app roda com data/state.json por padrão; este schema é para quando o estado
-- precisa ser compartilhado/hospedado (Vercel Postgres, Supabase, Neon).

create table if not exists users (
  id            text primary key,
  timezone      text not null default 'America/Sao_Paulo',
  settings      jsonb not null default '{
                  "catalogSize": 75, "freshDays": 14,
                  "repeatPct": 0.12, "repeatFill": "when-short", "reducedGlass": false
                }'::jsonb,
  created_at    timestamptz not null default now()
);

create table if not exists user_artists (
  user_id       text not null references users(id) on delete cascade,
  artist_id     text not null,
  name          text not null,
  provider      text not null check (provider in ('demo','spotify','youtube')),
  image         text,
  position      int  not null,           -- a ordem da lista define quem recebe a sobra
  added_at      timestamptz not null default now(),
  primary key (user_id, artist_id)
);

-- Histórico por música: é o que faz a rotação saber o que já foi mostrado.
create table if not exists track_history (
  user_id           text not null references users(id) on delete cascade,
  track_id          text not null,
  artist_id         text not null,
  last_shown        date,
  times_shown       int not null default 0,
  favorite          boolean not null default false,
  repeat_every_days int not null default 3 check (repeat_every_days between 1 and 365),
  primary key (user_id, track_id)
);

create index if not exists track_history_fav_idx
  on track_history (user_id, favorite, repeat_every_days)
  where favorite;

create table if not exists catalogs (
  user_id     text not null references users(id) on delete cascade,
  day         date not null,
  seed        bigint not null,
  payload     jsonb not null,            -- catálogo completo, pronto para a UI
  created_at  timestamptz not null default now(),
  primary key (user_id, day)
);

-- Quem tem catálogo para gerar hoje (usado pelo cron / Vercel Cron).
create view vw_pendentes as
select u.id, u.timezone, count(a.artist_id) as artistas
from users u
left join user_artists a on a.user_id = u.id
where not exists (
  select 1 from catalogs c
  where c.user_id = u.id and c.day = (now() at time zone u.timezone)::date
)
group by u.id, u.timezone
having count(a.artist_id) > 0;

-- Onlayn maktabim: ma'lumotlar bazasi tuzilmasi
create table if not exists foydalanuvchilar (
  tg_id bigint primary key,
  kunlik boolean not null default true,      -- kunlik savol yuborilsinmi
  yaratilgan timestamptz not null default now(),
  oxirgi timestamptz not null default now()
);
create table if not exists javoblar (
  id bigserial primary key,
  tg_id bigint not null,
  savol_id text not null,
  tanlov text,
  togri boolean not null,
  ms int,
  manba text not null default 'app',         -- 'app' yoki 'kunlik' (botdagi savol)
  vaqt timestamptz not null default now()
);
create index if not exists javoblar_savol on javoblar (savol_id);
create index if not exists javoblar_user on javoblar (tg_id);
create table if not exists tahrirlar (
  savol_id text primary key,
  data jsonb not null,
  vaqt timestamptz not null default now()
);
create table if not exists sozlamalar (
  kalit text primary key,
  qiymat jsonb
);
create table if not exists kunlik (
  poll_id text primary key,
  savol_id text not null,
  togri int not null,
  vaqt timestamptz not null default now()
);
-- Hamma jadvallar yopiq: faqat server funksiyasi (service role) kira oladi
alter table foydalanuvchilar enable row level security;
alter table javoblar enable row level security;
alter table tahrirlar enable row level security;
alter table sozlamalar enable row level security;
alter table kunlik enable row level security;

-- Avtomatik qiyinlik uchun savollar bo'yicha yig'indi
create or replace function savol_statistika(min_n int default 30)
returns table (savol_id text, n bigint, p double precision)
language sql stable as $$
  select savol_id, count(*), avg(case when togri then 1.0 else 0.0 end)
  from javoblar group by savol_id having count(*) >= min_n
$$;
revoke execute on function savol_statistika(int) from public, anon, authenticated;

-- Server funksiyasi (service_role) uchun ruxsatlar. Yangi loyihalarda ular avtomatik berilmaydi.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function savol_statistika(int) to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;

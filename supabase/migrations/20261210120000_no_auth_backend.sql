create extension if not exists vector with schema extensions;

create table public.artists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  embedding extensions.vector(16) not null
);
create table public.personas (
  id uuid primary key default gen_random_uuid(),
  handle text not null unique,
  display_name text not null,
  city text not null,
  age int not null,
  star_sign text not null,
  listens_at text not null,
  joined_year int not null,
  top_artists text[] not null,
  top_genres text[] not null,
  embedding extensions.vector(16) not null
);
create index personas_embedding_idx on public.personas using hnsw (embedding extensions.vector_cosine_ops);
create table public.concerts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  artist_id uuid not null references public.artists (id) on delete cascade,
  venue text not null,
  city text not null,
  starts_at timestamptz not null
);
create table public.attendances (
  concert_id uuid not null references public.concerts (id) on delete cascade,
  persona_id uuid not null references public.personas (id) on delete cascade,
  primary key (concert_id, persona_id)
);

alter table public.artists enable row level security;
alter table public.personas enable row level security;
alter table public.concerts enable row level security;
alter table public.attendances enable row level security;
create policy artists_read on public.artists for select to anon, authenticated using (true);
create policy personas_read on public.personas for select to anon, authenticated using (true);
create policy concerts_read on public.concerts for select to anon, authenticated using (true);
create policy attendances_read on public.attendances for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.artists, public.personas, public.concerts, public.attendances from anon, authenticated;

create function public.concert_twins(p_handle text, p_concert_slug text)
returns table (handle text, kind text, rank int, similarity real, match_pct int, display_name text, city text, age int,
               star_sign text, listens_at text, joined_year int, top_genres text[], top_artists text[],
               shared_genres text[], shared_artists text[])
language sql stable set search_path = public, extensions as $$
  with me as (
    select p.id, p.embedding, p.top_artists, p.top_genres from personas p where p.handle = p_handle
  ), scored as (
    select o.*, (1 - (o.embedding <=> me.embedding))::real as similarity,
           me.top_artists as my_artists, me.top_genres as my_genres
    from concerts c
    join attendances a on a.concert_id = c.id
    join personas o on o.id = a.persona_id
    cross join me
    where c.slug = p_concert_slug and o.id <> me.id
  ), twins as (
    select s.*, 'twin'::text as kind, (row_number() over (order by s.similarity desc, s.handle))::int as rank
    from scored s order by s.similarity desc, s.handle limit 5
  ), opposite as (
    select s.*, 'opposite'::text as kind, 1 as rank from scored s
    where s.id not in (select t.id from twins t) order by s.similarity asc, s.handle limit 1
  ), picked as (select * from twins union all select * from opposite)
  select p.handle, p.kind, p.rank, p.similarity, round(50 * (1 + p.similarity))::int, p.display_name, p.city, p.age,
         p.star_sign, p.listens_at, p.joined_year, p.top_genres, p.top_artists,
         array(select g from unnest(p.my_genres) g where g = any (p.top_genres)),
         array(select a from unnest(p.my_artists) a where a = any (p.top_artists))
  from picked p
  order by (p.kind = 'opposite'), p.rank;
$$;

create function public.list_concerts(p_handle text)
returns table (slug text, artist_name text, venue text, city text, starts_at timestamptz, attendee_count int, fit_pct int)
language sql stable set search_path = public, extensions as $$
  select c.slug, ar.name, c.venue, c.city, c.starts_at,
         (select count(*) from attendances a where a.concert_id = c.id)::int,
         (select round(50 * (2 - (ar.embedding <=> p.embedding)))::int from personas p where p.handle = p_handle)
  from concerts c join artists ar on ar.id = c.artist_id
  order by c.starts_at;
$$;
grant execute on function public.concert_twins(text, text), public.list_concerts(text) to anon, authenticated;

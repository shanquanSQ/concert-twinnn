-- Logged-in personas: identity is the local part of <handle>@concert-twinnnn.test.
create function public.my_handle() returns text language sql stable set search_path = '' as $$
  select case when auth.jwt() ->> 'email' like '%@concert-twinnnn.test' then split_part(auth.jwt() ->> 'email', '@', 1) end
$$;

alter table public.personas add column avatar_path text, add column on_repeat text references public.artists (name), add column synced_at timestamptz;
alter table public.attendances add column joined_at timestamptz; -- null = seeded (permanent)

-- attendance writes
grant insert, delete on public.attendances to authenticated;
create policy attendances_join on public.attendances for insert to authenticated
  with check (joined_at is not null and persona_id = (select id from public.personas where handle = (select public.my_handle())));
create policy attendances_leave on public.attendances for delete to authenticated
  using (joined_at is not null and persona_id = (select id from public.personas where handle = (select public.my_handle())));
create function public.join_concert(p_concert_slug text) returns void language sql set search_path = public as $$
  insert into attendances (concert_id, persona_id, joined_at)
  select c.id, p.id, now() from concerts c, personas p where c.slug = p_concert_slug and p.handle = my_handle()
  on conflict do nothing;
$$;
create function public.leave_concert(p_concert_slug text) returns void language sql set search_path = public as $$
  delete from attendances a using concerts c, personas p
  where a.concert_id = c.id and a.persona_id = p.id and c.slug = p_concert_slug and p.handle = my_handle();
$$;
create function public.my_concerts() returns table (slug text, seeded boolean) language sql stable set search_path = public as $$
  select c.slug, a.joined_at is null from attendances a join concerts c on c.id = a.concert_id
  join personas p on p.id = a.persona_id where p.handle = my_handle();
$$;

-- chat
create table public.messages (
  id bigint generated always as identity primary key,
  concert_slug text not null references public.concerts (slug) on delete cascade,
  sender text not null default public.my_handle() references public.personas (handle) on delete cascade,
  recipient text not null references public.personas (handle) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  check (sender <> recipient)
);
create index messages_thread_idx on public.messages (concert_slug, sender, recipient, id);
create function public.is_going(p_concert_slug text, p_handle text) returns boolean language sql stable set search_path = public as $$
  select exists (select 1 from attendances a join concerts c on c.id = a.concert_id join personas p on p.id = a.persona_id
                 where c.slug = p_concert_slug and p.handle = p_handle);
$$;
alter table public.messages enable row level security;
create policy messages_read on public.messages for select to authenticated
  using (sender = (select public.my_handle()) or recipient = (select public.my_handle()));
create policy messages_send on public.messages for insert to authenticated
  with check (sender = (select public.my_handle()) and public.is_going(concert_slug, sender) and public.is_going(concert_slug, recipient));
revoke all on public.messages from anon, authenticated;
grant select, insert on public.messages to authenticated;
alter publication supabase_realtime add table public.messages;

-- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/png', 'image/jpeg', 'image/webp']) on conflict (id) do nothing;
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select public.my_handle()));
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select public.my_handle()));
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select public.my_handle()));
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select public.my_handle()));
create function public.set_avatar(p_path text) returns void language sql security definer set search_path = public as $$
  update personas set avatar_path = p_path where handle = my_handle() and p_path like my_handle() || '/%';
$$;

revoke execute on function public.join_concert(text), public.leave_concert(text), public.my_concerts(), public.set_avatar(text) from public, anon;
grant execute on function public.join_concert(text), public.leave_concert(text), public.my_concerts(), public.set_avatar(text) to authenticated;

-- concert_twins: unchanged body plus a trailing avatar_path column
drop function public.concert_twins(text, text);
create function public.concert_twins(p_handle text, p_concert_slug text)
returns table (handle text, kind text, rank int, similarity real, match_pct int, display_name text, city text, age int,
               star_sign text, listens_at text, joined_year int, top_genres text[], top_artists text[],
               shared_genres text[], shared_artists text[], avatar_path text)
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
         array(select a from unnest(p.my_artists) a where a = any (p.top_artists)),
         p.avatar_path
  from picked p
  order by (p.kind = 'opposite'), p.rank;
$$;
grant execute on function public.concert_twins(text, text) to anon, authenticated;

-- seeded logins (reads public.personas: after `psql -f supabase/seed.sql` run this block again)
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                        created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', p.handle || '@concert-twinnnn.test',
       extensions.crypt('twinnnn-demo', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}',
       jsonb_build_object('handle', p.handle), now(), now(), '', '', '', ''
from public.personas p where not exists (select 1 from auth.users u where u.email = p.handle || '@concert-twinnnn.test');
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email', jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u where u.email like '%@concert-twinnnn.test' and not exists (select 1 from auth.identities i where i.user_id = u.id);

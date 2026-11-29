-- CYBERSHOKE Community Wallpapers schema for Supabase (project: efxuspzrbziqdwkxbuam)
-- Run this once in Supabase Dashboard -> SQL Editor

create table if not exists public.community_wallpapers (
  id uuid primary key default gen_random_uuid(),
  short_code text not null unique,
  title text not null,
  author_name text not null default 'Anonymous',
  author_secret text not null,
  media_url text not null,
  thumb_url text,
  media_type text not null check (media_type in ('image', 'gif', 'video', 'shader')),
  category text not null default 'cs2',
  visibility text not null default 'public' check (visibility in ('public', 'unlisted', 'private')),
  installs integer not null default 0,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_cw_visibility_created
  on public.community_wallpapers (visibility, created_at desc);

create index if not exists idx_cw_visibility_installs
  on public.community_wallpapers (visibility, installs desc, likes desc);

create index if not exists idx_cw_author_secret
  on public.community_wallpapers (author_secret, created_at desc);

alter table public.community_wallpapers enable row level security;

drop type if exists public.community_wallpaper_dto cascade;
create type public.community_wallpaper_dto as (
  id uuid,
  short_code text,
  title text,
  author_name text,
  media_url text,
  thumb_url text,
  media_type text,
  category text,
  visibility text,
  installs integer,
  likes integer,
  created_at timestamptz
);

create or replace function public.list_community_wallpapers(
  p_category text default 'all',
  p_search text default '',
  p_sort text default 'popular',
  p_limit integer default 24,
  p_offset integer default 0
)
returns setof public.community_wallpaper_dto
language sql
security definer
set search_path = public
as $$
  select
    id, short_code, title, author_name, media_url, thumb_url,
    media_type, category, visibility, installs, likes, created_at
  from public.community_wallpapers
  where visibility = 'public'
    and (coalesce(p_category, 'all') = 'all' or category = p_category)
    and (
      coalesce(trim(p_search), '') = ''
      or title ilike '%' || trim(p_search) || '%'
      or author_name ilike '%' || trim(p_search) || '%'
      or category ilike '%' || trim(p_search) || '%'
    )
  order by
    case when p_sort = 'random' then random() end,
    case when p_sort = 'popular' then installs end desc nulls last,
    case when p_sort = 'likes' then likes end desc nulls last,
    created_at desc
  limit least(greatest(coalesce(p_limit, 24), 1), 60)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.list_my_wallpapers(p_author_secret text)
returns setof public.community_wallpaper_dto
language sql
security definer
set search_path = public
as $$
  select
    id, short_code, title, author_name, media_url, thumb_url,
    media_type, category, visibility, installs, likes, created_at
  from public.community_wallpapers
  where length(coalesce(p_author_secret, '')) >= 12
    and author_secret = p_author_secret
  order by created_at desc
  limit 100;
$$;

create or replace function public.get_wallpaper_by_code(p_code text)
returns setof public.community_wallpaper_dto
language sql
security definer
set search_path = public
as $$
  select
    id, short_code, title, author_name, media_url, thumb_url,
    media_type, category, visibility, installs, likes, created_at
  from public.community_wallpapers
  where short_code = lower(trim(coalesce(p_code, '')))
    and visibility in ('public', 'unlisted')
  limit 1;
$$;

create or replace function public.publish_wallpaper(
  p_title text,
  p_author_name text,
  p_author_secret text,
  p_media_url text,
  p_thumb_url text,
  p_media_type text,
  p_category text,
  p_visibility text default 'public'
)
returns public.community_wallpaper_dto
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text := left(trim(coalesce(p_title, '')), 60);
  v_author text := left(coalesce(nullif(trim(p_author_name), ''), 'Anonymous'), 28);
  v_secret text := trim(coalesce(p_author_secret, ''));
  v_media text := trim(coalesce(p_media_url, ''));
  v_thumb text := nullif(trim(coalesce(p_thumb_url, '')), '');
  v_type text := lower(trim(coalesce(p_media_type, 'image')));
  v_cat text := lower(trim(coalesce(p_category, 'cs2')));
  v_vis text := lower(trim(coalesce(p_visibility, 'public')));
  v_code text;
  v_row public.community_wallpapers%rowtype;
begin
  if length(v_title) < 2 then
    raise exception 'Title must be at least 2 characters';
  end if;
  if length(v_secret) < 12 then
    raise exception 'Invalid author token';
  end if;
  if v_media !~ '^(https://|shader:)' then
    raise exception 'Media URL must use https:// or shader:';
  end if;
  if v_type not in ('image', 'gif', 'video', 'shader') then
    v_type := 'image';
  end if;
  if v_vis not in ('public', 'unlisted', 'private') then
    v_vis := 'public';
  end if;
  if v_cat not in ('cs2', 'gaming', 'anime', 'cyber', 'space', 'abstract', 'minimal') then
    v_cat := 'cs2';
  end if;

  v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

  insert into public.community_wallpapers (
    short_code, title, author_name, author_secret,
    media_url, thumb_url, media_type, category, visibility
  ) values (
    v_code, v_title, v_author, v_secret,
    v_media, v_thumb, v_type, v_cat, v_vis
  )
  returning * into v_row;

  return (
    v_row.id, v_row.short_code, v_row.title, v_row.author_name,
    v_row.media_url, v_row.thumb_url, v_row.media_type,
    v_row.category, v_row.visibility, v_row.installs, v_row.likes, v_row.created_at
  );
end;
$$;

create or replace function public.update_wallpaper_visibility(
  p_id uuid,
  p_author_secret text,
  p_visibility text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vis text := lower(trim(coalesce(p_visibility, '')));
  v_updated int;
begin
  if v_vis not in ('public', 'unlisted', 'private') then
    return false;
  end if;
  update public.community_wallpapers
  set visibility = v_vis
  where id = p_id
    and length(coalesce(p_author_secret, '')) >= 12
    and author_secret = p_author_secret;
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

create or replace function public.delete_my_wallpaper(
  p_id uuid,
  p_author_secret text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted int;
begin
  delete from public.community_wallpapers
  where id = p_id
    and length(coalesce(p_author_secret, '')) >= 12
    and author_secret = p_author_secret;
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

create or replace function public.increment_wallpaper_stat(
  p_id uuid,
  p_stat text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_stat = 'installs' then
    update public.community_wallpapers set installs = installs + 1 where id = p_id;
  elsif p_stat = 'likes' then
    update public.community_wallpapers set likes = likes + 1 where id = p_id;
  end if;
end;
$$;

revoke all on table public.community_wallpapers from public, anon, authenticated;
grant execute on function public.list_community_wallpapers(text, text, text, integer, integer) to anon, authenticated;
grant execute on function public.list_my_wallpapers(text) to anon, authenticated;
grant execute on function public.get_wallpaper_by_code(text) to anon, authenticated;
grant execute on function public.publish_wallpaper(text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.update_wallpaper_visibility(uuid, text, text) to anon, authenticated;
grant execute on function public.delete_my_wallpaper(uuid, text) to anon, authenticated;
grant execute on function public.increment_wallpaper_stat(uuid, text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wallpapers',
  'wallpapers',
  true,
  15728640,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm']
)
on conflict (id) do nothing;

drop policy if exists "Public read wallpapers bucket" on storage.objects;
create policy "Public read wallpapers bucket"
  on storage.objects for select
  to public
  using (bucket_id = 'wallpapers');

drop policy if exists "Anon upload wallpapers bucket" on storage.objects;
create policy "Anon upload wallpapers bucket"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'wallpapers');

insert into public.community_wallpapers (short_code, title, author_name, author_secret, media_url, media_type, category, visibility, installs, likes)
values
  ('ponchik1', 'Cobalt Cyber Grid', 'Ponchik', 'seed-ponchik-official-001', 'shader:cobalt', 'shader', 'cyber', 'public', 42, 18),
  ('ponchik2', 'Synthwave Horizon', 'Ponchik', 'seed-ponchik-official-001', 'shader:synthwave', 'shader', 'cyber', 'public', 37, 15),
  ('ponchik3', 'Matrix Digital Rain', 'Ponchik', 'seed-ponchik-official-001', 'shader:matrix', 'shader', 'abstract', 'public', 31, 14),
  ('ponchik4', 'Starfield Warp', 'Ponchik', 'seed-ponchik-official-001', 'shader:starfield', 'shader', 'space', 'public', 29, 12),
  ('ponchik5', 'CS2 Amber Glow', 'Ponchik', 'seed-ponchik-official-001', 'shader:ember', 'shader', 'cs2', 'public', 25, 11)
on conflict (short_code) do nothing;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.comics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  cover_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.comic_pages (
  id uuid primary key default gen_random_uuid(),
  comic_id uuid not null references public.comics(id) on delete cascade,
  image_path text not null,
  page_order integer not null,
  unique (comic_id, page_order)
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on public.admin_users from anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.comics enable row level security;
alter table public.comic_pages enable row level security;

drop policy if exists "Anyone can read comics" on public.comics;
create policy "Anyone can read comics"
  on public.comics for select to anon, authenticated
  using (true);

drop policy if exists "Admins can add comics" on public.comics;
create policy "Admins can add comics"
  on public.comics for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can edit comics" on public.comics;
create policy "Admins can edit comics"
  on public.comics for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete comics" on public.comics;
create policy "Admins can delete comics"
  on public.comics for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists "Anyone can read comic pages" on public.comic_pages;
create policy "Anyone can read comic pages"
  on public.comic_pages for select to anon, authenticated
  using (true);

drop policy if exists "Admins can add comic pages" on public.comic_pages;
create policy "Admins can add comic pages"
  on public.comic_pages for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can edit comic pages" on public.comic_pages;
create policy "Admins can edit comic pages"
  on public.comic_pages for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete comic pages" on public.comic_pages;
create policy "Admins can delete comic pages"
  on public.comic_pages for delete to authenticated
  using ((select public.is_admin()));

grant select on public.comics, public.comic_pages to anon, authenticated;
grant insert, update, delete on public.comics, public.comic_pages to authenticated;

insert into storage.buckets (id, name, public)
values ('comic-pages', 'comic-pages', true)
on conflict (id) do update set public = true;

drop policy if exists "Anyone can read comic page images" on storage.objects;
create policy "Anyone can read comic page images"
  on storage.objects for select to public
  using (bucket_id = 'comic-pages');

drop policy if exists "Admins can upload comic page images" on storage.objects;
create policy "Admins can upload comic page images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'comic-pages' and (select public.is_admin()));

drop policy if exists "Admins can update comic page images" on storage.objects;
create policy "Admins can update comic page images"
  on storage.objects for update to authenticated
  using (bucket_id = 'comic-pages' and (select public.is_admin()))
  with check (bucket_id = 'comic-pages' and (select public.is_admin()));

drop policy if exists "Admins can delete comic page images" on storage.objects;
create policy "Admins can delete comic page images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'comic-pages' and (select public.is_admin()));

insert into public.comics (id, title, subtitle, sort_order)
values (
  'b0000000-0000-4000-8000-000000000001',
  'Peixe Voador RJ',
  'Confusão no Rio · Episódio 1',
  0
)
on conflict (id) do nothing;

insert into public.comic_pages (comic_id, image_path, page_order)
values (
  'b0000000-0000-4000-8000-000000000001',
  'static:comics/confusao-no-rio.png',
  1
)
on conflict (comic_id, page_order) do nothing;

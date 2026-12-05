-- Setup database portal sekolah SMK Moch Sroedji Jember.
-- Skrip ini idempotent: aman dijalankan ulang. Jangan pernah menaruh service_role key di frontend.
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists public.admin_users(
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text unique,
 role text not null default 'editor' check(role in ('super_admin','admin','editor','teacher')),
 created_at timestamptz not null default now()
);
alter table public.admin_users add column if not exists email text;
alter table public.admin_users add column if not exists role text not null default 'editor';
do $$ begin
 if not exists(select 1 from pg_constraint where conname='admin_users_role_check' and conrelid='public.admin_users'::regclass) then
  alter table public.admin_users add constraint admin_users_role_check check(role in ('super_admin','admin','editor','teacher'));
 end if;
end $$;
create unique index if not exists admin_users_email_unique on public.admin_users(email) where email is not null and email<>'';
create table if not exists public.news(
 id uuid primary key default gen_random_uuid(),title text not null,type text not null default 'Berita',
 date_label text not null default '',body text not null,image_url text,
 status text not null default 'draft' check(status in ('draft','published')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.site_settings(
 id text primary key default 'site' check(id='site'),
 school_name text not null default 'SMK Moch Sroedji Jember',major_name text not null default 'Manajemen Perkantoran',
 address text not null default 'Jl. Sriwijaya No. 32, Sumbersari, Jember',phone text not null default '0822-3500-3417',
 email text not null default '',hours text not null default '',hero_title text not null default 'Membangun Kompetensi, Mengukir Masa Depan.',
 hero_subtitle text not null default '',about_title text not null default 'Tempat Belajar, Bertumbuh, dan Berkarya',
 about_text text not null default '',vision text not null default '',mission text not null default '',logo_url text,
 updated_at timestamptz not null default now()
);
create table if not exists public.cms_items(
 id uuid primary key default gen_random_uuid(),collection text not null,title text not null,slug text,
 summary text not null default '',content jsonb not null default '{}'::jsonb,image_url text,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 sort_order integer not null default 0,event_date date,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index if not exists cms_items_collection_status_order_idx on public.cms_items(collection,status,sort_order,created_at desc);
create unique index if not exists cms_items_collection_slug_unique on public.cms_items(collection,slug) where slug is not null and slug<>'';
create table if not exists public.school_submissions(
 id uuid primary key default gen_random_uuid(),
 submission_type text not null check(submission_type in ('contact','complaint','guestbook','alumni','internship','career')),
 name text not null,contact text not null default '',subject text not null default '',message text not null default '',
 metadata jsonb not null default '{}'::jsonb,status text not null default 'new'
 check(status in ('new','in_progress','resolved','archived')),
 created_at timestamptz not null default now(),handled_by uuid references auth.users(id) on delete set null,handled_at timestamptz
);
create index if not exists school_submissions_type_status_date_idx on public.school_submissions(submission_type,status,created_at desc);
create table if not exists public.site_visits(id uuid primary key default gen_random_uuid(),path text not null default '/',visited_at timestamptz not null default now());
create index if not exists site_visits_visited_at_idx on public.site_visits(visited_at desc);

create or replace function private.is_school_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()));
$$;
create or replace function private.has_school_role(allowed_roles text[]) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.role=any(allowed_roles));
$$;
revoke all on function private.is_school_admin() from public;
revoke all on function private.has_school_role(text[]) from public;
grant execute on function private.is_school_admin() to authenticated;
grant execute on function private.has_school_role(text[]) to authenticated;

alter table public.admin_users enable row level security;
alter table public.news enable row level security;
alter table public.site_settings enable row level security;
alter table public.cms_items enable row level security;
alter table public.school_submissions enable row level security;
alter table public.site_visits enable row level security;

drop policy if exists "users can read own admin membership" on public.admin_users;
drop policy if exists "super admins manage memberships" on public.admin_users;
drop policy if exists "members read permitted memberships" on public.admin_users;
drop policy if exists "super admins add memberships" on public.admin_users;
drop policy if exists "super admins update memberships" on public.admin_users;
drop policy if exists "super admins delete memberships" on public.admin_users;
create policy "members read permitted memberships" on public.admin_users for select to authenticated using(user_id=(select auth.uid()) or private.has_school_role(array['super_admin']));
create policy "super admins add memberships" on public.admin_users for insert to authenticated with check(private.has_school_role(array['super_admin']));
create policy "super admins update memberships" on public.admin_users for update to authenticated using(private.has_school_role(array['super_admin'])) with check(private.has_school_role(array['super_admin']));
create policy "super admins delete memberships" on public.admin_users for delete to authenticated using(private.has_school_role(array['super_admin']));

drop policy if exists "public can read published news" on public.news;
drop policy if exists "members can read news" on public.news;
create policy "public can read published news" on public.news for select to anon using(status='published');
create policy "members can read news" on public.news for select to authenticated using(status='published' or private.is_school_admin());
drop policy if exists "admins can insert news" on public.news;
create policy "admins can insert news" on public.news for insert to authenticated with check(private.is_school_admin());
drop policy if exists "admins can update news" on public.news;
create policy "admins can update news" on public.news for update to authenticated using(private.is_school_admin()) with check(private.is_school_admin());
drop policy if exists "admins can delete news" on public.news;
create policy "admins can delete news" on public.news for delete to authenticated using(private.has_school_role(array['super_admin','admin']));

drop policy if exists "public can read site settings" on public.site_settings;
create policy "public can read site settings" on public.site_settings for select to anon,authenticated using(true);
drop policy if exists "admins can insert site settings" on public.site_settings;
create policy "admins can insert site settings" on public.site_settings for insert to authenticated with check(private.has_school_role(array['super_admin','admin']));
drop policy if exists "admins can update site settings" on public.site_settings;
create policy "admins can update site settings" on public.site_settings for update to authenticated using(private.has_school_role(array['super_admin','admin'])) with check(private.has_school_role(array['super_admin','admin']));

drop policy if exists "public read published cms items" on public.cms_items;
create policy "public read published cms items" on public.cms_items for select to anon using(status='published');
drop policy if exists "members read cms items" on public.cms_items;
create policy "members read cms items" on public.cms_items for select to authenticated using(status='published' or private.is_school_admin());
drop policy if exists "admins insert cms items" on public.cms_items;
create policy "admins insert cms items" on public.cms_items for insert to authenticated with check(private.is_school_admin());
drop policy if exists "admins update cms items" on public.cms_items;
create policy "admins update cms items" on public.cms_items for update to authenticated using(private.is_school_admin()) with check(private.is_school_admin());
drop policy if exists "admins delete cms items" on public.cms_items;
create policy "admins delete cms items" on public.cms_items for delete to authenticated using(private.has_school_role(array['super_admin','admin']));

drop policy if exists "public submit school forms" on public.school_submissions;
create policy "public submit school forms" on public.school_submissions for insert to anon,authenticated with check(length(trim(name)) between 2 and 120 and length(trim(message)) between 2 and 5000 and length(trim(contact))<=180);
drop policy if exists "admins read submissions" on public.school_submissions;
create policy "admins read submissions" on public.school_submissions for select to authenticated using(private.is_school_admin());
drop policy if exists "admins update submissions" on public.school_submissions;
create policy "admins update submissions" on public.school_submissions for update to authenticated using(private.is_school_admin()) with check(private.is_school_admin());
drop policy if exists "admins delete submissions" on public.school_submissions;
create policy "admins delete submissions" on public.school_submissions for delete to authenticated using(private.has_school_role(array['super_admin','admin']));

drop policy if exists "public can record visit" on public.site_visits;
create policy "public can record visit" on public.site_visits for insert to anon,authenticated with check(length(path)<=500);
drop policy if exists "admins read visits" on public.site_visits;
create policy "admins read visits" on public.site_visits for select to authenticated using(private.is_school_admin());

grant select on public.news,public.site_settings,public.cms_items to anon,authenticated;
grant insert,update,delete on public.news,public.site_settings,public.cms_items to authenticated;
grant select,insert,update,delete on public.admin_users to authenticated;
grant insert on public.school_submissions,public.site_visits to anon,authenticated;
grant select,update,delete on public.school_submissions to authenticated;
grant select on public.site_visits to authenticated;

insert into public.site_settings(id) values('site') on conflict(id) do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('school-media','school-media',true,15728640,array['image/jpeg','image/png','image/webp','image/gif','application/pdf'])
on conflict(id) do update set public=true,file_size_limit=15728640,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif','application/pdf'];
drop policy if exists "public can view school media" on storage.objects;
create policy "public can view school media" on storage.objects for select to anon,authenticated using(bucket_id='school-media');
drop policy if exists "admins can upload school media" on storage.objects;
create policy "admins can upload school media" on storage.objects for insert to authenticated with check(bucket_id='school-media' and private.is_school_admin());
drop policy if exists "admins can update school media" on storage.objects;
create policy "admins can update school media" on storage.objects for update to authenticated using(bucket_id='school-media' and private.has_school_role(array['super_admin','admin'])) with check(bucket_id='school-media' and private.has_school_role(array['super_admin','admin']));
drop policy if exists "admins can delete school media" on storage.objects;
create policy "admins can delete school media" on storage.objects for delete to authenticated using(bucket_id='school-media' and private.has_school_role(array['super_admin','admin']));

-- Setelah membuat user di Supabase Authentication, daftarkan sebagai pengelola:
-- insert into public.admin_users(user_id,email,role) values('UUID_AUTH_USER','email@sekolah.sch.id','editor');
-- Role yang tersedia: super_admin, admin, editor, teacher.


-- Pengaturan konten unggulan beranda (idempotent).
alter table public.site_settings
  add column if not exists home_featured jsonb not null
  default '{"programs":[],"news":[],"events":[]}'::jsonb;

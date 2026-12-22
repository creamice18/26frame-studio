-- Jalankan sekali di Supabase > SQL Editor
create extension if not exists pgcrypto with schema extensions;

create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null, whatsapp text,
  package text not null default 'basic' check (package in ('basic','premium')),
  photo_limit int not null default 20 check (photo_limit > 0),
  status text not null default 'booking' check (status in ('booking','foto','pilih','edit','kirim','selesai')),
  created_at timestamptz not null default now());
create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  code text not null unique, pin_hash text not null,
  locked_at timestamptz, failed_attempts int not null default 0, blocked_until timestamptz,
  created_at timestamptz not null default now());
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries on delete cascade,
  original_name text not null, path text not null unique, thumb_path text not null unique);
create table public.selections (
  photo_id uuid primary key references public.photos on delete cascade,
  gallery_id uuid not null references public.galleries on delete cascade);
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients on delete set null,
  starts_at timestamptz not null, ends_at timestamptz not null,
  location text, notes text, check (ends_at > starts_at));

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

do $$ declare t text; begin
  foreach t in array array['admins','clients','galleries','photos','selections','sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    if t <> 'admins' then
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format('create policy admin_saja on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    end if;
  end loop;
end $$;

insert into storage.buckets (id, name, public) values ('foto','foto',false);
create policy foto_admin on storage.objects for all to authenticated
  using (bucket_id = 'foto' and public.is_admin())
  with check (bucket_id = 'foto' and public.is_admin());

-- Setelah membuat user di Authentication > Users, ganti emailnya lalu jalankan:
-- insert into public.admins select id from auth.users where email = 'email-anda@contoh.com';

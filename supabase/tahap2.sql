-- Jalankan sekali SETELAH schema.sql
create function public.buat_galeri(cid uuid, pin text) returns text
language plpgsql security definer set search_path = '' as $$
declare kode text := encode(extensions.gen_random_bytes(8), 'hex');
begin
  if not public.is_admin() then raise exception 'ditolak'; end if;
  if pin !~ '^[0-9]{6}$' then raise exception 'PIN harus 6 angka'; end if;
  insert into public.galleries (client_id, code, pin_hash) values (cid, kode, extensions.crypt(pin, extensions.gen_salt('bf')));
  return kode;
end $$;

create function public.cek_pin(kode text, pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g public.galleries; salah int;
begin
  select * into g from public.galleries where code = kode for update;
  if not found then return '{"status":401}'; end if;
  if g.blocked_until > now() then return '{"status":429}'; end if;
  if g.pin_hash <> extensions.crypt(pin, g.pin_hash) then
    salah := g.failed_attempts + 1;
    update public.galleries set failed_attempts = case when salah >= 5 then 0 else salah end,
      blocked_until = case when salah >= 5 then now() + interval '15 minutes' end where id = g.id;
    return '{"status":401}';
  end if;
  update public.galleries set failed_attempts = 0, blocked_until = null where id = g.id;
  return jsonb_build_object('status', 200, 'id', g.id);
end $$;

create function public.simpan_pilihan(gid uuid, ids uuid[], kunci boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare g public.galleries; batas int; n int;
begin
  select * into g from public.galleries where id = gid for update;
  if g.locked_at is not null then return 409; end if;
  select photo_limit into batas from public.clients where id = g.client_id;
  select count(distinct x) into n from unnest(ids) x;
  if n > batas then return 409; end if;
  if n <> (select count(*) from public.photos where gallery_id = gid and id = any(ids)) then return 400; end if;
  delete from public.selections where gallery_id = gid;
  insert into public.selections (photo_id, gallery_id) select id, gid from public.photos where gallery_id = gid and id = any(ids);
  if kunci then update public.galleries set locked_at = now() where id = gid; end if;
  return 200;
end $$;

revoke all on function public.buat_galeri(uuid, text), public.cek_pin(text, text), public.simpan_pilihan(uuid, uuid[], boolean) from public, anon, authenticated;
grant execute on function public.buat_galeri(uuid, text) to authenticated;
grant execute on function public.cek_pin(text, text), public.simpan_pilihan(uuid, uuid[], boolean) to service_role;

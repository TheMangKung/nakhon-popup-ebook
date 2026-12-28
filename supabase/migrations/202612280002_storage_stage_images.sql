-- Create public Storage bucket for book stage images (CDN-cached, replaces raw base64 DB rows).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'book-stage-images',
  'book-stage-images',
  true,
  2097152,
  array['image/webp', 'image/png', 'image/jpeg']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg'];

-- Public read-only policy; writes happen exclusively via passcode-verified Edge Function (service_role).
drop policy if exists "Public read book stage images" on storage.objects;
create policy "Public read book stage images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'book-stage-images');

-- Passcode verification helper for server-side Edge Functions only.
create or replace function public.verify_teacher_passcode(input_passcode text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  select tc.passcode_hash into v_hash
  from private.teacher_config tc
  where tc.id = 1;

  if v_hash is null or extensions.crypt(coalesce(input_passcode, ''), v_hash) <> v_hash then
    perform pg_sleep(0.35);
    return false;
  end if;

  return true;
end;
$$;

revoke all on function public.verify_teacher_passcode(text) from public, anon, authenticated;
grant execute on function public.verify_teacher_passcode(text) to service_role;

-- Allow book_stage_images to store either a public Supabase Storage CDN URL or legacy data:image/* fallback.
create or replace function public.save_book_stage_image(
  input_passcode text,
  p_stage_id text,
  p_image_data text
)
returns table(stage_id text, updated_at timestamp with time zone, removed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_hash text;
  v_stage text := btrim(coalesce(p_stage_id, ''));
  v_data text := coalesce(p_image_data, '');
  v_now timestamptz := now();
  v_is_storage_url boolean;
  v_is_data_url boolean;
begin
  select tc.passcode_hash into v_hash
  from private.teacher_config tc
  where tc.id = 1;

  if v_hash is null or extensions.crypt(coalesce(input_passcode, ''), v_hash) <> v_hash then
    perform pg_sleep(0.35);
    raise exception 'INVALID_PASSCODE';
  end if;

  if v_stage = '' or length(v_stage) > 64 then
    raise exception 'INVALID_STAGE_ID';
  end if;

  if v_data = '' then
    delete from public.book_stage_images where public.book_stage_images.stage_id = v_stage;
    return query select v_stage, v_now, true;
    return;
  end if;

  v_is_storage_url := (
    length(v_data) <= 512
    and v_data like 'https://qqthouuusyiwrqnpmhqc.supabase.co/storage/v1/object/public/book-stage-images/%'
    and position('..' in v_data) = 0
  );
  v_is_data_url := (
    length(v_data) <= 450000
    and left(v_data, 11) = 'data:image/'
  );

  if not v_is_storage_url and not v_is_data_url then
    raise exception 'INVALID_IMAGE_DATA';
  end if;

  insert into public.book_stage_images (stage_id, image_data, updated_at, updated_by)
  values (v_stage, v_data, v_now, v_uid)
  ON CONFLICT ON CONSTRAINT book_stage_images_pkey do update
    set image_data = excluded.image_data,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by;

  return query select v_stage, v_now, false;
end;
$$;

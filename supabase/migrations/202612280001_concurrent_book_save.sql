-- Apply in the project's Supabase SQL editor before deploying the new editor.
-- The existing save RPCs continue to validate the teacher passcode.
create or replace function public.save_book_collaborative(
  input_passcode text,
  expected_overrides jsonb,
  new_overrides jsonb,
  image_changes jsonb default '{}'::jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_overrides jsonb;
  item record;
  current_image text;
begin
  select b.stage_overrides into current_overrides
    from public.book_content_overrides b where b.id = 1 for update;
  if not found then
    raise exception 'Book content row is missing';
  end if;
  if coalesce(current_overrides, '{}'::jsonb) is distinct from coalesce(expected_overrides, '{}'::jsonb) then
    return jsonb_build_object('ok', false, 'reason', 'book_changed');
  end if;
  for item in select key, value from jsonb_each(coalesce(image_changes, '{}'::jsonb)) loop
    select i.image_data into current_image from public.book_stage_images i where i.stage_id = item.key;
    if coalesce(current_image, '') is distinct from coalesce(item.value->>'expected', '') then
      return jsonb_build_object('ok', false, 'reason', 'image_changed', 'stage_id', item.key);
    end if;
  end loop;
  perform public.save_book_content_overrides(input_passcode, new_overrides);
  for item in select key, value from jsonb_each(coalesce(image_changes, '{}'::jsonb)) loop
    perform public.save_book_stage_image(input_passcode, item.key, coalesce(item.value->>'value', ''));
  end loop;
  return jsonb_build_object('ok', true);
end;
$$;

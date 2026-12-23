-- =============================================================================
-- LACRION — Migration 0007: document evidence cannot be rewritten
-- Who registered a document, when, its fingerprint, size and location are fixed
-- once stored, for every role that works through the application or its API.
-- Idempotent: safe to run more than once.
-- =============================================================================

-- 1. The database, not the browser, decides the author and the date.
create or replace function app.stamp_document() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is not null then
    new.uploaded_by := auth.uid();
    new.created_at  := now();
  end if;
  return new;
end $$;

drop trigger if exists documents_stamp on public.documents;
create trigger documents_stamp before insert on public.documents
  for each row execute function app.stamp_document();

-- 2. Only descriptive columns can change afterwards. Fingerprint, author, date,
--    size, type, organisation and storage path are left out on purpose.
revoke update on public.documents from authenticated;
grant update (name, asset_id, deal_id, min_level, metadata_scrubbed) on public.documents to authenticated;

-- 3. A stored file cannot be overwritten or moved. Uploading new files and
--    deleting (administrators only) keep working as before.
drop policy if exists documents_update on storage.objects;

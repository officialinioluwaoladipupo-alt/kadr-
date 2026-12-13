-- Run once on the Kadr project. Makes the public thumbnail bucket.
-- The signed upload uses the service role, so no policy is needed for it.
-- The policy below also lets a signed-in user upload to their own folder.

insert into storage.buckets (id, name, public)
values ('kadr-thumbs', 'kadr-thumbs', true)
on conflict (id) do update set public = true;

drop policy if exists kadr_thumbs_upload_own on storage.objects;
create policy kadr_thumbs_upload_own on storage.objects
for insert to authenticated
with check (
  bucket_id = 'kadr-thumbs'
  and (storage.foldername(name))[1] = 'u'
  and (storage.foldername(name))[2] = auth.uid()::text
);

drop policy if exists kadr_thumbs_read on storage.objects;
create policy kadr_thumbs_read on storage.objects
for select using (bucket_id = 'kadr-thumbs');

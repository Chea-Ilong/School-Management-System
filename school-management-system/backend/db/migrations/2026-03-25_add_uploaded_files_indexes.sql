create index if not exists idx_uploaded_files_entity
  on uploaded_files (entity_type, entity_id);

create index if not exists idx_uploaded_files_uploaded_by
  on uploaded_files (uploaded_by_user_id);

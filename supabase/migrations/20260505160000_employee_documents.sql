-- =============================================================================
-- Employee documents and contracts
-- -----------------------------------------------------------------------------
-- Private storage bucket + metadata table for employee contracts/documents.
-- Files are downloaded through server route handlers that verify membership.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'employee-documents',
  'employee-documents',
  false,
  20971520,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.employee_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  document_type varchar(40) not null
    check (document_type in ('employment_contract','addendum','annex','personal_document','certificate','hr_file','other')),
  name varchar(255) not null,
  document_date date not null default current_date,
  valid_from date,
  valid_until date,
  notes text,
  bucket_id text not null default 'employee-documents',
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade,
  check (length(trim(name)) > 0),
  check (valid_until is null or valid_from is null or valid_until >= valid_from),
  unique (bucket_id, storage_path)
);

create index if not exists idx_employee_documents_employee
  on public.employee_documents(organization_id, profile_id, document_date desc);

create index if not exists idx_employee_documents_uploaded_by
  on public.employee_documents(organization_id, uploaded_by);

drop trigger if exists trg_employee_documents_updated on public.employee_documents;
create trigger trg_employee_documents_updated
before update on public.employee_documents
for each row execute function public.set_updated_at();

alter table public.employee_documents enable row level security;

drop policy if exists "employee_documents: scoped read" on public.employee_documents;
create policy "employee_documents: scoped read"
  on public.employee_documents for select
  using (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  );

drop policy if exists "employee_documents: hr insert" on public.employee_documents;
create policy "employee_documents: hr insert"
  on public.employee_documents for insert
  with check (
    organization_id = public.auth_org_id()
    and uploaded_by = auth.uid()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "employee_documents: hr update" on public.employee_documents;
create policy "employee_documents: hr update"
  on public.employee_documents for update
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  )
  with check (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "employee_documents: hr delete" on public.employee_documents;
create policy "employee_documents: hr delete"
  on public.employee_documents for delete
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "employee-documents storage: scoped read" on storage.objects;
create policy "employee-documents storage: scoped read"
  on storage.objects for select
  using (
    bucket_id = 'employee-documents'
    and exists (
      select 1
      from public.employee_documents d
      where d.bucket_id = storage.objects.bucket_id
        and d.storage_path = storage.objects.name
        and d.organization_id = public.auth_org_id()
        and (
          d.profile_id = auth.uid()
          or public.auth_has_role('owner','admin','hr_manager')
        )
    )
  );

drop policy if exists "employee-documents storage: hr write" on storage.objects;
create policy "employee-documents storage: hr write"
  on storage.objects for insert
  with check (
    bucket_id = 'employee-documents'
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "employee-documents storage: hr delete" on storage.objects;
create policy "employee-documents storage: hr delete"
  on storage.objects for delete
  using (
    bucket_id = 'employee-documents'
    and public.auth_has_role('owner','admin','hr_manager')
  );

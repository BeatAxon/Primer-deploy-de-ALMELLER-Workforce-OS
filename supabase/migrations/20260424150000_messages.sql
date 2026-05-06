-- =============================================================================
-- Messages MVP: internal direct conversations
-- -----------------------------------------------------------------------------
-- Multitenant, RLS-first foundation prepared for future team/department threads.
-- Realtime-ready tables: conversations, conversation_participants, messages.
-- =============================================================================

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  type varchar(20) not null default 'direct'
    check (type in ('direct','group','department')),
  title varchar(255),
  created_by uuid not null references public.profiles(id) on delete restrict,
  latest_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_org_latest
  on public.conversations(organization_id, latest_message_at desc nulls last, updated_at desc);

drop trigger if exists trg_conversations_updated on public.conversations;
create trigger trg_conversations_updated
before update on public.conversations
for each row execute function public.set_updated_at();

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role varchar(20) not null default 'member'
    check (role in ('owner','member')),
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, profile_id),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index if not exists idx_conversation_participants_profile
  on public.conversation_participants(organization_id, profile_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  body text not null,
  kind varchar(20) not null default 'text'
    check (kind in ('text','system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (length(trim(body)) > 0)
);

create index if not exists idx_messages_conversation_created
  on public.messages(conversation_id, created_at);
create index if not exists idx_messages_org_created
  on public.messages(organization_id, created_at desc);

drop trigger if exists trg_messages_updated on public.messages;
create trigger trg_messages_updated
before update on public.messages
for each row execute function public.set_updated_at();

create or replace function public.touch_conversation_latest_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations
  set latest_message_at = new.created_at,
      updated_at = now()
  where id = new.conversation_id
    and organization_id = new.organization_id;
  return new;
end;
$$;

drop trigger if exists trg_messages_touch_conversation on public.messages;
create trigger trg_messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation_latest_message();

create or replace function public.auth_is_conversation_participant(conversation uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.conversation_participants cp
    where cp.conversation_id = conversation
      and cp.profile_id = auth.uid()
      and cp.organization_id = public.auth_org_id()
  )
$$;

alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;

-- Conversations: visible only to participants.
drop policy if exists "conversations: participant read" on public.conversations;
create policy "conversations: participant read"
  on public.conversations for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_is_conversation_participant(conversations.id)
  );

drop policy if exists "conversations: members create" on public.conversations;
create policy "conversations: members create"
  on public.conversations for insert
  with check (
    organization_id = public.auth_org_id()
    and created_by = auth.uid()
    and exists (
      select 1 from public.organization_users ou
      where ou.organization_id = conversations.organization_id
        and ou.profile_id = auth.uid()
        and ou.employment_status <> 'terminated'
    )
  );

drop policy if exists "conversations: creator updates" on public.conversations;
create policy "conversations: creator updates"
  on public.conversations for update
  using (
    organization_id = public.auth_org_id()
    and created_by = auth.uid()
  )
  with check (
    organization_id = public.auth_org_id()
    and created_by = auth.uid()
  );

-- Participants: readable by members of the same conversation.
drop policy if exists "conversation_participants: participant read" on public.conversation_participants;
create policy "conversation_participants: participant read"
  on public.conversation_participants for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_is_conversation_participant(conversation_participants.conversation_id)
  );

drop policy if exists "conversation_participants: creator adds" on public.conversation_participants;
create policy "conversation_participants: creator adds"
  on public.conversation_participants for insert
  with check (
    organization_id = public.auth_org_id()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_participants.conversation_id
        and c.organization_id = conversation_participants.organization_id
        and c.created_by = auth.uid()
    )
    and exists (
      select 1 from public.organization_users ou
      where ou.organization_id = conversation_participants.organization_id
        and ou.profile_id = conversation_participants.profile_id
        and ou.employment_status <> 'terminated'
    )
  );

drop policy if exists "conversation_participants: self read marker" on public.conversation_participants;
create policy "conversation_participants: self read marker"
  on public.conversation_participants for update
  using (
    organization_id = public.auth_org_id()
    and profile_id = auth.uid()
  )
  with check (
    organization_id = public.auth_org_id()
    and profile_id = auth.uid()
  );

-- Messages: participants can read, participant sender can insert.
drop policy if exists "messages: participant read" on public.messages;
create policy "messages: participant read"
  on public.messages for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_is_conversation_participant(messages.conversation_id)
  );

drop policy if exists "messages: participant sends" on public.messages;
create policy "messages: participant sends"
  on public.messages for insert
  with check (
    organization_id = public.auth_org_id()
    and sender_id = auth.uid()
    and public.auth_is_conversation_participant(messages.conversation_id)
  );

create or replace function public.create_direct_conversation(
  other_profile uuid,
  initial_body text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  org_id uuid;
  existing_id uuid;
  new_id uuid;
  body text;
begin
  org_id := public.auth_org_id();

  if org_id is null then
    raise exception 'No active organization';
  end if;

  if other_profile is null or other_profile = auth.uid() then
    raise exception 'Invalid recipient';
  end if;

  if not exists (
    select 1 from public.organization_users ou
    where ou.organization_id = org_id
      and ou.profile_id = auth.uid()
      and ou.employment_status <> 'terminated'
  ) then
    raise exception 'Current user is not an active organization member';
  end if;

  if not exists (
    select 1 from public.organization_users ou
    where ou.organization_id = org_id
      and ou.profile_id = other_profile
      and ou.employment_status <> 'terminated'
  ) then
    raise exception 'Recipient is not an active organization member';
  end if;

  select c.id
    into existing_id
  from public.conversations c
  join public.conversation_participants self_cp
    on self_cp.conversation_id = c.id
   and self_cp.profile_id = auth.uid()
  join public.conversation_participants other_cp
    on other_cp.conversation_id = c.id
   and other_cp.profile_id = other_profile
  where c.organization_id = org_id
    and c.type = 'direct'
  limit 1;

  if existing_id is not null then
    body := nullif(trim(coalesce(initial_body, '')), '');
    if body is not null then
      insert into public.messages (conversation_id, organization_id, sender_id, body)
      values (existing_id, org_id, auth.uid(), body);
    end if;
    return existing_id;
  end if;

  insert into public.conversations (organization_id, type, created_by)
  values (org_id, 'direct', auth.uid())
  returning id into new_id;

  insert into public.conversation_participants (conversation_id, organization_id, profile_id, role)
  values
    (new_id, org_id, auth.uid(), 'owner'),
    (new_id, org_id, other_profile, 'member');

  body := nullif(trim(coalesce(initial_body, '')), '');
  if body is not null then
    insert into public.messages (conversation_id, organization_id, sender_id, body)
    values (new_id, org_id, auth.uid(), body);
  end if;

  return new_id;
end;
$$;

revoke all on function public.create_direct_conversation(uuid, text) from public;
grant execute on function public.create_direct_conversation(uuid, text) to authenticated;

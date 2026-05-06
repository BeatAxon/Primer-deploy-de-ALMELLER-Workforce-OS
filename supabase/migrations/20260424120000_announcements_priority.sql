-- =============================================================================
-- announcements: prioridad
-- -----------------------------------------------------------------------------
-- Agregamos priority con tres niveles. El MVP de comunicación interna lo usa
-- para ordenar/destacar anuncios críticos en el feed. 'normal' cubre el caso
-- por defecto; 'high' y 'urgent' se renderizan con tratamiento visual distinto.
-- =============================================================================

alter table public.announcements
  add column if not exists priority varchar(10) not null default 'normal'
    check (priority in ('normal','high','urgent'));

create index if not exists idx_announcements_org_priority
  on public.announcements(organization_id, priority);

-- =============================================================================
-- attendance_logs: soporte para pausas (breaks)
-- -----------------------------------------------------------------------------
-- Agregamos:
--   break_started_at : timestamp de inicio de la pausa actual (null si no hay
--                      pausa activa). Funciona como flag de estado "on_break".
--   break_minutes    : total acumulado de minutos en pausa durante el día.
--                      Cada vez que se termina una pausa, sumamos la delta.
--
-- Motivo: el MVP necesita estado clocked_in | on_break | clocked_out y poder
-- descontar los minutos de pausa al calcular horas trabajadas. Modelamos con
-- dos columnas (start + accumulator) en lugar de una tabla de intervalos para
-- mantener simple el caso 80/20; si más adelante se requiere auditoría de cada
-- pausa individual, se agrega public.attendance_breaks sin tocar esto.
-- =============================================================================

alter table public.attendance_logs
  add column if not exists break_started_at timestamptz,
  add column if not exists break_minutes    integer not null default 0
    check (break_minutes >= 0);

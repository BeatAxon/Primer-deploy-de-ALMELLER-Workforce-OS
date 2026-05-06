-- =============================================================================
-- Cleanup de usuarios demo rotos en auth.users.
-- Correr UNA VEZ en el SQL Editor de Supabase antes de `npm run seed`.
-- El cascade ON DELETE de profiles/organization_users limpia todo lo derivado.
-- =============================================================================

delete from auth.users
where email in (
  'oswaldo@almeller.com',
  'ana.martinez@almeller.com',
  'carlos.lopez@almeller.com',
  'elena.rojas@almeller.com',
  'diego.silva@almeller.com',
  'paula.vera@almeller.com'
);

-- Por si quedaron filas huérfanas (no debería pasar con los FK ON DELETE CASCADE).
delete from public.profiles
where email in (
  'oswaldo@almeller.com',
  'ana.martinez@almeller.com',
  'carlos.lopez@almeller.com',
  'elena.rojas@almeller.com',
  'diego.silva@almeller.com',
  'paula.vera@almeller.com'
);

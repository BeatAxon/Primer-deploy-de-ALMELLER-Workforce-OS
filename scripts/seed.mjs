#!/usr/bin/env node
/**
 * ALMELLER Workforce OS — seed de datos demo.
 *
 * Flujo robusto:
 *   1) Purga los usuarios demo (vía RPC SQL). Limpia estado inconsistente
 *      dejado por seeds previos.
 *   2) Crea cada usuario vía Admin API (único método oficial confiable).
 *   3) Escribe data de negocio con service_role.
 *
 * NO usa listUsers(): esa llamada falla cuando hay filas rotas en auth.users.
 *
 * Uso:
 *   node scripts/seed.mjs
 */

import { readFileSync } from "node:fs"
import { createClient } from "@supabase/supabase-js"

// ---------- cargar .env.local ------------------------------------------------
function loadEnv(path) {
  const txt = readFileSync(path, "utf8")
  const out = {}
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const eq = line.indexOf("=")
    if (eq < 0) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    out[key] = val
  }
  return out
}

const env = loadEnv(".env.local")
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE = env.SUPABASE_SERVICE_ROLE_KEY

console.log("─ Ambiente ───────────────────────────────────────────────")
console.log("NEXT_PUBLIC_SUPABASE_URL     :", SUPABASE_URL || "(VACÍO)")
console.log(
  "SUPABASE_SERVICE_ROLE_KEY    :",
  SERVICE_ROLE
    ? `presente · len=${SERVICE_ROLE.length} · tail=…${SERVICE_ROLE.slice(-6)}`
    : "(VACÍO — falta en .env.local)"
)
console.log("──────────────────────────────────────────────────────────\n")

if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error("✗ Faltan variables en .env.local. Abortando.")
  process.exit(1)
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false, autoRefreshToken: false },
})

// ---------- constantes demo --------------------------------------------------
const ORG_ID = "00000000-0000-0000-0000-000000000001"
const PASSWORD = "AlmellerDemo2026!"

const DEPARTMENTS = [
  { id: "10000000-0000-0000-0000-000000000001", name: "Dirección" },
  { id: "10000000-0000-0000-0000-000000000002", name: "Recursos Humanos" },
  { id: "10000000-0000-0000-0000-000000000003", name: "Tecnología" },
  { id: "10000000-0000-0000-0000-000000000004", name: "Operaciones" },
]

const DEMO_USERS = [
  { email: "oswaldo@almeller.com",      first: "Oswaldo", last: "Jácome",   role: "owner",    dept: "Dirección",        title: "CEO",                hire: "2022-01-15", status: "active"   },
  { email: "ana.martinez@almeller.com", first: "Ana",     last: "Martínez", role: "hr_manager",       dept: "Recursos Humanos", title: "HR Manager",         hire: "2023-03-01", status: "active"   },
  { email: "carlos.lopez@almeller.com", first: "Carlos",  last: "López",    role: "manager",  dept: "Tecnología",       title: "Tech Lead",          hire: "2023-06-12", status: "active"   },
  { email: "elena.rojas@almeller.com",  first: "Elena",   last: "Rojas",    role: "employee", dept: "Tecnología",       title: "Senior Engineer",    hire: "2024-02-05", status: "active"   },
  { email: "diego.silva@almeller.com",  first: "Diego",   last: "Silva",    role: "manager",  dept: "Operaciones",      title: "Operations Manager", hire: "2023-09-20", status: "active"   },
  { email: "paula.vera@almeller.com",   first: "Paula",   last: "Vera",     role: "employee", dept: "Operaciones",      title: "Operations Analyst", hire: "2025-01-10", status: "on_leave" },
]

// ---------- helpers ----------------------------------------------------------
function die(step, err) {
  console.error(`\n✗ FALLO EN: ${step}`)
  console.error("  mensaje :", err?.message ?? String(err))
  if (err?.code) console.error("  code    :", err.code)
  if (err?.status) console.error("  status  :", err.status)
  if (err?.details) console.error("  details :", err.details)
  if (err?.hint) console.error("  hint    :", err.hint)
  process.exit(1)
}

// ---------- main -------------------------------------------------------------
async function main() {
  // 1. Ping -------------------------------------------------------------------
  console.log("[1/7] Verificando conexión a Supabase…")
  {
    const { error } = await admin.from("organizations").select("id").limit(1)
    if (error) die("SELECT organizations (conexión/keys inválidas)", error)
    console.log("      ✓ conexión OK")
  }

  // 2. Purgar usuarios demo rotos --------------------------------------------
  console.log("[2/7] Purgando usuarios demo (RPC admin_reset_demo_users)…")
  {
    const emails = DEMO_USERS.map((u) => u.email)
    const { data, error } = await admin.rpc("admin_reset_demo_users", {
      emails,
    })
    if (error) {
      if (/function .* does not exist/i.test(error.message)) {
        console.error(
          "\n✗ La función RPC admin_reset_demo_users no existe en el proyecto."
        )
        console.error(
          "  Aplica la migración primero:   supabase db push\n"
        )
      }
      die("rpc admin_reset_demo_users", error)
    }
    console.log(`      ✓ filas eliminadas de auth.users: ${data ?? 0}`)
  }

  // 3. Crear usuarios via Admin API ------------------------------------------
  console.log("[3/7] Creando usuarios via Admin API (createUser)…")
  const idByEmail = {}
  for (const u of DEMO_USERS) {
    const { data, error } = await admin.auth.admin.createUser({
      email: u.email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { first_name: u.first, last_name: u.last },
    })
    if (error) die(`auth.admin.createUser(${u.email})`, error)
    idByEmail[u.email] = data.user.id
    console.log(`      ✓ ${u.email}  →  id=${data.user.id}`)
  }

  // 4. Organización -----------------------------------------------------------
  console.log("[4/7] Organización…")
  {
    const { error } = await admin.from("organizations").upsert({
      id: ORG_ID,
      name: "Almeller Asesores",
      slug: "almeller",
      domain: "almeller.com",
      plan: "enterprise",
    })
    if (error) die("organizations.upsert", error)
    console.log("      ✓ Almeller Asesores")
  }

  // 5. Departamentos ----------------------------------------------------------
  console.log("[5/7] Departamentos…")
  {
    const rows = DEPARTMENTS.map((d) => ({
      id: d.id,
      organization_id: ORG_ID,
      name: d.name,
    }))
    const { error } = await admin.from("departments").upsert(rows)
    if (error) die("departments.upsert", error)
    console.log(`      ✓ ${rows.length} departamentos`)
  }

  // 6. Profiles + organization_users -----------------------------------------
  console.log("[6/7] Profiles + membresías…")
  const deptIdByName = Object.fromEntries(DEPARTMENTS.map((d) => [d.name, d.id]))
  for (const u of DEMO_USERS) {
    const id = idByEmail[u.email]

    const { error: pErr } = await admin.from("profiles").upsert({
      id,
      email: u.email,
      first_name: u.first,
      last_name: u.last,
      current_organization_id: ORG_ID,
    })
    if (pErr) die(`profiles.upsert(${u.email})`, pErr)

    const { error: ouErr } = await admin
      .from("organization_users")
      .upsert(
        {
          organization_id: ORG_ID,
          profile_id: id,
          role: u.role,
          department_id: deptIdByName[u.dept] ?? null,
          job_title: u.title,
          employment_status: u.status,
          hire_date: u.hire,
        },
        { onConflict: "organization_id,profile_id" }
      )
    if (ouErr) die(`organization_users.upsert(${u.email})`, ouErr)
    console.log(`      ✓ ${u.email}  (${u.role}, ${u.dept})`)
  }

  // 7. Managers ---------------------------------------------------------------
  console.log("[7/7] Asignación de managers…")
  const managerMap = [
    { emp: "elena.rojas@almeller.com", mgr: "carlos.lopez@almeller.com" },
    { emp: "paula.vera@almeller.com",  mgr: "diego.silva@almeller.com"  },
  ]
  for (const { emp, mgr } of managerMap) {
    const { error } = await admin
      .from("organization_users")
      .update({ manager_id: idByEmail[mgr] })
      .eq("organization_id", ORG_ID)
      .eq("profile_id", idByEmail[emp])
    if (error) die(`manager ${emp} → ${mgr}`, error)
    console.log(`      ✓ ${emp}  ↳ reporta a  ${mgr}`)
  }

  console.log("\n═══════════════════════════════════════════════════════════")
  console.log("✓ Seed completo")
  console.log("═══════════════════════════════════════════════════════════")
  console.log("Password demo:", PASSWORD)
  console.log("Usuarios:")
  for (const u of DEMO_USERS) console.log(`  ${u.email}  (${u.role})`)
}

main().catch((e) => die("unexpected", e))

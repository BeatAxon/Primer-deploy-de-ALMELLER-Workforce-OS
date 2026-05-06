import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership } from "@/lib/auth/session"

export type MeetingProvider = "internal" | "google" | "microsoft"
export type RsvpResponse = "pending" | "accepted" | "declined" | "tentative"

export type Participant = {
  profile_id: string
  response: RsvpResponse
  profile: { first_name: string | null; last_name: string | null; email: string } | null
}

export type Meeting = {
  id: string
  organization_id: string
  organizer_id: string
  title: string
  description: string | null
  starts_at: string
  ends_at: string
  location: string | null
  external_event_url: string | null
  provider: MeetingProvider | null
  created_at: string
  organizer: { first_name: string | null; last_name: string | null; email: string } | null
  participants: Participant[]
}

const SELECT = `
  id, organization_id, organizer_id, title, description,
  starts_at, ends_at, location, external_event_url, provider, created_at,
  organizer:profiles!meetings_organizer_id_fkey ( first_name, last_name, email ),
  participants:meeting_participants (
    profile_id, response,
    profile:profiles!meeting_participants_profile_id_fkey ( first_name, last_name, email )
  )
`

// -----------------------------------------------------------------------------
// listMeetings — reuniones de la org activa. RLS ya filtra por organización.
// scope=upcoming devuelve las que aún no terminan; past las ya cerradas.
// -----------------------------------------------------------------------------
export async function listMeetings(
  scope: "upcoming" | "past" = "upcoming"
): Promise<Meeting[]> {
  await requireMembership()
  const supabase = await createClient()
  const nowISO = new Date().toISOString()

  let q = supabase.from("meetings").select(SELECT)
  if (scope === "upcoming") {
    q = q.gte("ends_at", nowISO).order("starts_at", { ascending: true })
  } else {
    q = q.lt("ends_at", nowISO).order("starts_at", { ascending: false })
  }

  const { data, error } = await q.returns<Meeting[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

// -----------------------------------------------------------------------------
// listInviteesPool — miembros activos de la organización para el selector.
// -----------------------------------------------------------------------------
export async function listInviteesPool(): Promise<
  { profile_id: string; name: string; email: string }[]
> {
  await requireMembership()
  const supabase = await createClient()
  type Row = {
    profile_id: string
    profile: { first_name: string | null; last_name: string | null; email: string } | null
  }
  const { data, error } = await supabase
    .from("organization_users")
    .select(
      `profile_id, profile:profiles!organization_users_profile_id_fkey ( first_name, last_name, email )`
    )
    .neq("employment_status", "terminated")
    .returns<Row[]>()
  if (error) throw new Error(error.message)

  return (data ?? [])
    .map((r) => {
      const name =
        `${r.profile?.first_name ?? ""} ${r.profile?.last_name ?? ""}`.trim() ||
        r.profile?.email ||
        r.profile_id
      return { profile_id: r.profile_id, name, email: r.profile?.email ?? "" }
    })
    .sort((a, b) => a.name.localeCompare(b.name, "es"))
}

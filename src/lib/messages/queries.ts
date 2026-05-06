import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership } from "@/lib/auth/session"
import { buildConversationTitle } from "./domain.ts"

export type MessageSender = {
  first_name: string | null
  last_name: string | null
  email: string
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  kind: "text" | "system"
  created_at: string
  sender: MessageSender | null
}

export type ConversationParticipant = {
  profile_id: string
  role: "owner" | "member"
  last_read_at: string | null
  profile: MessageSender | null
}

export type Conversation = {
  id: string
  type: "direct" | "group" | "department"
  title: string | null
  created_by: string
  latest_message_at: string | null
  created_at: string
  updated_at: string
  participants: ConversationParticipant[]
  displayTitle: string
  latestMessage: Pick<Message, "body" | "created_at" | "sender_id"> | null
}

export type Recipient = {
  profile_id: string
  name: string
  email: string
  job_title: string | null
}

type ConversationRow = Omit<Conversation, "displayTitle" | "latestMessage"> & {
  participants: ConversationParticipant[] | null
}

export async function listConversations(): Promise<Conversation[]> {
  const session = await requireMembership()
  const supabase = await createClient()

  const { data: memberships, error: memberError } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("organization_id", session.organizationId)
    .eq("profile_id", session.userId)
    .returns<Array<{ conversation_id: string }>>()

  if (memberError) throw new Error(memberError.message)
  const ids = Array.from(new Set((memberships ?? []).map((row) => row.conversation_id)))
  if (ids.length === 0) return []

  const [conversationRes, latestRes] = await Promise.all([
    supabase
      .from("conversations")
      .select(
        `
        id, type, title, created_by, latest_message_at, created_at, updated_at,
        participants:conversation_participants (
          profile_id, role, last_read_at,
          profile:profiles!conversation_participants_profile_id_fkey (
            first_name, last_name, email
          )
        )
      `
      )
      .in("id", ids)
      .order("latest_message_at", { ascending: false, nullsFirst: false })
      .order("updated_at", { ascending: false })
      .returns<ConversationRow[]>(),
    supabase
      .from("messages")
      .select("conversation_id, body, created_at, sender_id")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false })
      .returns<Array<Pick<Message, "conversation_id" | "body" | "created_at" | "sender_id">>>(),
  ])

  if (conversationRes.error) throw new Error(conversationRes.error.message)
  if (latestRes.error) throw new Error(latestRes.error.message)

  const latestByConversation = new Map<string, Conversation["latestMessage"]>()
  for (const message of latestRes.data ?? []) {
    if (!latestByConversation.has(message.conversation_id)) {
      latestByConversation.set(message.conversation_id, message)
    }
  }

  return (conversationRes.data ?? []).map((conversation) => {
    const participants = conversation.participants ?? []
    return {
      ...conversation,
      participants,
      displayTitle:
        conversation.title ??
        buildConversationTitle(
          participants.map((participant) => ({
            profileId: participant.profile_id,
            name:
              `${participant.profile?.first_name ?? ""} ${participant.profile?.last_name ?? ""}`.trim() ||
              participant.profile?.email ||
              participant.profile_id,
            isSelf: participant.profile_id === session.userId,
          }))
        ),
      latestMessage: latestByConversation.get(conversation.id) ?? null,
    }
  })
}

export async function listMessages(conversationId: string): Promise<Message[]> {
  await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("messages")
    .select(
      `
      id, conversation_id, sender_id, body, kind, created_at,
      sender:profiles!messages_sender_id_fkey ( first_name, last_name, email )
    `
    )
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .returns<Message[]>()

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function listRecipients(): Promise<Recipient[]> {
  const session = await requireMembership()
  const supabase = await createClient()
  type Row = {
    profile_id: string
    job_title: string | null
    profile: MessageSender | null
  }

  const { data, error } = await supabase
    .from("organization_users")
    .select(
      `
      profile_id, job_title,
      profile:profiles!organization_users_profile_id_fkey (
        first_name, last_name, email
      )
    `
    )
    .eq("organization_id", session.organizationId)
    .neq("profile_id", session.userId)
    .neq("employment_status", "terminated")
    .order("created_at", { ascending: true })
    .returns<Row[]>()

  if (error) throw new Error(error.message)

  return (data ?? [])
    .map((row) => ({
      profile_id: row.profile_id,
      name:
        `${row.profile?.first_name ?? ""} ${row.profile?.last_name ?? ""}`.trim() ||
        row.profile?.email ||
        row.profile_id,
      email: row.profile?.email ?? "",
      job_title: row.job_title,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"))
}

"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import { canStartDirectConversation, normalizeMessageBody } from "@/lib/messages/domain"

export type MessageActionState = {
  ok: boolean
  error: string | null
  conversationId?: string
}

export async function startDirectConversation(
  _prev: MessageActionState,
  formData: FormData
): Promise<MessageActionState> {
  const session = await requireMembership()
  const recipientId = String(formData.get("recipient_id") ?? "")
  const initialBody = normalizeMessageBody(String(formData.get("initial_body") ?? ""))

  if (!canStartDirectConversation(session.userId, recipientId)) {
    return { ok: false, error: "Selecciona un destinatario válido." }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("create_direct_conversation", {
    other_profile: recipientId,
    initial_body: initialBody,
  })

  if (error || !data) {
    return { ok: false, error: error?.message ?? "No se pudo crear la conversación." }
  }

  revalidatePath("/messages")
  return { ok: true, error: null, conversationId: data }
}

export async function sendMessage(
  _prev: MessageActionState,
  formData: FormData
): Promise<MessageActionState> {
  const session = await requireMembership()
  const conversationId = String(formData.get("conversation_id") ?? "")
  const body = normalizeMessageBody(String(formData.get("body") ?? ""))

  if (!conversationId) return { ok: false, error: "Conversación inválida." }
  if (!body) return { ok: false, error: "Escribe un mensaje antes de enviarlo." }

  const supabase = await createClient()
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    organization_id: session.organizationId,
    sender_id: session.userId,
    body,
  })

  if (error) return { ok: false, error: error.message }

  await supabase
    .from("conversation_participants")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("profile_id", session.userId)

  revalidatePath("/messages")
  return { ok: true, error: null, conversationId }
}

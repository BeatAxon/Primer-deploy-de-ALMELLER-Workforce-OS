"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, MessageSquarePlus, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Recipient } from "@/lib/messages/queries"
import {
  sendMessage,
  startDirectConversation,
  type MessageActionState,
} from "../actions"

const initial: MessageActionState = { ok: false, error: null }

export function StartConversationForm({ recipients }: { recipients: Recipient[] }) {
  const router = useRouter()
  const [state, formAction, pending] = useActionState(startDirectConversation, initial)
  const [recipientId, setRecipientId] = useState(recipients[0]?.profile_id ?? "")

  useEffect(() => {
    if (state.ok && state.conversationId) {
      router.replace(`/messages?conversation=${state.conversationId}`)
    }
  }, [router, state.conversationId, state.ok])

  return (
    <form action={formAction} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="grid gap-2 md:grid-cols-[1fr_auto]">
        <select
          name="recipient_id"
          value={recipientId}
          onChange={(event) => setRecipientId(event.target.value)}
          disabled={pending || recipients.length === 0}
          className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        >
          {recipients.length === 0 ? (
            <option value="">Sin destinatarios activos</option>
          ) : (
            recipients.map((recipient) => (
              <option key={recipient.profile_id} value={recipient.profile_id}>
                {recipient.name} · {recipient.email}
              </option>
            ))
          )}
        </select>
        <Button type="submit" disabled={pending || !recipientId} className="bg-blue-600 text-white hover:bg-blue-700">
          <MessageSquarePlus className="mr-2 h-4 w-4" />
          Abrir chat
        </Button>
      </div>
      <Input
        name="initial_body"
        placeholder="Mensaje inicial opcional"
        disabled={pending || recipients.length === 0}
      />
      {state.error && <FormError text={state.error} />}
    </form>
  )
}

export function SendMessageForm({ conversationId }: { conversationId: string }) {
  const [state, formAction, pending] = useActionState(sendMessage, initial)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok) formRef.current?.reset()
  }, [state.ok])

  return (
    <form ref={formRef} action={formAction} className="space-y-2 border-t border-slate-200 bg-white p-4">
      <input type="hidden" name="conversation_id" value={conversationId} />
      <div className="flex items-end gap-2">
        <textarea
          name="body"
          rows={2}
          placeholder="Escribe un mensaje interno..."
          disabled={pending}
          className="min-h-12 flex-1 resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
        <Button type="submit" disabled={pending} className="h-12 bg-blue-600 text-white hover:bg-blue-700">
          <Send className="h-4 w-4" />
          <span className="sr-only">Enviar</span>
        </Button>
      </div>
      {state.error && <FormError text={state.error} />}
    </form>
  )
}

function FormError({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{text}</span>
    </div>
  )
}

import Link from "next/link"
import { MessageSquareText, UsersRound } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireMembership } from "@/lib/auth/session"
import {
  listConversations,
  listMessages,
  listRecipients,
  type Conversation,
  type Message,
} from "@/lib/messages/queries"
import { SendMessageForm, StartConversationForm } from "./_components/MessageForms"

export const dynamic = "force-dynamic"

type SearchParams = Promise<{ conversation?: string }>

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?"
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function senderName(message: Message) {
  return (
    `${message.sender?.first_name ?? ""} ${message.sender?.last_name ?? ""}`.trim() ||
    message.sender?.email ||
    "Usuario"
  )
}

export default async function MessagesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireMembership()
  const sp = await searchParams

  const [conversations, recipients] = await Promise.all([
    listConversations(),
    listRecipients(),
  ])
  const selectedConversation =
    conversations.find((conversation) => conversation.id === sp.conversation) ??
    conversations[0] ??
    null
  const messages = selectedConversation ? await listMessages(selectedConversation.id) : []

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Mensajería interna</h2>
        <p className="text-slate-500">
          Conversaciones 1 a 1 entre usuarios activos de la organización.
        </p>
      </div>

      <div className="grid gap-6 xl:min-h-[680px] xl:grid-cols-[360px_1fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <UsersRound className="h-5 w-5 text-blue-600" />
              Conversaciones
            </CardTitle>
            <CardDescription>
              {conversations.length === 0
                ? "Todavía no tienes conversaciones."
                : `${conversations.length} conversaciones visibles.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <StartConversationForm recipients={recipients} />
            {conversations.length === 0 ? (
              <EmptyConversations />
            ) : (
              <div className="space-y-2">
                {conversations.map((conversation) => (
                  <ConversationLink
                    key={conversation.id}
                    conversation={conversation}
                    active={conversation.id === selectedConversation?.id}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex min-h-[560px] flex-col overflow-hidden border-slate-200 shadow-sm xl:min-h-[680px]">
          {selectedConversation ? (
            <>
              <div className="border-b border-slate-200 px-5 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {selectedConversation.displayTitle}
                    </h3>
                    <p className="text-sm text-slate-500">
                      {selectedConversation.participants.length} participantes · Directo
                    </p>
                  </div>
                  <Badge className="bg-brand-gold-soft text-brand-navy hover:bg-brand-gold-soft">Preparado para Realtime</Badge>
                </div>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-3 sm:p-5">
                {messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-6 text-center text-sm text-slate-500">
                    Aún no hay mensajes en este hilo. Envía el primero para dejar trazabilidad operativa.
                  </div>
                ) : (
                  messages.map((message) => {
                    const mine = message.sender_id === session.userId
                    return (
                      <div key={message.id} className={mine ? "flex justify-end" : "flex justify-start"}>
                        <div
                          className={
                            "max-w-[88%] rounded-lg px-4 py-3 shadow-sm sm:max-w-[78%] " +
                            (mine ? "bg-brand-navy text-white" : "border border-slate-200 bg-white text-slate-900")
                          }
                        >
                          <div className={mine ? "text-xs text-slate-300" : "text-xs text-slate-500"}>
                            {mine ? "Tú" : senderName(message)} · {formatWhen(message.created_at)}
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{message.body}</p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              <SendMessageForm conversationId={selectedConversation.id} />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8">
              <div className="max-w-md text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-brand-gold-soft text-brand-navy ring-1 ring-brand-gold/20">
                  <MessageSquareText className="h-7 w-7" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">Selecciona o crea una conversación</h3>
                <p className="mt-2 text-sm text-slate-500">
                  Abre un chat 1 a 1 con otro miembro activo de tu organización.
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

function ConversationLink({
  conversation,
  active,
}: {
  conversation: Conversation
  active: boolean
}) {
  return (
    <Link
      href={`/messages?conversation=${conversation.id}`}
      className={
        "flex items-start gap-3 rounded-lg border px-3 py-3 transition-colors " +
        (active ? "border-brand-gold/30 bg-brand-navy text-white" : "border-slate-200 bg-white hover:border-brand-gold/40 hover:bg-brand-gold-soft/40")
      }
    >
      <Avatar className="h-10 w-10 border border-brand-gold/30">
        <AvatarFallback className={active ? "bg-white text-brand-navy" : "bg-brand-gold-soft text-brand-navy"}>
          {initials(conversation.displayTitle)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold">{conversation.displayTitle}</p>
          <span className={active ? "text-[11px] text-slate-300" : "text-[11px] text-slate-400"}>
            {formatWhen(conversation.latest_message_at ?? conversation.updated_at)}
          </span>
        </div>
        <p className={active ? "mt-1 truncate text-xs text-slate-300" : "mt-1 truncate text-xs text-slate-500"}>
          {conversation.latestMessage?.body ?? "Sin mensajes todavía"}
        </p>
      </div>
    </Link>
  )
}

function EmptyConversations() {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gold-soft ring-1 ring-brand-gold/20">
        <MessageSquareText className="h-7 w-7 text-brand-navy" />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-900">Sin conversaciones activas</p>
      <p className="mt-1 text-sm text-slate-500">
        Inicia un hilo 1 a 1 para coordinar asuntos internos con trazabilidad.
      </p>
    </div>
  )
}

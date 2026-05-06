export type ConversationParticipantSummary = {
  profileId: string
  name: string
  isSelf: boolean
}

export function normalizeMessageBody(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

export function canStartDirectConversation(currentUserId: string, otherUserId: string): boolean {
  return currentUserId.length > 0 && otherUserId.length > 0 && currentUserId !== otherUserId
}

export function buildConversationTitle(participants: ConversationParticipantSummary[]): string {
  const others = participants.filter((participant) => !participant.isSelf)
  if (others.length === 0) return "Conversación personal"
  if (others.length === 1) return others[0].name
  return others.map((participant) => participant.name).join(", ")
}

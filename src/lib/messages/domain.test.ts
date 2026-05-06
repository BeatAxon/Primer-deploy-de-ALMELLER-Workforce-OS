import assert from "node:assert/strict"

import {
  buildConversationTitle,
  canStartDirectConversation,
  normalizeMessageBody,
} from "./domain.ts"

assert.equal(normalizeMessageBody("  Hola equipo  "), "Hola equipo")
assert.equal(normalizeMessageBody(""), null)
assert.equal(normalizeMessageBody(" ".repeat(10)), null)

assert.equal(canStartDirectConversation("user-1", "user-2"), true)
assert.equal(canStartDirectConversation("user-1", "user-1"), false)

assert.equal(
  buildConversationTitle([
    { profileId: "user-1", name: "Ana Martinez", isSelf: true },
    { profileId: "user-2", name: "Carlos Lopez", isSelf: false },
  ]),
  "Carlos Lopez"
)

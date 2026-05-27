const ROOM_ID_PATTERN = /^[a-zA-Z0-9_-]{6,32}$/

export function isValidRoomId(roomId) {
  return typeof roomId === "string" && ROOM_ID_PATTERN.test(roomId)
}

export function generateRoomId() {
  const segment = crypto.randomUUID().replace(/-/g, "").slice(0, 8)
  return `room-${segment}`
}

export function normalizeRoomInput(value) {
  return value.trim()
}

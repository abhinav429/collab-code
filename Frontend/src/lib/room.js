const ROOM_ID_PATTERN = /^[a-zA-Z0-9_-]{6,32}$/

export function isValidRoomId(roomId) {
  return typeof roomId === "string" && ROOM_ID_PATTERN.test(roomId)
}

/** Random segment safe on HTTP (ALB without TLS) — randomUUID needs a secure context. */
function randomSegment(length = 8) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    try {
      return crypto.randomUUID().replace(/-/g, "").slice(0, length)
    } catch {
      // insecure context (e.g. http://*.elb.amazonaws.com)
    }
  }
  let out = ""
  while (out.length < length) {
    out += Math.random().toString(36).slice(2)
  }
  return out.slice(0, length)
}

export function generateRoomId() {
  return `room-${randomSegment(8)}`
}

export function normalizeRoomInput(value) {
  return value.trim()
}

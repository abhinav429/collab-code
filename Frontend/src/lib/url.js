export function readAppParams() {
  const search = new URLSearchParams(window.location.search)
  return {
    room: search.get("room")?.trim() || "",
    username: search.get("username")?.trim() || "",
  }
}

export function setAppUrl({ room, username }) {
  const params = new URLSearchParams()
  if (room) params.set("room", room)
  if (username) params.set("username", username)
  const query = params.toString()
  const next = query ? `?${query}` : window.location.pathname
  window.history.pushState({}, "", next)
  window.dispatchEvent(new Event("appurlchange"))
}

export function buildInviteUrl(roomId) {
  const params = new URLSearchParams({ room: roomId })
  return `${window.location.origin}${window.location.pathname}?${params.toString()}`
}

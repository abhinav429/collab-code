export function readAppParams() {
  const search = new URLSearchParams(window.location.search)
  return {
    room: search.get("room")?.trim() || "",
    username: search.get("username")?.trim() || "",
  }
}

export function setAppUrl({ room, username }) {
  const url = new URL(window.location.href)
  url.search = ""
  if (room) url.searchParams.set("room", room)
  if (username) url.searchParams.set("username", username)
  const next = url.search ? `${url.pathname}${url.search}` : url.pathname
  window.history.pushState({}, "", next)
  window.dispatchEvent(new Event("appurlchange"))
}

export function buildInviteUrl(roomId) {
  const params = new URLSearchParams({ room: roomId })
  return `${window.location.origin}${window.location.pathname}?${params.toString()}`
}

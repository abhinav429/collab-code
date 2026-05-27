const AWARENESS_STYLE_ID = "collab-code-awareness-styles"

function hslColor(hue, sat, light) {
  return `hsl(${hue} ${sat}% ${light}%)`
}

function baseColorForClientId(clientId, attempt = 0) {
  const seed = Number(clientId) + attempt * 9973
  const hue = ((seed * 137.508) % 360 + 360) % 360
  const sat = 72 + (Math.abs(seed) % 12)
  const light = 54 + (Math.abs(Math.floor(seed / 11)) % 10)
  return hslColor(Number(hue.toFixed(2)), sat, light)
}

/**
 * Build a deterministic, collision-free color map for currently active client IDs.
 * Ensures no two visible users share the same color in a session.
 */
export function getDistinctClientColorMap(clientIds) {
  const sorted = Array.from(new Set(clientIds)).sort((a, b) => Number(a) - Number(b))
  const used = new Set()
  const map = new Map()

  for (const clientId of sorted) {
    let attempt = 0
    let color = baseColorForClientId(clientId, attempt)
    while (used.has(color) && attempt < 360) {
      attempt += 1
      color = baseColorForClientId(clientId, attempt)
    }
    used.add(color)
    map.set(clientId, color)
  }

  return map
}

export function colorForUsername(username) {
  const name = username?.trim() || "guest"
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = ((Math.abs(hash) * 137.508) % 360).toFixed(2)
  return hslColor(hue, 78, 58)
}

export function buildUserPresence(username) {
  const name = username.trim()
  return {
    username: name,
    color: colorForUsername(name),
  }
}

/** Clear local presence and remote cursor data on leave/unload. */
export function clearUserPresence(awareness) {
  if (awareness.getLocalState() === null) return
  awareness.setLocalStateField("selection", null)
  awareness.setLocalState(null)
}

/** Update only the user field — preserves Monaco selection in awareness. */
export function publishUserPresence(awareness, username) {
  if (awareness.getLocalState() === null) {
    awareness.setLocalState({ user: buildUserPresence(username) })
    return
  }
  awareness.setLocalStateField("user", buildUserPresence(username))
}

function escapeCssContent(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')
}

/** Per-client Monaco remote selection/cursor colors (y-monaco). */
export function syncAwarenessStyles(awareness) {
  let el = document.getElementById(AWARENESS_STYLE_ID)
  if (!el) {
    el = document.createElement("style")
    el.id = AWARENESS_STYLE_ID
    document.head.appendChild(el)
  }

  const clientIds = Array.from(awareness.getStates().keys())
  const colorMap = getDistinctClientColorMap(clientIds)

  const rules = []
  for (const [clientId, state] of awareness.getStates()) {
    if (clientId === awareness.clientID) continue

    const name = state?.user?.username
    const color = colorMap.get(clientId) || colorForUsername(name)
    if (!color) continue

    const label = escapeCssContent(name || "Guest")
    rules.push(`
      .yRemoteSelection-${clientId},
      .yRemoteSelectionHead-${clientId} {
        --user-color: ${color};
      }
      .yRemoteSelectionHead-${clientId}::after {
        content: "${label}";
      }
    `)
  }

  el.textContent = rules.join("\n")
}

export function removeAwarenessStyles() {
  document.getElementById(AWARENESS_STYLE_ID)?.remove()
}

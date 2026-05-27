import {
  colorForUsername,
  buildUserPresence,
  getDistinctClientColorMap,
} from "./presence.js"
import { removeAwarenessStates } from "y-protocols/awareness"

/** Re-broadcast presence to peers (Yjs awareness renews ~every 15s by default). */
export const PRESENCE_HEARTBEAT_MS = 2000

/** Refresh Online list from local awareness map. */
export const ONLINE_SYNC_MS = 400

/** Extra syncs right after connect so the host tab picks up joiners quickly. */
export const PRESENCE_BOOTSTRAP_DELAYS_MS = [0, 150, 400, 1000, 2000]

/**
 * If a peer has not refreshed awareness within this window, treat them as offline.
 * Slightly above heartbeat interval so active users are never dropped by mistake.
 */
export const PRESENCE_STALE_MS = 6000

function sameUserList(a, b) {
  if (a.length !== b.length) return false
  return a.every(
    (user, i) =>
      user.username === b[i]?.username &&
      user.clientId === b[i]?.clientId &&
      user.color === b[i]?.color,
  )
}

function isActivePeer(awareness, clientId, now) {
  if (clientId === awareness.clientID) return true

  const meta = awareness.meta.get(clientId)
  if (!meta) return false

  return now - meta.lastUpdated <= PRESENCE_STALE_MS
}

/**
 * Collect unique online users from Yjs awareness states.
 * Filters stale peers. Always includes the current user with stable color.
 */
export function collectOnlineUsers(awareness, currentUsername) {
  const usersByName = new Map()
  const now = Date.now()
  const self = currentUsername?.trim()
  const selfPresence = self ? buildUserPresence(self) : null

  const activeClientIds = []
  for (const [clientId, state] of awareness.getStates()) {
    const name = state?.user?.username?.trim()
    if (!name) continue
    if (!isActivePeer(awareness, clientId, now)) continue
    activeClientIds.push(clientId)
  }
  if (awareness.clientID != null) activeClientIds.push(awareness.clientID)
  const colorMap = getDistinctClientColorMap(activeClientIds)

  for (const [clientId, state] of awareness.getStates()) {
    const name = state?.user?.username?.trim()
    if (!name) continue
    if (!isActivePeer(awareness, clientId, now)) continue

    usersByName.set(name, {
      username: name,
      color: colorMap.get(clientId) || colorForUsername(name),
      clientId,
    })
  }

  if (selfPresence) {
    usersByName.set(selfPresence.username, {
      ...selfPresence,
      color: colorMap.get(awareness.clientID) || selfPresence.color,
      clientId: awareness.clientID,
      isSelf: true,
    })
  }

  return Array.from(usersByName.values()).sort((a, b) => {
    if (a.isSelf) return -1
    if (b.isSelf) return 1
    return a.username.localeCompare(b.username)
  })
}

export function mergeOnlineUsers(prev, next) {
  return sameUserList(prev, next) ? prev : next
}

/**
 * Remove remote awareness entries that should no longer render cursors:
 * - stale peers (no heartbeat)
 * - orphaned selection-only states (user gone but cursor data remains)
 */
export function pruneRemoteAwarenessStates(awareness) {
  const now = Date.now()
  const toRemove = []

  for (const [clientId, state] of awareness.getStates()) {
    if (clientId === awareness.clientID) continue

    const name = state?.user?.username?.trim()
    const isStale = !isActivePeer(awareness, clientId, now)

    if (!name || isStale) {
      toRemove.push(clientId)
    }
  }

  if (toRemove.length > 0) {
    removeAwarenessStates(awareness, toRemove, "remote-prune")
  }
}

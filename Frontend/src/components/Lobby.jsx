import { useState } from "react"
import { generateRoomId, isValidRoomId, normalizeRoomInput } from "../lib/room.js"
import { setAppUrl } from "../lib/url.js"

export default function Lobby() {
  const [username, setUsername] = useState("")
  const [roomInput, setRoomInput] = useState("")
  const [error, setError] = useState("")

  const submit = (mode) => {
    const name = username.trim()
    if (!name) {
      setError("Enter a display name to continue.")
      return
    }

    if (mode === "create") {
      try {
        const roomId = generateRoomId()
        setError("")
        setAppUrl({ room: roomId, username: name })
      } catch (err) {
        setError("Could not create a room. Try again or refresh the page.")
        console.error("create room failed", err)
      }
      return
    }

    const roomId = normalizeRoomInput(roomInput)
    if (!isValidRoomId(roomId)) {
      setError("Room code must be 6–32 characters (letters, numbers, _ or -).")
      return
    }

    setError("")
    setAppUrl({ room: roomId, username: name })
  }

  return (
    <main className="min-h-screen w-full bg-gray-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8">
        <header className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-amber-50 tracking-tight">
            Collab Code
          </h1>
          <p className="text-gray-400 text-sm">
            Real-time collaborative code editor. Create a room or join with a
            code.
          </p>
        </header>

        <div className="rounded-xl border border-gray-800 bg-gray-900/80 p-6 space-y-4">
          <label className="block space-y-1">
            <span className="text-sm text-gray-300">Display name</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Abhinav"
              autoComplete="username"
              className="w-full p-2.5 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:border-amber-200"
            />
          </label>

          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() => submit("create")}
            className="w-full p-2.5 rounded-lg bg-amber-50 text-gray-950 font-semibold hover:bg-amber-100 transition-colors"
          >
            Create new room
          </button>

          <div className="flex items-center gap-3 text-gray-500 text-xs uppercase">
            <span className="flex-1 h-px bg-gray-800" />
            or join existing
            <span className="flex-1 h-px bg-gray-800" />
          </div>

          <label className="block space-y-1">
            <span className="text-sm text-gray-300">Room code</span>
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value)}
              placeholder="e.g. room-a1b2c3d4"
              className="w-full p-2.5 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:border-amber-200"
            />
          </label>

          <button
            type="button"
            onClick={() => submit("join")}
            className="w-full p-2.5 rounded-lg border border-gray-600 text-amber-50 font-semibold hover:bg-gray-800 transition-colors"
          >
            Join room
          </button>
        </div>
      </div>
    </main>
  )
}

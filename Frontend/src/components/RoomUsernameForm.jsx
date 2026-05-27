import { useState } from "react"
import { setAppUrl } from "../lib/url.js"

export default function RoomUsernameForm({ roomId }) {
  const [username, setUsername] = useState("")
  const [error, setError] = useState("")

  const handleSubmit = (e) => {
    e.preventDefault()
    const name = username.trim()
    if (!name) {
      setError("Enter a display name to join this room.")
      return
    }
    setError("")
    setAppUrl({ room: roomId, username: name })
  }

  return (
    <main className="min-h-screen w-full bg-gray-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 text-center">
        <header className="space-y-2">
          <p className="text-amber-50/80 text-sm uppercase tracking-wide">
            Collab Code
          </p>
          <h1 className="text-2xl font-bold text-amber-50">Join room</h1>
          <p className="text-gray-400 text-sm break-all">
            Room: <span className="text-amber-100 font-mono">{roomId}</span>
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-gray-800 bg-gray-900/80 p-6 space-y-4 text-left"
        >
          <label className="block space-y-1">
            <span className="text-sm text-gray-300">Display name</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your name in this session"
              autoComplete="username"
              autoFocus
              className="w-full p-2.5 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:border-amber-200"
            />
          </label>

          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full p-2.5 rounded-lg bg-amber-50 text-gray-950 font-semibold hover:bg-amber-100 transition-colors"
          >
            Enter editor
          </button>
        </form>
      </div>
    </main>
  )
}

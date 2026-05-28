import { useRef, useMemo, useState, useEffect } from "react"
import { Editor } from "@monaco-editor/react"
import { MonacoBinding } from "y-monaco"
import * as Y from "yjs"
import { SocketIOProvider } from "y-socket.io"
import { copyTextToClipboard } from "../lib/clipboard.js"
import { buildInviteUrl, setAppUrl } from "../lib/url.js"
import {
  collectOnlineUsers,
  mergeOnlineUsers,
  ONLINE_SYNC_MS,
  PRESENCE_BOOTSTRAP_DELAYS_MS,
  PRESENCE_HEARTBEAT_MS,
  pruneRemoteAwarenessStates,
} from "../lib/users.js"
import {
  buildUserPresence,
  clearUserPresence,
  publishUserPresence,
  removeAwarenessStyles,
  syncAwarenessStyles,
} from "../lib/presence.js"
import {
  DEFAULT_EDITOR_LANGUAGE,
  EDITOR_LANGUAGES,
} from "../lib/languages.js"
import { runJavaScriptInBrowser } from "../lib/runCode.js"
import {
  appendRunToDoc,
  createRunEntry,
  nonJavaScriptRunResult,
  parseRunsFromYArray,
} from "../lib/runs.js"
import OutputPanel from "./OutputPanel.jsx"

const DEFAULT_EDITOR_VALUE = `// Collab Code — shared workspace
// Invite others with your room link.

function greet(name) {
  return \`Hello, \${name}!\`
}

greet("world")
`

export default function EditorSession({ roomId, username }) {
  const editorRef = useRef(null)
  const bindingRef = useRef(null)
  const providerRef = useRef(null)

  const [users, setUsers] = useState(() => [
    { ...buildUserPresence(username), isSelf: true },
  ])
  const [copyStatus, setCopyStatus] = useState("")
  const [language, setLanguage] = useState(DEFAULT_EDITOR_LANGUAGE)
  const [editorReady, setEditorReady] = useState(false)
  const [runs, setRuns] = useState([])
  const [isRunning, setIsRunning] = useState(false)

  const ydoc = useMemo(() => new Y.Doc(), [])
  const yText = useMemo(() => ydoc.getText("monaco"), [ydoc])
  const yRuns = useMemo(() => ydoc.getArray("runs"), [ydoc])
  const selfColor = useMemo(() => buildUserPresence(username).color, [username])

  const handleMount = (editor) => {
    editorRef.current = editor
    setEditorReady(true)
  }

  const clearPresence = () => {
    const provider = providerRef.current
    if (!provider) return
    clearUserPresence(provider.awareness)
  }

  const rerenderRemoteDecorations = () => {
    bindingRef.current?._rerenderDecorations?.()
  }

  useEffect(() => {
    const provider = new SocketIOProvider("/", roomId, ydoc, {
      autoConnect: true,
    })
    providerRef.current = provider

    const refreshPresenceUi = () => {
      pruneRemoteAwarenessStates(provider.awareness)
      rerenderRemoteDecorations()
      syncAwarenessStyles(provider.awareness)
      const next = collectOnlineUsers(provider.awareness, username)
      setUsers((prev) => mergeOnlineUsers(prev, next))
    }

    const publishPresence = () => {
      publishUserPresence(provider.awareness, username)
      refreshPresenceUi()
    }

    publishPresence()

    const bootstrapTimers = PRESENCE_BOOTSTRAP_DELAYS_MS.map((delay) =>
      setTimeout(() => {
        publishPresence()
        refreshPresenceUi()
      }, delay),
    )

    const onlineSyncTimer = setInterval(refreshPresenceUi, ONLINE_SYNC_MS)
    const presenceHeartbeat = setInterval(publishPresence, PRESENCE_HEARTBEAT_MS)

    const onAwarenessUpdate = () => refreshPresenceUi()
    provider.awareness.on("update", onAwarenessUpdate)
    provider.awareness.on("change", onAwarenessUpdate)

    let didConnectBurst = false
    const onStatus = (event) => {
      const status = event?.[0]?.status
      if (status === "connected" && !didConnectBurst) {
        didConnectBurst = true
        publishPresence()
        setTimeout(publishPresence, 300)
        setTimeout(refreshPresenceUi, 600)
      }
      refreshPresenceUi()
    }
    provider.on("status", onStatus)

    const onSync = () => {
      publishPresence()
      refreshPresenceUi()
    }
    provider.on("sync", onSync)

    const handleLeaveSignal = () => clearPresence()
    window.addEventListener("beforeunload", handleLeaveSignal)
    window.addEventListener("pagehide", handleLeaveSignal)

    return () => {
      bootstrapTimers.forEach(clearTimeout)
      clearInterval(onlineSyncTimer)
      clearInterval(presenceHeartbeat)
      window.removeEventListener("beforeunload", handleLeaveSignal)
      window.removeEventListener("pagehide", handleLeaveSignal)
      provider.awareness.off("update", onAwarenessUpdate)
      provider.awareness.off("change", onAwarenessUpdate)
      provider.off("status", onStatus)
      provider.off("sync", onSync)
      clearUserPresence(provider.awareness)
      bindingRef.current?.destroy()
      bindingRef.current = null
      provider.disconnect()
      if (typeof provider.destroy === "function") {
        provider.destroy()
      }
      ydoc.destroy()
      providerRef.current = null
      removeAwarenessStyles()
    }
  }, [roomId, username, ydoc])

  useEffect(() => {
    if (!editorReady) return

    const editor = editorRef.current
    const provider = providerRef.current
    if (!editor || !provider) return

    bindingRef.current?.destroy()
    bindingRef.current = new MonacoBinding(
      yText,
      editor.getModel(),
      new Set([editor]),
      provider.awareness,
    )
    syncAwarenessStyles(provider.awareness)
    bindingRef.current._rerenderDecorations?.()

    return () => {
      bindingRef.current?.destroy()
      bindingRef.current = null
    }
  }, [editorReady, roomId, yText])

  useEffect(() => {
    const syncRuns = () => setRuns(parseRunsFromYArray(yRuns))
    syncRuns()
    yRuns.observe(syncRuns)
    return () => yRuns.unobserve(syncRuns)
  }, [yRuns])

  const handleRun = () => {
    const editor = editorRef.current
    if (!editor || isRunning) return

    setIsRunning(true)
    try {
      const code = editor.getModel()?.getValue() ?? ""
      const result =
        language === "javascript"
          ? runJavaScriptInBrowser(code)
          : nonJavaScriptRunResult()

      const entry = createRunEntry({
        username,
        language,
        status: result.status,
        output: result.output,
      })
      appendRunToDoc(yRuns, entry)
    } finally {
      setIsRunning(false)
    }
  }

  const copyInviteLink = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    const url = buildInviteUrl(roomId)
    const ok = await copyTextToClipboard(url)
    setCopyStatus(ok ? "Copied!" : "Copy failed — select link in address bar")
    setTimeout(() => setCopyStatus(""), 3000)
  }

  const leaveRoom = () => {
    const provider = providerRef.current
    if (provider) {
      clearUserPresence(provider.awareness)
      provider.disconnect()
    }
    removeAwarenessStyles()
    setAppUrl({ room: "", username: "" })
  }

  return (
    <main className="h-screen w-full bg-gray-950 flex flex-col gap-4 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div>
          <h1 className="text-xl font-bold text-amber-50">Collab Code</h1>
          <p className="text-sm text-gray-400">
            Signed in as{" "}
            <span className="inline-flex items-center gap-1.5 text-amber-50">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: selfColor }}
                aria-hidden
              />
              {username}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-500 font-mono bg-gray-900 px-2 py-1 rounded border border-gray-800">
            Room: {roomId}
          </span>
          <button
            type="button"
            onClick={copyInviteLink}
            className="text-sm px-3 py-1.5 rounded-lg bg-amber-50 text-gray-950 font-medium hover:bg-amber-100 transition-colors"
          >
            {copyStatus || "Copy invite link"}
          </button>
          <button
            type="button"
            onClick={leaveRoom}
            className="text-sm px-3 py-1.5 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-800 transition-colors"
          >
            Leave
          </button>
        </div>
      </header>

      <div className="flex flex-1 gap-4 min-h-0">
        <aside className="w-1/4 min-w-[200px] bg-amber-50 rounded-lg flex flex-col">
          <h2 className="text-xl font-bold p-4 border-b border-gray-300">
            Online ({users.length})
          </h2>
          <ul className="p-4 overflow-y-auto space-y-2">
            {users.map((user) => (
              <li
                key={user.clientId ?? user.username}
                className="flex items-center gap-2 p-2 bg-gray-800 text-white rounded text-sm"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/20"
                  style={{ backgroundColor: user.color }}
                  aria-hidden
                />
                <span className="min-w-0 truncate">
                  {user.username}
                  {user.isSelf || user.username === username ? (
                    <span className="text-gray-400"> (you)</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <section className="flex-1 flex flex-col min-h-0 bg-neutral-800 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-gray-700 bg-neutral-900/80">
            <label className="flex items-center gap-2 text-sm text-gray-300">
              Language
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-md bg-gray-800 border border-gray-600 text-amber-50 px-2 py-1 text-sm focus:outline-none focus:border-amber-200"
              >
                {EDITOR_LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleRun}
              disabled={isRunning}
              className="text-sm px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isRunning ? "Running..." : "Run"}
            </button>
          </div>
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language={language}
              defaultValue={DEFAULT_EDITOR_VALUE}
              theme="vs-dark"
              onMount={handleMount}
            />
          </div>
          <OutputPanel runs={runs} className="max-h-44 shrink-0" />
        </section>
      </div>
    </main>
  )
}

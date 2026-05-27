import { useState, useEffect, useCallback } from "react"
import "./App.css"
import Lobby from "../components/Lobby.jsx"
import RoomUsernameForm from "../components/RoomUsernameForm.jsx"
import EditorSession from "../components/EditorSession.jsx"
import { isValidRoomId } from "../lib/room.js"
import { readAppParams } from "../lib/url.js"

export default function App() {
  const [params, setParams] = useState(() => readAppParams())

  const syncParamsFromUrl = useCallback(() => {
    setParams(readAppParams())
  }, [])

  useEffect(() => {
    window.addEventListener("popstate", syncParamsFromUrl)
    window.addEventListener("appurlchange", syncParamsFromUrl)
    return () => {
      window.removeEventListener("popstate", syncParamsFromUrl)
      window.removeEventListener("appurlchange", syncParamsFromUrl)
    }
  }, [syncParamsFromUrl])

  const { room, username } = params
  const hasValidRoom = isValidRoomId(room)

  if (!hasValidRoom) {
    return <Lobby />
  }

  if (!username) {
    return <RoomUsernameForm roomId={room} />
  }

  return <EditorSession key={room} roomId={room} username={username} />
}

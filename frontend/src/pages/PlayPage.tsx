import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Plus, RotateCcw, Users } from "lucide-react";
import {
  createRoom,
  getPlaySession,
  getRoom,
  joinRoom,
  type RoomState,
} from "../services/lobbyApi";

import ConnectBoard from "./ConnectBoard";

export default function PlayPage() {
  const socketRef = useRef<WebSocket | null>(null);
  const [target, setTarget] = useState<{ code: string; snapshot?: RoomState }>(() => {
    const stored = sessionStorage.getItem("lobby-play-code") ?? "";
    sessionStorage.removeItem("lobby-play-code");
    return { code: stored };
  });
  const { code, snapshot } = target;
  const [opening, setOpening] = useState<"create" | "join" | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [joinCode, setJoinCode] = useState(code);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("Connecting");
  const [copied, setCopied] = useState(false);
  const pending = useRef(false);
  const [falling, setFalling] = useState(false);
  const trackDrop = useCallback((animation: Animation) => {
    setFalling(true);
    animation.onfinish = animation.oncancel = () => setFalling(false);
  }, []);
  const [discordId, setDiscordId] = useState<string>("");

  const mySeat = useMemo(() => {
    return room?.players.find((player) => player.discordId === discordId)?.seat ?? 0;
  }, [room, discordId]);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;

    async function connect(roomCode: string) {
      try {
        const session = await getPlaySession();
        if (cancelled) return;
        setDiscordId(session.discordId);
        const initialRoom = snapshot ?? await getRoom(roomCode);
        if (cancelled) return;
        setRoom(initialRoom);

        const wsUrl = session.wsUrl.startsWith("ws")
          ? session.wsUrl
          : window.location.hostname.endsWith("vercel.app")
            ? "wss://the-lobby-backend-pv9d.onrender.com/ws/connect-four"
            : `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}${session.wsUrl}`;

        const socket = new WebSocket(
          `${wsUrl}?token=${encodeURIComponent(session.token)}`
        );
        socketRef.current = socket;
        setStatus("Connecting");

        socket.onopen = () => {
          if (cancelled) return;
          setStatus("Live");
          socket.send(JSON.stringify({ type: "join", code: roomCode }));
        };
        socket.onmessage = (event) => {
          if (cancelled) return;
          pending.current = false;
          const payload = JSON.parse(event.data) as {
            type: string;
            room?: RoomState;
            message?: string;
          };
          if (payload.type === "state" && payload.room) {
            setRoom(payload.room);
            setError(null);
          }
          if (payload.type === "error" && payload.message) {
            setError(payload.message);
          }
        };
        socket.onclose = () => { if (!cancelled) setStatus("Disconnected"); };
        socket.onerror = () => { if (!cancelled) setError("The live game connection failed."); };
      } catch (err) {
        if (cancelled) return;
        setStatus("Disconnected");
        setError(err instanceof Error ? err.message : "Unable to open that room.");
      }
    }

    void connect(code);
    return () => {
      cancelled = true;
      socketRef.current?.close();
    };
  }, [code, snapshot]);

  async function openRoom(action: "create" | "join") {
    if (opening) return;
    setOpening(action);
    setError(null);
    try {
      const result = action === "create"
        ? await createRoom()
        : await joinRoom(joinCode.trim().toUpperCase());
      setTarget({ code: result.code, snapshot: result });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to open the room.");
    } finally {
      setOpening(null);
    }
  }

  function drop(column: number) {
    if (!canPlay || pending.current || socketRef.current?.readyState !== WebSocket.OPEN) return;
    pending.current = true;
    socketRef.current.send(JSON.stringify({ type: "move", column }));
  }

  function rematch() {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: "rematch" }));
    }
  }

  const winner = room?.players.find((player) => player.discordId === room.winnerId);

  const live = status === "Live";
  const finished = room?.status === "finished" && !falling;
  const canPlay = live && !falling && room?.status === "playing" && mySeat === room.currentPlayer;
  const turn = !live || !room ? status
    : falling ? "Disc falling…"
    : finished ? room.draw ? "Draw!" : winner?.seat === mySeat ? "You win!" : `${winner?.displayName} wins!`
    : room.status === "waiting" ? "Waiting for a friend"
    : canPlay ? "Your turn" : "Opponent’s turn";

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError(`Copy this room code manually: ${code}`);
    }
  }

  return (
    <div className="dashboard-feature four">
      <div className="four-heading">
        <div>
          <span className="dashboard-eyebrow">LIVE MULTIPLAYER</span>
          <h1>Connect <span>Four</span></h1>
        </div>
        {code ? (
          <button type="button" className="four-code" onClick={copyCode} aria-label={`Copy room code ${code}`}>
            <span>{copied ? "Copied" : "Room code"}<strong>{code}</strong></span>
            {copied ? <Check size={16}/> : <Copy size={16}/>}
          </button>
        ) : (
          <div className="four-logo" aria-hidden="true">
            {[1,2,1,2].map((seat, i) => <i key={i} data-seat={seat}/>)}
          </div>
        )}
      </div>
      {error === "UNAUTHENTICATED" ? (
        <div className="four-login" role="alert">
          <span>Your session is no longer valid. Sign in again to play.</span>
          <a href="/#id-login" onClick={() => {
            sessionStorage.setItem("lobby-dashboard-section", "play");
            if (code) sessionStorage.setItem("lobby-play-code", code);
          }}>Sign in again</a>
        </div>
      ) : error && <p role="alert" className="dashboard-feature-error">{error}</p>}
      {!code ? (
        <div className="connect-lobby">
          <div className="connect-lobby-choices">
            <section className="connect-lobby-card">
              <Plus size={24}/><h2>Start a game</h2>
              <p>Create a room and share the code with a friend.</p>
              <button type="button" className="connect-lobby-primary" disabled={!!opening || error === "UNAUTHENTICATED"} onClick={() => void openRoom("create")}>
                {opening === "create" ? "Creating room…" : "Create room"}
              </button>
            </section>

            <section className="connect-lobby-card">
              <Users size={24}/><h2>Join a friend</h2>
              <p>Enter the room code your friend shared with you.</p>
              <form
                className="connect-lobby-join"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (joinCode.trim() && error !== "UNAUTHENTICATED") void openRoom("join");
                }}
              >
                <label htmlFor="connect-room-code">Room code</label>
                <div className="connect-lobby-input">
                  <input
                    id="connect-room-code"
                    disabled={!!opening || error === "UNAUTHENTICATED"}
                    value={joinCode.toUpperCase()}
                    onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                    placeholder="ABC123"
                    maxLength={6}
                    autoComplete="off"
                  />
                  <button type="submit" disabled={!!opening || error === "UNAUTHENTICATED" || !joinCode.trim()}>
                    {opening === "join" ? "Joining…" : "Join"}
                  </button>
                </div>
              </form>
            </section>
          </div>
          <p className="connect-lobby-help">
            <strong>How to play:</strong> Take turns dropping discs. The first player to connect four in a row horizontally, vertically, or diagonally wins.
          </p>
        </div>
      ) : (
        <div className="four-match" data-falling={falling}>
          <div className="four-players">
            {[1,2].map(seat => {
              const player = room?.players.find(p => p.seat === seat);
              const active = live && !falling && room?.status === "playing" && seat === room.currentPlayer;
              return (
                <div key={seat} className="four-player" data-seat={seat} data-active={active}>
                  <i aria-hidden="true"/>
                  <div>
                    <strong>{player?.displayName || "Open seat"}</strong>
                    <small>{seat === 1 ? "Red" : "Gold"}{mySeat === seat && " · You"}</small>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="four-status" role="status">
            <span>{turn}</span>
            {finished && live && (
              <button type="button" onClick={rematch}><RotateCcw size={14}/> Rematch</button>
            )}
            {status === "Disconnected" && (
              <button type="button" onClick={() => {
                setTarget({ code: "" });
                setRoom(null);
                setError(null);
                setStatus("Connecting");
                pending.current = false;
              }}>Back to lobby</button>
            )}
          </div>
          {room && <ConnectBoard key={room.code} room={room} canPlay={canPlay} onDrop={drop} onMotion={trackDrop} />}
          {room?.status === "waiting" && <p>Share the room code above to invite your opponent.</p>}
        </div>
      )}
    </div>
  );
}

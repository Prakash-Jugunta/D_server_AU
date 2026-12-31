import { useEffect, useMemo, useRef, useState } from "react";
import {
  createRoom,
  getPlaySession,
  getRoom,
  joinRoom,
  type RoomState,
} from "../services/lobbyApi";

function cellClass(value: number): string {
  if (value === 1) return "red";
  if (value === 2) return "gold";
  return "";
}

export default function PlayPage() {
  const socketRef = useRef<WebSocket | null>(null);
  const [code, setCode] = useState(() => {
    const stored = sessionStorage.getItem("lobby-play-code") ?? "";
    sessionStorage.removeItem("lobby-play-code");
    return stored;
  });
  const [room, setRoom] = useState<RoomState | null>(null);
  const [joinCode, setJoinCode] = useState(code);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("Idle");
  const [discordId, setDiscordId] = useState<string>("");

  const mySeat = useMemo(() => {
    return room?.players.find((player) => player.discordId === discordId)?.seat ?? 0;
  }, [room, discordId]);

  function openRoom(nextCode: string) {
    setCode(nextCode);
  }

  useEffect(() => {
    if (!code) return;
    let cancelled = false;

    async function connect(roomCode: string) {
      try {
        const session = await getPlaySession();
        if (cancelled) return;
        setDiscordId(session.discordId);
        const snapshot = await getRoom(roomCode);
        if (!cancelled) setRoom(snapshot);

        const wsUrl = session.wsUrl.startsWith("ws")
          ? session.wsUrl
          : window.location.hostname.endsWith("vercel.app")
            ? "wss://the-lobby-backend-sg.onrender.com/ws/connect-four"
            : `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}${session.wsUrl}`;

        const socket = new WebSocket(
          `${wsUrl}?token=${encodeURIComponent(session.token)}`
        );
        socketRef.current = socket;
        setStatus("Connecting...");

        socket.onopen = () => {
          setStatus("Live");
          socket.send(JSON.stringify({ type: "join", code: roomCode }));
        };
        socket.onmessage = (event) => {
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
        socket.onclose = () => setStatus("Disconnected");
        socket.onerror = () => setError("The live game connection failed.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to open that room.");
      }
    }

    void connect(code);
    return () => {
      cancelled = true;
      socketRef.current?.close();
    };
  }, [code]);

  async function handleCreate() {
    try {
      const created = await createRoom();
      openRoom(created.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create a room.");
    }
  }

  async function handleJoin() {
    try {
      const joined = await joinRoom(joinCode.trim().toUpperCase());
      openRoom(joined.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to join that room.");
    }
  }

  function drop(column: number) {
    socketRef.current?.send(JSON.stringify({ type: "move", column }));
  }

  function rematch() {
    socketRef.current?.send(JSON.stringify({ type: "rematch" }));
  }

  const winner = room?.players.find((player) => player.discordId === room.winnerId);

  return (
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ LIVE MULTIPLAYER ✦</span>
      <h1>Connect Four</h1>
      {error && <p className="dashboard-feature-error">{error}</p>}

      {!code ? (
        <div className="connect-lobby">
          <div className="connect-lobby-choices">
            <section className="connect-lobby-card">
              <h2>Start a new game</h2>
              <p>Create a room and share the code with a friend.</p>
              <button type="button" className="connect-lobby-primary" onClick={() => void handleCreate()}>
                Create room
              </button>
            </section>

            <span className="connect-lobby-or">or</span>

            <section className="connect-lobby-card">
              <h2>Join a friend</h2>
              <p>Enter the room code your friend shared with you.</p>
              <form
                className="connect-lobby-join"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (joinCode.trim()) void handleJoin();
                }}
              >
                <label htmlFor="connect-room-code">Room code</label>
                <div className="connect-lobby-input">
                  <input
                    id="connect-room-code"
                    value={joinCode.toUpperCase()}
                    onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                    placeholder="ABC123"
                    maxLength={6}
                    autoComplete="off"
                  />
                  <button type="submit" disabled={!joinCode.trim()}>Join</button>
                </div>
              </form>
            </section>
          </div>
          <p className="connect-lobby-help">
            <strong>How to play:</strong> Take turns dropping discs. The first player to connect four in a row horizontally, vertically, or diagonally wins.
          </p>
        </div>
      ) : (
        <div>
          <p>
            Room {code} · {status} · {room?.status ?? "loading"}
          </p>
          <div className="dashboard-connect-board">
            {room?.board.flatMap((row, rowIndex) =>
              row.map((value, columnIndex) => (
                <button
                  key={`${rowIndex}-${columnIndex}`}
                  type="button"
                  className={cellClass(value)}
                  onClick={() => drop(columnIndex)}
                  aria-label={`Drop in column ${columnIndex + 1}`}
                />
              ))
            )}
          </div>
          {room?.status === "finished" && (
            <p>
              {room.draw
                ? "It's a draw."
                : `${winner?.displayName ?? "Someone"} wins.`}{" "}
              <button type="button" onClick={rematch}>
                Rematch
              </button>
            </p>
          )}
          <ul className="dashboard-feature-list">
            {room?.players.map((player) => (
              <li key={player.discordId}>
                <div>
                  <strong>{player.displayName}</strong>
                  <span>
                    {player.seat === 1 ? "Red" : "Gold"}
                    {player.discordId === discordId ? " · you" : ""}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <p>
            {room?.status === "waiting"
              ? "Waiting for a second player."
              : room?.status === "finished"
                ? room.draw
                  ? "Match finished in a draw."
                  : "Match finished."
                : mySeat && room?.currentPlayer === mySeat
                  ? "Your turn."
                  : "Opponent's turn."}
          </p>
          <p>Share this room code: {code}</p>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
  const { code } = useParams();
  const navigate = useNavigate();
  const socketRef = useRef<WebSocket | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [joinCode, setJoinCode] = useState(code ?? "");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("Idle");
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
        const snapshot = await getRoom(roomCode);
        if (!cancelled) setRoom(snapshot);

        const wsUrl = session.wsUrl.startsWith("ws")
          ? session.wsUrl
          : window.location.hostname.endsWith("vercel.app")
            ? "wss://the-lobby-backend-pv9d.onrender.com/ws/connect-four"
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
      navigate(`/dashboard/play/${created.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create a room.");
    }
  }

  async function handleJoin() {
    try {
      const joined = await joinRoom(joinCode.trim().toUpperCase());
      navigate(`/dashboard/play/${joined.code}`);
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
    <div>
      <div className="page-hero">
        <span className="lobby-kicker">LIVE MULTIPLAYER</span>
        <h1>Connect Four</h1>
        <p>
          Create a room, share the code, and play in real time. The socket server
          runs on the Render backend.
        </p>
      </div>

      {error && <div className="banner">{error}</div>}

      {!code ? (
        <div className="play-layout">
          <section className="panel">
            <h2>Start a match</h2>
            <p className="muted">Host a room and send the code to someone in the server.</p>
            <button className="btn" type="button" onClick={() => void handleCreate()}>
              Create room
            </button>
          </section>
          <section className="panel">
            <h2>Join with a code</h2>
            <input
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={6}
            />
            <button
              className="btn-secondary"
              type="button"
              style={{ marginTop: 12 }}
              onClick={() => void handleJoin()}
            >
              Join room
            </button>
          </section>
        </div>
      ) : (
        <div className="play-layout">
          <section className="panel">
            <div className="meta-row">
              <span className="pill">Room {code}</span>
              <span className="pill">{status}</span>
              <span className="pill">{room?.status ?? "loading"}</span>
            </div>
            <div className="connect-board" style={{ marginTop: 16 }}>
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
              <div style={{ marginTop: 16 }}>
                <p>
                  {room.draw
                    ? "It's a draw."
                    : `${winner?.displayName ?? "Someone"} wins.`}
                </p>
                <button className="btn" type="button" onClick={rematch}>
                  Rematch
                </button>
              </div>
            )}
          </section>
          <section className="panel">
            <h2>Players</h2>
            {room?.players.map((player) => (
              <div className="author-row" key={player.discordId} style={{ marginTop: 10 }}>
                {player.avatarUrl ? (
                  <img src={player.avatarUrl} alt="" />
                ) : (
                  <div className="avatar-fallback">✦</div>
                )}
                <div>
                  <strong>{player.displayName}</strong>
                  <div className="muted">
                    {player.seat === 1 ? "Red" : "Gold"}
                    {player.discordId === discordId ? " · you" : ""}
                  </div>
                </div>
              </div>
            ))}
            <p className="muted" style={{ marginTop: 16 }}>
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
            <p className="muted">
              Share this link: {window.location.origin}/dashboard/play/{code}
            </p>
            <Link className="text-link" to="/dashboard/leaderboard">
              View leaderboard
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getSnakeSession,
  listSnakeRooms,
  type SnakePublicRoom,
  type SnakeRoomView,
} from "../../services/lobbyApi";
import MultiplayerSnakeBoard from "./MultiplayerSnakeBoard";
import "./SnakeGame.css";
import "./MultiplayerSnake.css";

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

function asArray<T>(value: T[] | undefined | null): T[] {
  return Array.isArray(value) ? value : [];
}

function isRoomView(value: unknown): value is SnakeRoomView {
  if (!value || typeof value !== "object") {
    return false;
  }
  const room = value as SnakeRoomView;
  return typeof room.code === "string" && Array.isArray(room.players);
}

function resolveWsUrl(wsUrl: string): string {
  if (wsUrl.startsWith("ws")) {
    return wsUrl;
  }
  if (window.location.hostname.endsWith("vercel.app")) {
    return "wss://the-lobby-backend-pv9d.onrender.com/ws/snake";
  }
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${window.location.host}${wsUrl}`;
}

export default function MultiplayerSnake() {
  const socketRef = useRef<WebSocket | null>(null);
  const seqRef = useRef(1);
  const reconnectRef = useRef(0);
  const wantedRef = useRef(true);
  const connectGenRef = useRef(0);
  const roomCodeRef = useRef<string | null>(null);
  const pingRef = useRef<number | null>(null);

  const [discordId, setDiscordId] = useState("");
  const [status, setStatus] = useState("Connecting...");
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<SnakeRoomView | null>(null);
  const [publicRooms, setPublicRooms] = useState<SnakePublicRoom[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [mode, setMode] = useState("LAST_STANDING");
  const [speed, setSpeed] = useState("normal");

  const send = useCallback((payload: Record<string, unknown>) => {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    }
  }, []);

  const connectRef = useRef<() => Promise<void>>(async () => undefined);

  const connect = useCallback(async () => {
    const generation = ++connectGenRef.current;
    try {
      const session = await getSnakeSession();
      if (!wantedRef.current || generation !== connectGenRef.current) {
        return;
      }
      setDiscordId(session.discordId);
      socketRef.current?.close();
      const socket = new WebSocket(`${resolveWsUrl(session.wsUrl)}?token=${encodeURIComponent(session.token)}`);
      socketRef.current = socket;
      setStatus("Connecting...");

      socket.onopen = () => {
        if (!wantedRef.current || generation !== connectGenRef.current || socketRef.current !== socket) {
          socket.close();
          return;
        }
        setStatus("Live");
        setError(null);
        reconnectRef.current = 0;
        send({ type: "list" });
        if (roomCodeRef.current) {
          send({ type: "join", code: roomCodeRef.current });
        }
        if (pingRef.current) {
          window.clearInterval(pingRef.current);
        }
        pingRef.current = window.setInterval(() => send({ type: "ping" }), 10000);
      };

      socket.onmessage = (event) => {
        if (generation !== connectGenRef.current) {
          return;
        }
        let payload: {
          type: string;
          room?: SnakeRoomView;
          rooms?: SnakePublicRoom[];
          message?: string;
        };
        try {
          payload = JSON.parse(event.data) as typeof payload;
        } catch {
          return;
        }
        if ((payload.type === "room" || payload.type === "state") && isRoomView(payload.room)) {
          setRoom(payload.room);
          roomCodeRef.current = payload.room.code;
          setError(null);
        }
        if (payload.type === "results" && payload.room && typeof payload.room !== "string") {
          setRoom(payload.room);
        }
        if (payload.type === "rooms" && payload.rooms) {
          setPublicRooms(payload.rooms);
        }
        if (payload.type === "error" && payload.message) {
          setError(payload.message);
        }
        if (payload.type === "room_closed") {
          setRoom(null);
          roomCodeRef.current = null;
          setError(payload.message ?? "Room closed.");
        }
      };

      socket.onclose = () => {
        if (generation !== connectGenRef.current) {
          return;
        }
        if (pingRef.current) {
          window.clearInterval(pingRef.current);
          pingRef.current = null;
        }
        if (!wantedRef.current) {
          setStatus("Disconnected");
          return;
        }
        setStatus("Reconnecting...");
        const delay = Math.min(8000, 500 * 2 ** reconnectRef.current);
        reconnectRef.current += 1;
        window.setTimeout(() => {
          if (wantedRef.current && generation === connectGenRef.current) {
            void connectRef.current();
          }
        }, delay);
      };

      socket.onerror = () => {
        if (generation === connectGenRef.current) {
          setError("The live game connection failed.");
        }
      };
    } catch (err) {
      if (generation === connectGenRef.current) {
        setError(err instanceof Error ? err.message : "Unable to start multiplayer.");
        setStatus("Disconnected");
      }
    }
  }, [send]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    wantedRef.current = true;
    void connect();
    const refresh = window.setInterval(() => {
      void listSnakeRooms().then(setPublicRooms).catch(() => undefined);
      send({ type: "list" });
    }, 4000);
    return () => {
      wantedRef.current = false;
      connectGenRef.current += 1;
      window.clearInterval(refresh);
      if (pingRef.current) {
        window.clearInterval(pingRef.current);
      }
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [connect, send]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return;
      }
      if (room?.status !== "playing") {
        return;
      }
      const key = event.key.toLowerCase();
      const map: Record<string, Direction> = {
        arrowup: "UP",
        w: "UP",
        arrowdown: "DOWN",
        s: "DOWN",
        arrowleft: "LEFT",
        a: "LEFT",
        arrowright: "RIGHT",
        d: "RIGHT",
      };
      const dir = map[key];
      if (!dir) {
        return;
      }
      event.preventDefault();
      send({ type: "dir", dir, seq: seqRef.current++ });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [room?.status, send]);

  const players = asArray(room?.players);
  const me = players.find((player) => player.discordId === discordId);
  const isHost = room?.hostId === discordId;
  const matchState = room?.state && Array.isArray(room.state.snakes) ? room.state : null;
  const playing = room?.status === "playing" || room?.status === "countdown";
  const mySnake = matchState?.snakes.find((snake) => snake.id === discordId);
  const spectating = Boolean(me?.spectator || (playing && mySnake && !mySnake.alive));

  function turn(dir: Direction) {
    send({ type: "dir", dir, seq: seqRef.current++ });
  }

  return (
    <div className="snake-game multi-snake">
      <div className="multi-snake__header">
        <div>
          <p className="snake-game__eyebrow">✦ MULTIPLAYER SNAKE ✦</p>
          <h2 className="snake-game__title">Shared grid</h2>
        </div>
        <span className="snake-game__status">{status}</span>
      </div>
      {error && <p className="multi-snake__error">{error}</p>}

      {!room ? (
        <div className="multi-snake__lobby">
          <div className="multi-snake__card">
            <h3>Create a room</h3>
            <label>
              Visibility
              <select value={visibility} onChange={(event) => setVisibility(event.target.value as "public" | "private")}>
                <option value="private">Private code</option>
                <option value="public">Public quick-join</option>
              </select>
            </label>
            <label>
              Mode
              <select value={mode} onChange={(event) => setMode(event.target.value)}>
                <option value="LAST_STANDING">Last snake standing</option>
                <option value="TIMED">Timed high score</option>
              </select>
            </label>
            <label>
              Speed
              <select value={speed} onChange={(event) => setSpeed(event.target.value)}>
                <option value="normal">Normal</option>
                <option value="fast">Fast</option>
              </select>
            </label>
            <button type="button" className="snake-game__button" onClick={() => send({ type: "create", visibility, mode, speed })}>
              Create room
            </button>
          </div>
          <div className="multi-snake__card">
            <h3>Join</h3>
            <input
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={6}
            />
            <button
              type="button"
              className="snake-game__button"
              onClick={() => send({ type: "join", code: joinCode.trim() })}
            >
              Join with code
            </button>
            <button type="button" className="snake-game__button snake-game__button--secondary" onClick={() => send({ type: "quick_join" })}>
              Quick join
            </button>
            <ul className="multi-snake__rooms">
              {publicRooms.map((item) => (
                <li key={item.code}>
                  <button type="button" onClick={() => send({ type: "join", code: item.code })}>
                    {item.code} · {item.players}/{item.maxPlayers} · {item.host}
                  </button>
                </li>
              ))}
              {publicRooms.length === 0 && <li>No public rooms waiting.</li>}
            </ul>
          </div>
        </div>
      ) : (
        <div className="multi-snake__room">
          <p className="multi-snake__meta">
            Room {room.code} · {room.status}
            {room.status === "countdown" ? ` · ${room.countdown}` : ""} · {room.mode === "TIMED" ? "Timed" : "Last standing"} · {room.speed}
          </p>

          {playing && matchState ? (
            <>
              <MultiplayerSnakeBoard state={matchState} />
              {spectating && <p className="multi-snake__spectate">Spectating. You can play next round.</p>}
              <div className="multi-snake__hud">
                <ol className="multi-snake__scoreboard">
                  {[...matchState.snakes]
                    .sort((a, b) => b.score - a.score)
                    .map((snake) => (
                      <li key={snake.id} style={{ borderColor: snake.color }}>
                        <strong>{snake.name}</strong>
                        <span>
                          {snake.score} pts · {snake.length} long · {snake.kills} KO
                          {!snake.alive ? " · out" : ""}
                        </span>
                      </li>
                    ))}
                </ol>
                <ul className="multi-snake__feed">
                  {asArray(matchState.feed)
                    .slice()
                    .reverse()
                    .map((item, index) => (
                      <li key={`${item.tick}-${item.victimId}-${index}`}>
                        {item.killerName
                          ? `${item.killerName} cut off ${item.victimName}`
                          : `${item.victimName} crashed (${(item.reason ?? "crash").toLowerCase().replace("_", " ")})`}
                      </li>
                    ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="multi-snake__lobby">
              <div className="multi-snake__card">
                <h3>Players</h3>
                <ul className="multi-snake__players">
                  {players.map((player) => (
                    <li key={player.discordId}>
                      <span className="multi-snake__swatch" style={{ background: player.color }} />
                      <strong>{player.displayName}</strong>
                      <span>
                        {player.host ? "host" : player.spectator ? "spectator" : player.ready ? "ready" : "waiting"}
                        {player.discordId === discordId ? " · you" : ""}
                        {!player.connected ? " · reconnecting" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
                {isHost && room.status === "waiting" && (
                  <div className="multi-snake__settings">
                    <select
                      value={room.mode}
                      onChange={(event) => send({ type: "settings", mode: event.target.value, speed: room.speed })}
                    >
                      <option value="LAST_STANDING">Last snake standing</option>
                      <option value="TIMED">Timed high score</option>
                    </select>
                    <select
                      value={room.speed}
                      onChange={(event) => send({ type: "settings", mode: room.mode, speed: event.target.value })}
                    >
                      <option value="normal">Normal</option>
                      <option value="fast">Fast</option>
                    </select>
                    <button type="button" className="snake-game__button" onClick={() => send({ type: "start" })}>
                      Start match
                    </button>
                  </div>
                )}
                {!isHost && room.status === "waiting" && (
                  <button
                    type="button"
                    className="snake-game__button"
                    onClick={() => send({ type: "ready", ready: !me?.ready })}
                  >
                    {me?.ready ? "Unready" : "Ready"}
                  </button>
                )}
                {room.status === "finished" && room.results && (
                  <div className="multi-snake__results">
                    <h3>
                      {room.results.draw
                        ? "Draw"
                        : `${asArray(room.results.rankings).find((row) => row.discordId === room.results?.winnerId)?.displayName ?? "Someone"} wins`}
                    </h3>
                    <ol>
                      {asArray(room.results.rankings).map((row) => (
                        <li key={row.discordId}>
                          #{row.placement} {row.displayName} · {row.score} pts · {row.kills} KO
                        </li>
                      ))}
                    </ol>
                    {isHost && (
                      <button type="button" className="snake-game__button" onClick={() => send({ type: "rematch" })}>
                        Rematch
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="snake-game__toolbar">
            <div className="snake-game__actions">
              <button
                type="button"
                className="snake-game__button snake-game__button--secondary"
                onClick={() => {
                  send({ type: "leave" });
                  setRoom(null);
                  roomCodeRef.current = null;
                }}
              >
                Leave room
              </button>
              <span className="snake-game__status">Share code {room.code}</span>
            </div>
            <p className="snake-game__instructions">Keyboard: Arrow keys or WASD</p>
          </div>

          <div className="snake-game__mobile-controls">
            <p>Touch controls</p>
            <div className="snake-game__dpad">
              <button type="button" aria-label="Move up" onClick={() => turn("UP")}>
                ↑
              </button>
              <button type="button" aria-label="Move left" onClick={() => turn("LEFT")}>
                ←
              </button>
              <button type="button" aria-label="Move down" onClick={() => turn("DOWN")}>
                ↓
              </button>
              <button type="button" aria-label="Move right" onClick={() => turn("RIGHT")}>
                →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getUnoSession,
  listUnoRooms,
  type UnoPublicRoom,
  type UnoRoomView,
} from "../../services/lobbyApi";
import UnoCardView from "./UnoCardView";
import "./MultiplayerUno.css";

const COLORS = ["RED", "YELLOW", "GREEN", "BLUE"] as const;

function resolveWsUrl(wsUrl: string): string {
  if (wsUrl.startsWith("ws")) {
    return wsUrl;
  }
  if (window.location.hostname.endsWith("vercel.app")) {
    return "wss://the-lobby-backend-sg.onrender.com/ws/uno";
  }
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${window.location.host}${wsUrl}`;
}

export default function MultiplayerUno() {
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef(0);
  const wantedRef = useRef(true);
  const connectGenRef = useRef(0);
  const roomCodeRef = useRef<string | null>(null);
  const pingRef = useRef<number | null>(null);

  const [discordId, setDiscordId] = useState("");
  const [status, setStatus] = useState("Connecting...");
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<UnoRoomView | null>(null);
  const [publicRooms, setPublicRooms] = useState<UnoPublicRoom[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [stacking, setStacking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingWildId, setPendingWildId] = useState<string | null>(null);
  const lastEventRef = useRef("");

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
      const session = await getUnoSession();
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
          room?: UnoRoomView;
          rooms?: UnoPublicRoom[];
          message?: string;
        };
        try {
          payload = JSON.parse(event.data) as typeof payload;
        } catch {
          return;
        }
        if ((payload.type === "room" || payload.type === "state") && payload.room) {
          setRoom(payload.room);
          roomCodeRef.current = payload.room.code;
          setError(null);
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
        setError(err instanceof Error ? err.message : "Unable to start UNO.");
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
      void listUnoRooms().then(setPublicRooms).catch(() => undefined);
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

  const state = room?.state;
  const me = room?.players.find((player) => player.discordId === discordId);
  const isHost = room?.hostId === discordId;
  const myTurn = state?.currentPlayerId === discordId;
  const latestEvent = state?.events?.[state.events.length - 1]?.text ?? "";

  useEffect(() => {
    if (latestEvent && latestEvent !== lastEventRef.current) {
      lastEventRef.current = latestEvent;
      setToast(latestEvent);
      const timer = window.setTimeout(() => setToast(null), 2600);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [latestEvent]);

  const opponents = useMemo(() => {
    if (!room) {
      return [];
    }
    return room.players.filter((player) => player.discordId !== discordId && !player.spectator);
  }, [room, discordId]);

  function playCard(cardId: string, color?: string, rank?: string) {
    if (rank === "WILD" || rank === "WILD_DRAW_FOUR") {
      setPendingWildId(cardId);
      return;
    }
    send({ type: "play", cardId, color });
  }

  function chooseColor(color: string) {
    if (pendingWildId) {
      send({ type: "play", cardId: pendingWildId, color });
      setPendingWildId(null);
      return;
    }
    send({ type: "color", color });
  }

  if (!room) {
    return (
      <div className="uno-game">
        <div className="uno-game__header">
          <div>
            <p className="uno-game__eyebrow">✦ MULTIPLAYER UNO ✦</p>
            <h2>Open a table</h2>
          </div>
          <span className="uno-game__status">{status}</span>
        </div>
        {error && <p className="uno-game__error">{error}</p>}
        <div className="uno-lobby">
          <div className="uno-card-panel">
            <h3>Create a room</h3>
            <label>
              Visibility
              <select value={visibility} onChange={(event) => setVisibility(event.target.value as "public" | "private")}>
                <option value="private">Private code</option>
                <option value="public">Public quick-join</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={stacking}
                onChange={(event) => setStacking(event.target.checked)}
              />{" "}
              Stack Draw Two / Draw Four
            </label>
            <button
              type="button"
              className="uno-btn"
              data-testid="uno-create"
              onClick={() => send({ type: "create", visibility, stacking })}
            >
              Create room
            </button>
          </div>
          <div className="uno-card-panel">
            <h3>Join</h3>
            <input
              data-testid="uno-join-code"
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={6}
            />
            <button
              type="button"
              className="uno-btn"
              data-testid="uno-join"
              onClick={() => send({ type: "join", code: joinCode.trim() })}
            >
              Join with code
            </button>
            <button type="button" className="uno-btn uno-btn--ghost" onClick={() => send({ type: "quick_join" })}>
              Quick join
            </button>
            <ul>
              {publicRooms.map((item) => (
                <li key={item.code}>
                  <button type="button" className="uno-btn uno-btn--ghost" onClick={() => send({ type: "join", code: item.code })}>
                    {item.code} · {item.players}/{item.maxPlayers}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const waiting = room.status === "waiting" || room.status === "countdown";
  const finished = room.status === "finished";

  return (
    <div className="uno-game">
      <div className="uno-game__header">
        <div>
          <p className="uno-game__eyebrow">✦ UNO ROOM {room.code} ✦</p>
          <h2>{waiting ? "Waiting room" : finished ? "Round over" : "Live table"}</h2>
        </div>
        <span className="uno-game__status">{status}</span>
      </div>
      {error && <p className="uno-game__error">{error}</p>}

      {waiting && (
        <div className="uno-card-panel" data-testid="uno-waiting">
          <p>
            Code <strong data-testid="uno-room-code">{room.code}</strong> · {room.players.filter((p) => !p.spectator).length}/10
            {room.countdown > 0 ? ` · starting in ${room.countdown}` : ""}
          </p>
          <ul>
            {room.players.map((player) => (
              <li key={player.discordId}>
                {player.displayName}
                {player.host ? " · host" : ""}
                {player.ready ? " · ready" : ""}
                {player.spectator ? " · watching" : ""}
              </li>
            ))}
          </ul>
          {isHost && (
            <label>
              <input
                type="checkbox"
                checked={room.stacking}
                onChange={(event) => send({ type: "settings", stacking: event.target.checked })}
              />{" "}
              Stack Draw Two / Draw Four
            </label>
          )}
          {!isHost && !me?.spectator && (
            <button type="button" className="uno-btn uno-btn--ghost" onClick={() => send({ type: "ready", ready: !me?.ready })}>
              {me?.ready ? "Unready" : "Ready"}
            </button>
          )}
          {isHost && (
            <button
              type="button"
              className="uno-btn"
              data-testid="uno-start"
              disabled={room.players.filter((player) => !player.spectator).length < 2}
              onClick={() => send({ type: "start" })}
            >
              Start match
            </button>
          )}
          <button
            type="button"
            className="uno-btn uno-btn--ghost"
            onClick={() => {
              send({ type: "leave" });
              setRoom(null);
              roomCodeRef.current = null;
            }}
          >
            Leave
          </button>
        </div>
      )}

      {room.status === "playing" && state && (
        <div className="uno-table" data-testid="uno-table">
          {toast && <div className="uno-toast">{toast}</div>}
          <div className="uno-opponents">
            {opponents.map((player) => {
              const live = state.players.find((row) => row.id === player.discordId);
              return (
                <div
                  key={player.discordId}
                  className={`uno-seat${state.currentPlayerId === player.discordId ? " is-turn" : ""}`}
                  data-testid={`uno-seat-${player.discordId}`}
                >
                  <strong>{player.displayName}</strong>
                  <div>{live?.cardCount ?? player.cardCount ?? 0} cards</div>
                  {live?.saidUno && <div>UNO</div>}
                  {live?.vulnerable && (
                    <button
                      type="button"
                      className="uno-btn"
                      data-testid={`uno-catch-${player.discordId}`}
                      onClick={() => send({ type: "catch", targetId: player.discordId })}
                    >
                      Catch
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="uno-center">
            <div className="uno-piles">
              <button
                type="button"
                className="uno-card uno-card--back"
                data-testid="uno-draw"
                onClick={() => myTurn && send({ type: "draw" })}
                disabled={!myTurn || Boolean(state.awaitingColor) || Boolean(state.pendingDrawFour)}
              >
                {state.drawPileCount}
              </button>
              <UnoCardView card={state.topDiscard} />
            </div>
            <div className="uno-meta">
              <span className={`uno-chip uno-chip--${state.currentColor}`}>{state.currentColor}</span>
              <span className="uno-chip">{state.direction === 1 ? "Clockwise" : "Counter-clockwise"}</span>
              <span className="uno-chip">
                {myTurn ? "Your turn" : `${room.players.find((p) => p.discordId === state.currentPlayerId)?.displayName ?? "Player"}'s turn`}
              </span>
            </div>
          </div>

          {(state.awaitingColor || pendingWildId) && myTurn && (
            <div className="uno-picker" data-testid="uno-color-picker">
              <strong>Choose a color</strong>
              <div className="uno-picker__colors">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    data-testid={`uno-color-${color}`}
                    aria-label={color}
                    style={{
                      background: color === "RED" ? "#dc2626" : color === "YELLOW" ? "#eab308" : color === "GREEN" ? "#16a34a" : "#2563eb",
                    }}
                    onClick={() => chooseColor(color)}
                  />
                ))}
              </div>
            </div>
          )}

          {state.pendingDrawFour && myTurn && (
            <div className="uno-actions">
              <button type="button" className="uno-btn" data-testid="uno-accept-wd4" onClick={() => send({ type: "accept_wd4" })}>
                Draw four
              </button>
              <button type="button" className="uno-btn uno-btn--ghost" data-testid="uno-challenge-wd4" onClick={() => send({ type: "challenge_wd4" })}>
                Challenge
              </button>
            </div>
          )}

          <div className="uno-actions">
            <button
              type="button"
              className="uno-btn"
              data-testid="uno-call"
              onClick={() => send({ type: "uno" })}
            >
              UNO
            </button>
            {myTurn && state.drewThisTurn && (
              <button type="button" className="uno-btn uno-btn--ghost" data-testid="uno-pass" onClick={() => send({ type: "pass" })}>
                Keep card
              </button>
            )}
          </div>

          <div className="uno-hand" data-testid="uno-hand">
            {state.hand.map((card) => (
              <UnoCardView
                key={card.id}
                card={card}
                playable={myTurn && state.playableIds.includes(card.id) && !state.awaitingColor && !state.pendingDrawFour}
                onClick={() => playCard(card.id, undefined, card.rank)}
              />
            ))}
          </div>
        </div>
      )}

      {finished && room.results && (
        <div className="uno-end" data-testid="uno-end">
          <h3>
            {room.results.winnerId === discordId ? "You won" : "Round over"} · {room.results.winnerScore} pts
          </h3>
          <ol>
            {room.results.rankings.map((row) => (
              <li key={row.discordId}>
                #{row.placement} {row.displayName} · {row.score} pts · {row.cardCount} left ({row.handPoints} hand pts)
              </li>
            ))}
          </ol>
          {isHost && (
            <button type="button" className="uno-btn" data-testid="uno-rematch" onClick={() => send({ type: "rematch" })}>
              Rematch
            </button>
          )}
          <button
            type="button"
            className="uno-btn uno-btn--ghost"
            onClick={() => {
              send({ type: "leave" });
              setRoom(null);
              roomCodeRef.current = null;
            }}
          >
            Leave
          </button>
        </div>
      )}
    </div>
  );
}

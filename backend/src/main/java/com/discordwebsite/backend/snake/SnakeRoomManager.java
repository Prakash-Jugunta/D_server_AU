package com.discordwebsite.backend.snake;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory Snake rooms. Persistence is handled by {@link SnakeResultRecorder}.
 */
public class SnakeRoomManager {

    public static final String GAME_KEY = "snake";
    static final long EMPTY_EXPIRE_MS = 30_000;
    static final long WAITING_IDLE_MS = 15 * 60_000;
    static final long FINISHED_IDLE_MS = 10 * 60_000;
    static final long DISCONNECT_GRACE_MS = 8_000;
    static final long AFK_MS = 25_000;
    static final int COUNTDOWN_SECONDS = 3;

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public interface Listener {
        void roomChanged(String code);

        void roomClosed(String code, String reason);

        void matchFinished(SnakeRoomView finished);
    }

    public record SnakeRoomView(
            String code,
            String status,
            String hostId,
            boolean publicRoom,
            String mode,
            String speed,
            int countdown,
            List<Map<String, Object>> players,
            Map<String, Object> state,
            Map<String, Object> results
    ) {
    }

    private final Map<String, SnakeRoom> rooms = new ConcurrentHashMap<>();
    private final Map<String, String> userRooms = new ConcurrentHashMap<>();
    private final SecureRandom codes = new SecureRandom();
    private final Random random;
    private final Listener listener;
    private final long disconnectGraceMs;
    private final long emptyExpireMs;

    public SnakeRoomManager(Listener listener) {
        this(listener, new Random(), DISCONNECT_GRACE_MS, EMPTY_EXPIRE_MS);
    }

    SnakeRoomManager(Listener listener, Random random, long disconnectGraceMs, long emptyExpireMs) {
        this.listener = listener == null ? new Listener() {
            @Override public void roomChanged(String code) {}
            @Override public void roomClosed(String code, String reason) {}
            @Override public void matchFinished(SnakeRoomView finished) {}
        } : listener;
        this.random = random;
        this.disconnectGraceMs = disconnectGraceMs;
        this.emptyExpireMs = emptyExpireMs;
    }

    public SnakeRoomView create(SnakeIdentity identity, boolean publicRoom, String mode, String speed, long now) {
        leave(identity.discordId(), now);
        String code = uniqueCode();
        SnakeRoom room = new SnakeRoom(code, publicRoom, identity, now, random);
        room.mode = SnakeEngine.Mode.parse(mode);
        room.speed = "fast".equalsIgnoreCase(speed) ? "fast" : "normal";
        rooms.put(code, room);
        userRooms.put(identity.discordId(), code);
        listener.roomChanged(code);
        return view(room);
    }

    public SnakeRoomView join(String rawCode, SnakeIdentity identity, long now) {
        String code = normalize(rawCode);
        SnakeRoom room = rooms.get(code);
        if (room == null) {
            throw new SnakeRoomException("No room found for that code.");
        }
        String previous = userRooms.get(identity.discordId());
        if (previous != null && !previous.equals(code)) {
            leave(identity.discordId(), now);
        }
        synchronized (room) {
            SnakeSeat existing = room.seats.get(identity.discordId());
            if (existing != null) {
                existing.connected = true;
                existing.disconnectedAt = 0;
                existing.lastHeardAt = now;
                existing.displayName = identity.displayName();
                existing.avatarUrl = identity.avatarUrl();
                room.emptySince = null;
                room.lastActivityAt = now;
                userRooms.put(identity.discordId(), code);
                listener.roomChanged(code);
                return view(room);
            }
            if ("waiting".equals(room.status) && room.seats.size() < SnakeRoom.MAX_PLAYERS) {
                String color = nextColor(room);
                room.seats.put(identity.discordId(), new SnakeSeat(
                        identity.discordId(), identity.displayName(), identity.avatarUrl(), color, now
                ));
            } else if (room.seats.size() >= SnakeRoom.MAX_PLAYERS && "waiting".equals(room.status)) {
                throw new SnakeRoomException("That room is already full.");
            } else {
                SnakeSeat spectator = new SnakeSeat(
                        identity.discordId(), identity.displayName(), identity.avatarUrl(), "#94a3b8", now
                );
                spectator.spectator = true;
                spectator.ready = true;
                room.seats.put(identity.discordId(), spectator);
            }
            room.emptySince = null;
            room.lastActivityAt = now;
            userRooms.put(identity.discordId(), code);
        }
        listener.roomChanged(code);
        return view(room);
    }

    public SnakeRoomView quickJoin(SnakeIdentity identity, long now) {
        SnakeRoom best = rooms.values().stream()
                .filter(SnakeRoom::isOpenForJoin)
                .filter(room -> room.publicRoom)
                .max(Comparator.comparingInt(room -> room.seats.size()))
                .orElse(null);
        if (best == null) {
            return create(identity, true, "LAST_STANDING", "normal", now);
        }
        return join(best.code, identity, now);
    }

    public void leave(String discordId, long now) {
        String code = userRooms.remove(discordId);
        if (code == null) {
            return;
        }
        SnakeRoom room = rooms.get(code);
        if (room == null) {
            return;
        }
        synchronized (room) {
            SnakeSeat seat = room.seats.remove(discordId);
            if (seat != null && room.engine != null && !seat.spectator) {
                room.engine.kill(discordId, SnakeEngine.DeathReason.DISCONNECT);
            }
            if (discordId.equals(room.hostId)) {
                room.hostId = room.seats.keySet().stream().findFirst().orElse(null);
            }
            if (room.connectedCount() == 0) {
                room.emptySince = now;
            }
            room.lastActivityAt = now;
            maybeFinishAfterLeave(room);
            notifyIfFinished(room);
        }
        listener.roomChanged(code);
    }

    public void disconnect(String discordId, long now) {
        String code = userRooms.get(discordId);
        if (code == null) {
            return;
        }
        SnakeRoom room = rooms.get(code);
        if (room == null) {
            return;
        }
        synchronized (room) {
            SnakeSeat seat = room.seats.get(discordId);
            if (seat == null) {
                return;
            }
            seat.connected = false;
            seat.disconnectedAt = now;
            if (room.connectedCount() == 0) {
                room.emptySince = now;
            }
        }
        listener.roomChanged(code);
    }

    public SnakeRoomView setReady(String discordId, boolean ready, long now) {
        SnakeRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureWaiting(room);
            SnakeSeat seat = requireSeat(room, discordId);
            if (!seat.spectator) {
                seat.ready = ready || discordId.equals(room.hostId);
            }
            seat.lastHeardAt = now;
            room.lastActivityAt = now;
            return view(room);
        }
    }

    public SnakeRoomView settings(String discordId, String mode, String speed, long now) {
        SnakeRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureHost(room, discordId);
            ensureWaiting(room);
            if (mode != null) {
                room.mode = SnakeEngine.Mode.parse(mode);
            }
            if (speed != null) {
                room.speed = "fast".equalsIgnoreCase(speed) ? "fast" : "normal";
            }
            room.lastActivityAt = now;
        }
        listener.roomChanged(room.code);
        return view(room);
    }

    public SnakeRoomView start(String discordId, long now) {
        SnakeRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureHost(room, discordId);
            ensureWaiting(room);
            long seated = room.seats.values().stream().filter(seat -> !seat.spectator).count();
            if (seated < 2) {
                throw new SnakeRoomException("Need at least two players to start.");
            }
            room.status = "countdown";
            room.countdown = COUNTDOWN_SECONDS;
            room.nextTickAt = now + 1000;
            room.lastActivityAt = now;
            room.resultRecorded = false;
        }
        listener.roomChanged(room.code);
        return view(room);
    }

    public void direction(String discordId, String dir, int seq, long now) {
        SnakeRoom room = requireUserRoom(discordId);
        synchronized (room) {
            SnakeSeat seat = requireSeat(room, discordId);
            seat.lastHeardAt = now;
            if (!"playing".equals(room.status) || room.engine == null || seat.spectator) {
                return;
            }
            SnakeDirection direction = SnakeDirection.parse(dir);
            room.engine.queueDirection(discordId, direction, seq);
            if (seq > 0) {
                seat.lastSeq = seq;
            }
        }
    }

    public void heard(String discordId, long now) {
        String code = userRooms.get(discordId);
        if (code == null) {
            return;
        }
        SnakeRoom room = rooms.get(code);
        if (room == null) {
            return;
        }
        synchronized (room) {
            SnakeSeat seat = room.seats.get(discordId);
            if (seat != null) {
                seat.lastHeardAt = now;
            }
        }
    }

    public SnakeRoomView rematch(String discordId, long now) {
        SnakeRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureHost(room, discordId);
            if (!"finished".equals(room.status)) {
                throw new SnakeRoomException("The round is still going.");
            }
            room.engine = null;
            room.status = "waiting";
            room.countdown = 0;
            room.resultRecorded = false;
            List<String> drop = new ArrayList<>();
            int colorIndex = 0;
            for (SnakeSeat seat : room.seats.values()) {
                if (!seat.connected) {
                    drop.add(seat.discordId);
                    continue;
                }
                seat.spectator = false;
                seat.ready = seat.discordId.equals(room.hostId);
                // color stays
                colorIndex++;
            }
            for (String id : drop) {
                room.seats.remove(id);
                userRooms.remove(id, room.code);
            }
            trimToMax(room);
            room.lastActivityAt = now;
        }
        listener.roomChanged(room.code);
        return view(room);
    }

    public SnakeRoomView requireView(String code) {
        SnakeRoom room = rooms.get(normalize(code));
        if (room == null) {
            throw new SnakeRoomException("No room found for that code.");
        }
        synchronized (room) {
            return view(room);
        }
    }

    public String roomOf(String discordId) {
        return userRooms.get(discordId);
    }

    public List<Map<String, Object>> listPublic() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (SnakeRoom room : rooms.values()) {
            synchronized (room) {
                if (!room.publicRoom || !"waiting".equals(room.status)) {
                    continue;
                }
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("code", room.code);
                row.put("players", room.seats.size());
                row.put("maxPlayers", SnakeRoom.MAX_PLAYERS);
                row.put("mode", room.mode.name());
                row.put("speed", room.speed);
                row.put("host", room.seats.get(room.hostId) == null ? "Host" : room.seats.get(room.hostId).displayName);
                list.add(row);
            }
        }
        return list;
    }

    public List<Map<String, Object>> listAll() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (SnakeRoom room : rooms.values()) {
            synchronized (room) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("game", "snake");
                row.put("code", room.code);
                row.put("status", room.status);
                row.put("players", playerViews(room));
                row.put("createdAt", room.createdAt.toString());
                list.add(row);
            }
        }
        return list;
    }

    public int roomCount() {
        return rooms.size();
    }

    public void close(String rawCode, String reason) {
        String code = normalize(rawCode);
        SnakeRoom room = rooms.remove(code);
        if (room == null) {
            return;
        }
        synchronized (room) {
            for (String id : room.seats.keySet()) {
                userRooms.remove(id, code);
            }
        }
        listener.roomClosed(code, reason == null ? "Room closed." : reason);
    }

    public void tick(long now) {
        for (SnakeRoom room : List.copyOf(rooms.values())) {
            boolean changed = false;
            boolean finishedNow = false;
            SnakeRoomView finishedView = null;
            synchronized (room) {
                expireDisconnects(room, now);
                expireAfk(room, now);
                if ("countdown".equals(room.status) && now >= room.nextTickAt) {
                    room.countdown--;
                    if (room.countdown <= 0) {
                        beginMatch(room, now);
                    } else {
                        room.nextTickAt = now + 1000;
                    }
                    changed = true;
                } else if ("playing".equals(room.status) && room.engine != null && now >= room.nextTickAt) {
                    SnakeEngine.TickReport report = room.engine.tickOnce();
                    room.nextTickAt = now + room.tickMs();
                    changed = true;
                    if (report.finished) {
                        room.status = "finished";
                    }
                }
                if ("finished".equals(room.status) && !room.resultRecorded && room.engine != null) {
                    room.resultRecorded = true;
                    finishedNow = true;
                    finishedView = view(room);
                    changed = true;
                }
                if (shouldExpire(room, now)) {
                    rooms.remove(room.code, room);
                    for (String id : room.seats.keySet()) {
                        userRooms.remove(id, room.code);
                    }
                    listener.roomClosed(room.code, "Room expired.");
                    continue;
                }
            }
            if (changed) {
                listener.roomChanged(room.code);
            }
            if (finishedNow && finishedView != null) {
                listener.matchFinished(finishedView);
            }
        }
    }

    public List<String> drainFinishedCodes() {
        return List.of();
    }

    private void beginMatch(SnakeRoom room, long now) {
        List<SnakeSeat> playing = room.seats.values().stream().filter(seat -> !seat.spectator && seat.connected).toList();
        if (playing.size() < 2) {
            room.status = "waiting";
            room.countdown = 0;
            return;
        }
        int[] grid = SnakeEngine.gridForPlayers(playing.size());
        int timed = room.mode == SnakeEngine.Mode.TIMED ? room.timedTicks() : SnakeEngine.MAX_ROUND_TICKS;
        SnakeEngine engine = new SnakeEngine(grid[0], grid[1], room.mode, room.random, timed);
        for (SnakeSeat seat : playing) {
            engine.addPlayer(seat.discordId, seat.displayName);
            seat.ready = true;
        }
        engine.start();
        room.engine = engine;
        room.status = "playing";
        room.countdown = 0;
        room.nextTickAt = now + room.tickMs();
        room.resultRecorded = false;
    }

    private void expireDisconnects(SnakeRoom room, long now) {
        List<String> remove = new ArrayList<>();
        for (SnakeSeat seat : room.seats.values()) {
            if (seat.connected || seat.disconnectedAt == 0) {
                continue;
            }
            if (now - seat.disconnectedAt < disconnectGraceMs) {
                continue;
            }
            if ("waiting".equals(room.status) || "finished".equals(room.status) || seat.spectator) {
                remove.add(seat.discordId);
            } else if (room.engine != null) {
                room.engine.kill(seat.discordId, SnakeEngine.DeathReason.DISCONNECT);
                seat.spectator = true;
            }
        }
        for (String id : remove) {
            room.seats.remove(id);
            userRooms.remove(id, room.code);
            if (id.equals(room.hostId)) {
                room.hostId = room.seats.keySet().stream().findFirst().orElse(null);
            }
        }
        if (room.engine != null && "playing".equals(room.status) && room.engine.finished()) {
            room.status = "finished";
        }
        if (room.connectedCount() == 0 && room.emptySince == null) {
            room.emptySince = now;
        }
    }

    private void expireAfk(SnakeRoom room, long now) {
        if (!"playing".equals(room.status) || room.engine == null) {
            return;
        }
        for (SnakeSeat seat : room.seats.values()) {
            if (!seat.connected || seat.spectator) {
                continue;
            }
            SnakeEngine.Snake snake = room.engine.snake(seat.discordId);
            if (snake != null && snake.alive && now - seat.lastHeardAt >= AFK_MS) {
                room.engine.kill(seat.discordId, SnakeEngine.DeathReason.AFK);
            }
        }
        if (room.engine.finished()) {
            room.status = "finished";
        }
    }

    private boolean shouldExpire(SnakeRoom room, long now) {
        if (room.connectedCount() == 0) {
            long since = room.emptySince == null ? now : room.emptySince;
            return now - since >= emptyExpireMs;
        }
        long idle = now - room.lastActivityAt;
        if ("waiting".equals(room.status) && idle >= WAITING_IDLE_MS) {
            return true;
        }
        return "finished".equals(room.status) && idle >= FINISHED_IDLE_MS;
    }

    private void maybeFinishAfterLeave(SnakeRoom room) {
        if (room.engine != null && "playing".equals(room.status) && room.engine.finished()) {
            room.status = "finished";
        }
    }

    private void notifyIfFinished(SnakeRoom room) {
        if ("finished".equals(room.status) && !room.resultRecorded && room.engine != null) {
            room.resultRecorded = true;
            listener.matchFinished(view(room));
        }
    }

    private SnakeRoomView view(SnakeRoom room) {
        Map<String, Object> state = null;
        Map<String, Object> results = null;
        if (room.engine != null) {
            state = new LinkedHashMap<>();
            state.put("tick", room.engine.tick());
            state.put("cols", room.engine.cols());
            state.put("rows", room.engine.rows());
            state.put("tickMs", room.tickMs());
            state.put("mode", room.mode.name());
            state.put("snakes", decorateSnakes(room));
            state.put("foods", room.engine.foodSnapshots());
            state.put("feed", room.engine.feedSnapshots());
            state.put("alive", room.engine.aliveCount());
        }
        if ("finished".equals(room.status) && room.engine != null) {
            results = new LinkedHashMap<>();
            results.put("winnerId", room.engine.winnerId() == null ? "" : room.engine.winnerId());
            results.put("draw", room.engine.draw());
            results.put("rankings", rankings(room));
        }
        return new SnakeRoomView(
                room.code,
                room.status,
                room.hostId == null ? "" : room.hostId,
                room.publicRoom,
                room.mode.name(),
                room.speed,
                room.countdown,
                playerViews(room),
                state,
                results
        );
    }

    private List<Map<String, Object>> decorateSnakes(SnakeRoom room) {
        List<Map<String, Object>> snakes = room.engine.snakeSnapshots();
        for (Map<String, Object> snake : snakes) {
            SnakeSeat seat = room.seats.get(String.valueOf(snake.get("id")));
            if (seat != null) {
                snake.put("color", seat.color);
                snake.put("avatarUrl", seat.avatarUrl);
                snake.put("name", seat.displayName);
            }
        }
        return snakes;
    }

    private List<Map<String, Object>> rankings(SnakeRoom room) {
        List<Map<String, Object>> rows = new ArrayList<>();
        int place = 1;
        for (SnakeEngine.Snake snake : room.engine.rankings()) {
            SnakeSeat seat = room.seats.get(snake.id);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("discordId", snake.id);
            row.put("displayName", seat == null ? snake.name : seat.displayName);
            row.put("score", snake.score);
            row.put("kills", snake.kills);
            row.put("length", snake.length());
            row.put("alive", snake.alive);
            row.put("placement", place++);
            rows.add(row);
        }
        return rows;
    }

    private List<Map<String, Object>> playerViews(SnakeRoom room) {
        List<Map<String, Object>> players = new ArrayList<>();
        for (SnakeSeat seat : room.seats.values()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("discordId", seat.discordId);
            row.put("displayName", seat.displayName);
            row.put("avatarUrl", seat.avatarUrl);
            row.put("color", seat.color);
            row.put("ready", seat.ready || seat.discordId.equals(room.hostId));
            row.put("connected", seat.connected);
            row.put("spectator", seat.spectator);
            row.put("host", seat.discordId.equals(room.hostId));
            players.add(row);
        }
        return players;
    }

    private SnakeRoom requireUserRoom(String discordId) {
        String code = userRooms.get(discordId);
        if (code == null) {
            throw new SnakeRoomException("Join a room first.");
        }
        SnakeRoom room = rooms.get(code);
        if (room == null) {
            throw new SnakeRoomException("That room is gone.");
        }
        return room;
    }

    private static SnakeSeat requireSeat(SnakeRoom room, String discordId) {
        SnakeSeat seat = room.seats.get(discordId);
        if (seat == null) {
            throw new SnakeRoomException("You are not in this room.");
        }
        return seat;
    }

    private static void ensureHost(SnakeRoom room, String discordId) {
        if (!discordId.equals(room.hostId)) {
            throw new SnakeRoomException("Only the host can do that.");
        }
    }

    private static void ensureWaiting(SnakeRoom room) {
        if (!"waiting".equals(room.status)) {
            throw new SnakeRoomException("The room is not in the lobby.");
        }
    }

    private static String nextColor(SnakeRoom room) {
        boolean[] used = new boolean[SnakeRoom.COLORS.length];
        for (SnakeSeat seat : room.seats.values()) {
            for (int i = 0; i < SnakeRoom.COLORS.length; i++) {
                if (SnakeRoom.COLORS[i].equals(seat.color)) {
                    used[i] = true;
                }
            }
        }
        for (int i = 0; i < used.length; i++) {
            if (!used[i]) {
                return SnakeRoom.COLORS[i];
            }
        }
        return SnakeRoom.COLORS[room.seats.size() % SnakeRoom.COLORS.length];
    }

    private static void trimToMax(SnakeRoom room) {
        if (room.seats.size() <= SnakeRoom.MAX_PLAYERS) {
            return;
        }
        List<String> extras = new ArrayList<>();
        int index = 0;
        for (SnakeSeat seat : room.seats.values()) {
            if (index++ >= SnakeRoom.MAX_PLAYERS) {
                extras.add(seat.discordId);
            }
        }
        for (String id : extras) {
            room.seats.remove(id);
        }
    }

    private String uniqueCode() {
        for (int attempt = 0; attempt < 24; attempt++) {
            StringBuilder code = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                code.append(ALPHABET.charAt(codes.nextInt(ALPHABET.length())));
            }
            if (!rooms.containsKey(code.toString())) {
                return code.toString();
            }
        }
        throw new SnakeRoomException("Could not allocate a room code.");
    }

    private static String normalize(String code) {
        if (code == null || code.isBlank()) {
            throw new SnakeRoomException("Room code is required.");
        }
        return code.trim().toUpperCase();
    }
}

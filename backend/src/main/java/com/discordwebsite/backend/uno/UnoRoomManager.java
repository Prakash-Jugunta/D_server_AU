package com.discordwebsite.backend.uno;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory UNO rooms. Persistence is handled by {@link UnoResultRecorder}.
 */
public class UnoRoomManager {

    public static final String GAME_KEY = "uno";
    static final long EMPTY_EXPIRE_MS = 30_000;
    static final long WAITING_IDLE_MS = 15 * 60_000;
    static final long FINISHED_IDLE_MS = 10 * 60_000;
    static final long DISCONNECT_GRACE_MS = 8_000;
    static final long TURN_MS = 25_000;
    static final int COUNTDOWN_SECONDS = 3;

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public interface Listener {
        void roomChanged(String code);

        void roomClosed(String code, String reason);

        void matchFinished(String code);
    }

    public record UnoRoomView(
            String code,
            String status,
            String hostId,
            boolean publicRoom,
            boolean stacking,
            int countdown,
            long turnEndsAt,
            List<Map<String, Object>> players,
            Map<String, Object> state,
            Map<String, Object> results
    ) {
    }

    private final Map<String, UnoRoom> rooms = new ConcurrentHashMap<>();
    private final Map<String, String> userRooms = new ConcurrentHashMap<>();
    private final SecureRandom codes = new SecureRandom();
    private final Random random;
    private final Listener listener;
    private final long disconnectGraceMs;
    private final long emptyExpireMs;
    private final long turnMs;

    public UnoRoomManager(Listener listener) {
        this(listener, new Random(), DISCONNECT_GRACE_MS, EMPTY_EXPIRE_MS, TURN_MS);
    }

    UnoRoomManager(Listener listener, Random random, long disconnectGraceMs, long emptyExpireMs, long turnMs) {
        this.listener = listener == null ? new Listener() {
            @Override public void roomChanged(String code) {}
            @Override public void roomClosed(String code, String reason) {}
            @Override public void matchFinished(String code) {}
        } : listener;
        this.random = random;
        this.disconnectGraceMs = disconnectGraceMs;
        this.emptyExpireMs = emptyExpireMs;
        this.turnMs = turnMs;
    }

    public UnoRoomView create(UnoIdentity identity, boolean publicRoom, boolean stacking, long now) {
        leave(identity.discordId(), now);
        String code = uniqueCode();
        UnoRoom room = new UnoRoom(code, publicRoom, identity, now, random);
        room.stacking = stacking;
        rooms.put(code, room);
        userRooms.put(identity.discordId(), code);
        listener.roomChanged(code);
        return viewFor(room, identity.discordId());
    }

    public UnoRoomView join(String rawCode, UnoIdentity identity, long now) {
        String code = normalize(rawCode);
        UnoRoom room = rooms.get(code);
        if (room == null) {
            throw new UnoRoomException("No room found for that code.");
        }
        String previous = userRooms.get(identity.discordId());
        if (previous != null && !previous.equals(code)) {
            leave(identity.discordId(), now);
        }
        synchronized (room) {
            UnoSeat existing = room.seats.get(identity.discordId());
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
                return viewFor(room, identity.discordId());
            }
            if ("waiting".equals(room.status) && room.seatedCount() < UnoRoom.MAX_PLAYERS) {
                room.seats.put(identity.discordId(), new UnoSeat(
                        identity.discordId(), identity.displayName(), identity.avatarUrl(), now
                ));
            } else if (room.seatedCount() >= UnoRoom.MAX_PLAYERS && "waiting".equals(room.status)) {
                throw new UnoRoomException("That room is already full.");
            } else {
                UnoSeat spectator = new UnoSeat(
                        identity.discordId(), identity.displayName(), identity.avatarUrl(), now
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
        return viewFor(room, identity.discordId());
    }

    public UnoRoomView quickJoin(UnoIdentity identity, long now) {
        UnoRoom best = rooms.values().stream()
                .filter(UnoRoom::isOpenForJoin)
                .filter(room -> room.publicRoom)
                .max(Comparator.comparingInt(UnoRoom::seatedCount))
                .orElse(null);
        if (best == null) {
            return create(identity, true, false, now);
        }
        return join(best.code, identity, now);
    }

    public void leave(String discordId, long now) {
        String code = userRooms.remove(discordId);
        if (code == null) {
            return;
        }
        UnoRoom room = rooms.get(code);
        if (room == null) {
            return;
        }
        synchronized (room) {
            UnoSeat seat = room.seats.remove(discordId);
            if (seat != null && room.engine != null && !seat.spectator && "playing".equals(room.status)) {
                room.engine.removePlayer(discordId);
                refreshTurnClock(room, now);
            }
            if (discordId.equals(room.hostId)) {
                room.hostId = room.seats.keySet().stream().findFirst().orElse(null);
            }
            if (room.connectedCount() == 0) {
                room.emptySince = now;
            }
            room.lastActivityAt = now;
            finishIfNeeded(room);
        }
        listener.roomChanged(code);
    }

    public void disconnect(String discordId, long now) {
        String code = userRooms.get(discordId);
        if (code == null) {
            return;
        }
        UnoRoom room = rooms.get(code);
        if (room == null) {
            return;
        }
        synchronized (room) {
            UnoSeat seat = room.seats.get(discordId);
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

    public UnoRoomView setReady(String discordId, boolean ready, long now) {
        UnoRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureWaiting(room);
            UnoSeat seat = requireSeat(room, discordId);
            if (!seat.spectator) {
                seat.ready = ready || discordId.equals(room.hostId);
            }
            seat.lastHeardAt = now;
            room.lastActivityAt = now;
            return viewFor(room, discordId);
        }
    }

    public UnoRoomView settings(String discordId, Boolean stacking, long now) {
        UnoRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureHost(room, discordId);
            ensureWaiting(room);
            if (stacking != null) {
                room.stacking = stacking;
            }
            room.lastActivityAt = now;
        }
        listener.roomChanged(room.code);
        return viewFor(room, discordId);
    }

    public UnoRoomView start(String discordId, long now) {
        UnoRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureHost(room, discordId);
            ensureWaiting(room);
            if (room.seatedCount() < UnoRoom.MIN_PLAYERS) {
                throw new UnoRoomException("Need at least two players to start.");
            }
            room.status = "countdown";
            room.countdown = COUNTDOWN_SECONDS;
            room.nextTickAt = now + 1000;
            room.lastActivityAt = now;
            room.resultRecorded = false;
        }
        listener.roomChanged(room.code);
        return viewFor(room, discordId);
    }

    public void play(String discordId, String cardId, String color, long now) {
        act(discordId, now, room -> room.engine.play(discordId, cardId, color));
    }

    public void chooseColor(String discordId, String color, long now) {
        act(discordId, now, room -> room.engine.chooseColor(discordId, color));
    }

    public void draw(String discordId, long now) {
        act(discordId, now, room -> room.engine.draw(discordId));
    }

    public void pass(String discordId, long now) {
        act(discordId, now, room -> room.engine.pass(discordId));
    }

    public void callUno(String discordId, long now) {
        act(discordId, now, room -> room.engine.callUno(discordId));
    }

    public void catchUno(String discordId, String targetId, long now) {
        act(discordId, now, room -> room.engine.catchUno(discordId, targetId));
    }

    public void acceptDrawFour(String discordId, long now) {
        act(discordId, now, room -> room.engine.acceptDrawFour(discordId));
    }

    public void challengeDrawFour(String discordId, long now) {
        act(discordId, now, room -> room.engine.challengeDrawFour(discordId));
    }

    public void heard(String discordId, long now) {
        String code = userRooms.get(discordId);
        if (code == null) {
            return;
        }
        UnoRoom room = rooms.get(code);
        if (room == null) {
            return;
        }
        synchronized (room) {
            UnoSeat seat = room.seats.get(discordId);
            if (seat != null) {
                seat.lastHeardAt = now;
            }
        }
    }

    public UnoRoomView rematch(String discordId, long now) {
        UnoRoom room = requireUserRoom(discordId);
        synchronized (room) {
            ensureHost(room, discordId);
            if (!"finished".equals(room.status)) {
                throw new UnoRoomException("The round is still going.");
            }
            room.engine = null;
            room.status = "waiting";
            room.countdown = 0;
            room.resultRecorded = false;
            room.turnEndsAt = 0;
            List<String> drop = new ArrayList<>();
            for (UnoSeat seat : room.seats.values()) {
                if (!seat.connected) {
                    drop.add(seat.discordId);
                    continue;
                }
                seat.spectator = false;
                seat.ready = seat.discordId.equals(room.hostId);
            }
            for (String id : drop) {
                room.seats.remove(id);
                userRooms.remove(id, room.code);
            }
            trimToMax(room);
            room.lastActivityAt = now;
        }
        listener.roomChanged(room.code);
        return viewFor(room, discordId);
    }

    public UnoRoomView viewFor(String code, String viewerId) {
        UnoRoom room = rooms.get(normalize(code));
        if (room == null) {
            throw new UnoRoomException("No room found for that code.");
        }
        synchronized (room) {
            return viewFor(room, viewerId);
        }
    }

    public String roomOf(String discordId) {
        return userRooms.get(discordId);
    }

    public List<Map<String, Object>> listPublic() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (UnoRoom room : rooms.values()) {
            synchronized (room) {
                if (!room.publicRoom || !"waiting".equals(room.status)) {
                    continue;
                }
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("code", room.code);
                row.put("players", room.seatedCount());
                row.put("maxPlayers", UnoRoom.MAX_PLAYERS);
                row.put("stacking", room.stacking);
                row.put("host", room.seats.get(room.hostId) == null ? "Host" : room.seats.get(room.hostId).displayName);
                list.add(row);
            }
        }
        return list;
    }

    public List<Map<String, Object>> listAll() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (UnoRoom room : rooms.values()) {
            synchronized (room) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("game", "uno");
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
        UnoRoom room = rooms.remove(code);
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
        for (UnoRoom room : List.copyOf(rooms.values())) {
            boolean changed = false;
            boolean finishedNow = false;
            synchronized (room) {
                expireDisconnects(room, now);
                if ("countdown".equals(room.status) && now >= room.nextTickAt) {
                    room.countdown--;
                    if (room.countdown <= 0) {
                        beginMatch(room, now);
                    } else {
                        room.nextTickAt = now + 1000;
                    }
                    changed = true;
                } else if ("playing".equals(room.status) && room.engine != null && !room.engine.finished()
                        && room.turnEndsAt > 0 && now >= room.turnEndsAt) {
                    room.engine.timeout();
                    refreshTurnClock(room, now);
                    changed = true;
                }
                if ("playing".equals(room.status) && room.engine != null && room.engine.finished()) {
                    room.status = "finished";
                    changed = true;
                }
                if ("finished".equals(room.status) && !room.resultRecorded && room.engine != null) {
                    room.resultRecorded = true;
                    finishedNow = true;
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
            if (finishedNow) {
                listener.matchFinished(room.code);
            }
        }
    }

    private void act(String discordId, long now, RoomAction action) {
        UnoRoom room = requireUserRoom(discordId);
        synchronized (room) {
            UnoSeat seat = requireSeat(room, discordId);
            seat.lastHeardAt = now;
            if (!"playing".equals(room.status) || room.engine == null || seat.spectator) {
                throw new UnoRoomException("The match is not in play.");
            }
            action.run(room);
            room.lastActivityAt = now;
            refreshTurnClock(room, now);
            finishIfNeeded(room);
        }
        listener.roomChanged(room.code);
    }

    private void beginMatch(UnoRoom room, long now) {
        List<UnoSeat> playing = room.seats.values().stream()
                .filter(seat -> !seat.spectator && seat.connected)
                .toList();
        if (playing.size() < UnoRoom.MIN_PLAYERS) {
            room.status = "waiting";
            room.countdown = 0;
            return;
        }
        List<UnoEngine.Seat> seats = new ArrayList<>();
        for (UnoSeat seat : playing) {
            seats.add(new UnoEngine.Seat(seat.discordId, seat.displayName));
            seat.ready = true;
        }
        UnoEngine engine = new UnoEngine(seats, room.random, room.stacking);
        engine.start();
        room.engine = engine;
        room.status = "playing";
        room.countdown = 0;
        room.resultRecorded = false;
        refreshTurnClock(room, now);
    }

    private void refreshTurnClock(UnoRoom room, long now) {
        if (room.engine == null || room.engine.finished()) {
            room.turnEndsAt = 0;
            return;
        }
        room.turnEndsAt = now + turnMs;
        room.lastSeq = 0;
    }

    private void expireDisconnects(UnoRoom room, long now) {
        List<String> remove = new ArrayList<>();
        for (UnoSeat seat : room.seats.values()) {
            if (seat.connected || seat.disconnectedAt == 0) {
                continue;
            }
            if (now - seat.disconnectedAt < disconnectGraceMs) {
                continue;
            }
            if ("waiting".equals(room.status) || "finished".equals(room.status) || seat.spectator) {
                remove.add(seat.discordId);
            } else if (room.engine != null && "playing".equals(room.status)) {
                room.engine.removePlayer(seat.discordId);
                seat.spectator = true;
                refreshTurnClock(room, now);
            }
        }
        for (String id : remove) {
            room.seats.remove(id);
            userRooms.remove(id, room.code);
            if (id.equals(room.hostId)) {
                room.hostId = room.seats.keySet().stream().findFirst().orElse(null);
            }
        }
        finishIfNeeded(room);
        if (room.connectedCount() == 0 && room.emptySince == null) {
            room.emptySince = now;
        }
    }

    private boolean shouldExpire(UnoRoom room, long now) {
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

    private void finishIfNeeded(UnoRoom room) {
        if (room.engine != null && "playing".equals(room.status) && room.engine.finished()) {
            room.status = "finished";
        }
        if ("finished".equals(room.status) && !room.resultRecorded && room.engine != null) {
            room.resultRecorded = true;
            listener.matchFinished(room.code);
        }
    }

    private UnoRoomView viewFor(UnoRoom room, String viewerId) {
        Map<String, Object> state = null;
        Map<String, Object> results = null;
        if (room.engine != null) {
            state = room.engine.publicState(viewerId);
            state.put("turnEndsAt", room.turnEndsAt);
        }
        if ("finished".equals(room.status) && room.engine != null) {
            results = room.engine.results();
        }
        return new UnoRoomView(
                room.code,
                room.status,
                room.hostId == null ? "" : room.hostId,
                room.publicRoom,
                room.stacking,
                room.countdown,
                room.turnEndsAt,
                playerViews(room),
                state,
                results
        );
    }

    private List<Map<String, Object>> playerViews(UnoRoom room) {
        List<Map<String, Object>> players = new ArrayList<>();
        for (UnoSeat seat : room.seats.values()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("discordId", seat.discordId);
            row.put("displayName", seat.displayName);
            row.put("avatarUrl", seat.avatarUrl);
            row.put("ready", seat.ready || seat.discordId.equals(room.hostId));
            row.put("connected", seat.connected);
            row.put("spectator", seat.spectator);
            row.put("host", seat.discordId.equals(room.hostId));
            if (room.engine != null && !seat.spectator) {
                row.put("cardCount", room.engine.hand(seat.discordId).size());
            }
            players.add(row);
        }
        return players;
    }

    private UnoRoom requireUserRoom(String discordId) {
        String code = userRooms.get(discordId);
        if (code == null) {
            throw new UnoRoomException("Join a room first.");
        }
        UnoRoom room = rooms.get(code);
        if (room == null) {
            throw new UnoRoomException("That room is gone.");
        }
        return room;
    }

    private static UnoSeat requireSeat(UnoRoom room, String discordId) {
        UnoSeat seat = room.seats.get(discordId);
        if (seat == null) {
            throw new UnoRoomException("You are not in this room.");
        }
        return seat;
    }

    private static void ensureHost(UnoRoom room, String discordId) {
        if (!discordId.equals(room.hostId)) {
            throw new UnoRoomException("Only the host can do that.");
        }
    }

    private static void ensureWaiting(UnoRoom room) {
        if (!"waiting".equals(room.status)) {
            throw new UnoRoomException("The room is not in the lobby.");
        }
    }

    private static void trimToMax(UnoRoom room) {
        if (room.seatedCount() <= UnoRoom.MAX_PLAYERS) {
            return;
        }
        List<String> extras = new ArrayList<>();
        int index = 0;
        for (UnoSeat seat : room.seats.values()) {
            if (!seat.spectator && index++ >= UnoRoom.MAX_PLAYERS) {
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
        throw new UnoRoomException("Could not allocate a room code.");
    }

    private static String normalize(String code) {
        if (code == null || code.isBlank()) {
            throw new UnoRoomException("Room code is required.");
        }
        return code.trim().toUpperCase();
    }

    @FunctionalInterface
    private interface RoomAction {
        void run(UnoRoom room);
    }
}

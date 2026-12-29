package com.discordwebsite.backend.play;

import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GameRoomService {

    public static final String GAME_KEY = "connect-four";
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final Map<String, GameRoom> rooms = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final UserDirectoryService users;
    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<LeaderboardRepository> leaderboard;
    private final ObjectProvider<MatchHistoryRepository> matches;

    public GameRoomService(
            UserDirectoryService users,
            DatabaseAvailability databaseAvailability,
            ObjectProvider<LeaderboardRepository> leaderboard,
            ObjectProvider<MatchHistoryRepository> matches
    ) {
        this.users = users;
        this.databaseAvailability = databaseAvailability;
        this.leaderboard = leaderboard;
        this.matches = matches;
    }

    public GameRoom create(DiscordIdentity identity) {
        users.remember(identity);
        String code = uniqueCode();
        GamePlayer host = new GamePlayer(identity.id(), identity.displayName(), identity.avatarUrl(), ConnectFourEngine.RED);
        GameRoom room = new GameRoom(code, host);
        rooms.put(code, room);
        return room;
    }

    public GameRoom join(String code, DiscordIdentity identity) {
        users.remember(identity);
        GameRoom room = require(code);
        GamePlayer guest = new GamePlayer(identity.id(), identity.displayName(), identity.avatarUrl(), ConnectFourEngine.GOLD);
        if (!room.join(guest)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That room is already full.");
        }
        return room;
    }

    public GameRoom require(String code) {
        if (code == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room code is required.");
        }
        GameRoom room = rooms.get(code.trim().toUpperCase());
        if (room == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No room found for that code.");
        }
        return room;
    }

    public List<GameRoom> list() {
        return rooms.values().stream()
                .sorted(Comparator.comparing(GameRoom::getCreatedAt).reversed())
                .toList();
    }

    public void close(String code) {
        rooms.remove(code.trim().toUpperCase());
    }

    public boolean move(String code, String discordId, int column) {
        GameRoom room = require(code);
        boolean moved = room.drop(discordId, column);
        if (moved && room.getEngine().isFinished()) {
            recordResult(room);
        }
        return moved;
    }

    public void rematch(String code, String discordId) {
        GameRoom room = require(code);
        if (!room.contains(discordId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not in this room.");
        }
        room.rematch();
    }

    public Map<String, Object> snapshot(GameRoom room) {
        ConnectFourEngine engine = room.getEngine();
        Integer winnerSeat = engine.getWinner();
        String winnerId = null;
        if (winnerSeat != null) {
            winnerId = winnerSeat == ConnectFourEngine.RED
                    ? room.getHost().discordId()
                    : room.getGuest() == null ? null : room.getGuest().discordId();
        }

        List<Map<String, Object>> players = new ArrayList<>();
        for (GamePlayer player : room.players()) {
            players.add(Map.of(
                    "discordId", player.discordId(),
                    "displayName", player.displayName(),
                    "avatarUrl", player.avatarUrl() == null ? "" : player.avatarUrl(),
                    "seat", player.seat()
            ));
        }

        return Map.ofEntries(
                Map.entry("code", room.getCode()),
                Map.entry("status", room.getStatus()),
                Map.entry("board", engine.snapshot()),
                Map.entry("currentPlayer", engine.getCurrentPlayer()),
                Map.entry("winnerSeat", winnerSeat == null ? 0 : winnerSeat),
                Map.entry("winnerId", winnerId == null ? "" : winnerId),
                Map.entry("draw", engine.isDraw()),
                Map.entry("players", players),
                Map.entry("createdAt", room.getCreatedAt().toString())
        );
    }

    @Transactional
    protected void recordResult(GameRoom room) {
        if (!databaseAvailability.isEnabled() || !room.markResultRecorded()) {
            return;
        }
        LeaderboardRepository leaderboardRepository = leaderboard.getIfAvailable();
        MatchHistoryRepository matchHistoryRepository = matches.getIfAvailable();
        if (leaderboardRepository == null || matchHistoryRepository == null || room.getGuest() == null) {
            return;
        }

        Instant now = Instant.now();
        String hostId = room.getHost().discordId();
        String guestId = room.getGuest().discordId();
        ConnectFourEngine engine = room.getEngine();

        if (engine.isDraw()) {
            LeaderboardEntry hostEntry = entry(leaderboardRepository, hostId, now);
            LeaderboardEntry guestEntry = entry(leaderboardRepository, guestId, now);
            hostEntry.recordDraw(now);
            guestEntry.recordDraw(now);
            leaderboardRepository.save(hostEntry);
            leaderboardRepository.save(guestEntry);
            matchHistoryRepository.save(new MatchHistory(
                    GAME_KEY, room.getCode(), hostId, guestId, null, "draw", now
            ));
            return;
        }

        String winnerId = engine.getWinner() == ConnectFourEngine.RED ? hostId : guestId;
        String loserId = winnerId.equals(hostId) ? guestId : hostId;
        LeaderboardEntry winnerEntry = entry(leaderboardRepository, winnerId, now);
        LeaderboardEntry loserEntry = entry(leaderboardRepository, loserId, now);
        winnerEntry.recordWin(now);
        loserEntry.recordLoss(now);
        leaderboardRepository.save(winnerEntry);
        leaderboardRepository.save(loserEntry);
        matchHistoryRepository.save(new MatchHistory(
                GAME_KEY, room.getCode(), hostId, guestId, winnerId, "win", now
        ));
    }

    private LeaderboardEntry entry(LeaderboardRepository repository, String discordId, Instant now) {
        return repository.findById(new LeaderboardEntry.LeaderboardId(discordId, GAME_KEY))
                .orElseGet(() -> repository.save(new LeaderboardEntry(discordId, GAME_KEY, now)));
    }

    private String uniqueCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder code = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
            }
            if (!rooms.containsKey(code.toString())) {
                return code.toString();
            }
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Could not allocate a room code.");
    }
}

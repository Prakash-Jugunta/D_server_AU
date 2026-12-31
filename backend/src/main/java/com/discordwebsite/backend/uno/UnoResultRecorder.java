package com.discordwebsite.backend.uno;

import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.play.LeaderboardEntry;
import com.discordwebsite.backend.play.LeaderboardRepository;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class UnoResultRecorder {

    private final DatabaseAvailability databaseAvailability;
    private final UserDirectoryService users;
    private final ObjectProvider<LeaderboardRepository> leaderboard;
    private final ObjectProvider<UnoMatchRepository> matches;
    private final ObjectProvider<UnoMatchPlayerRepository> matchPlayers;

    public UnoResultRecorder(
            DatabaseAvailability databaseAvailability,
            UserDirectoryService users,
            ObjectProvider<LeaderboardRepository> leaderboard,
            ObjectProvider<UnoMatchRepository> matches,
            ObjectProvider<UnoMatchPlayerRepository> matchPlayers
    ) {
        this.databaseAvailability = databaseAvailability;
        this.users = users;
        this.leaderboard = leaderboard;
        this.matches = matches;
        this.matchPlayers = matchPlayers;
    }

    @Transactional
    public void record(UnoRoomManager.UnoRoomView finished) {
        if (!databaseAvailability.isEnabled() || finished == null || finished.results() == null) {
            return;
        }
        LeaderboardRepository leaderboardRepository = leaderboard.getIfAvailable();
        UnoMatchRepository matchRepository = matches.getIfAvailable();
        UnoMatchPlayerRepository playerRepository = matchPlayers.getIfAvailable();
        if (leaderboardRepository == null || matchRepository == null || playerRepository == null) {
            return;
        }

        Instant now = Instant.now();
        String winnerId = String.valueOf(finished.results().getOrDefault("winnerId", ""));
        int winnerScore = asInt(finished.results().get("winnerScore"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rankings = (List<Map<String, Object>>) finished.results().get("rankings");
        if (rankings == null || rankings.isEmpty()) {
            return;
        }

        UnoMatch match = matchRepository.save(new UnoMatch(
                finished.code(),
                winnerId.isBlank() ? null : winnerId,
                winnerId.isBlank() ? "draw" : "win",
                rankings.size(),
                winnerScore,
                now
        ));

        for (Map<String, Object> row : rankings) {
            String discordId = String.valueOf(row.get("discordId"));
            if (users.find(discordId).isEmpty()) {
                continue;
            }
            playerRepository.save(new UnoMatchPlayer(
                    match.getId(),
                    discordId,
                    String.valueOf(row.getOrDefault("displayName", "Player")),
                    asInt(row.get("score")),
                    asInt(row.get("handPoints")),
                    asInt(row.get("cardCount")),
                    asInt(row.get("placement"))
            ));

            LeaderboardEntry entry = leaderboardRepository
                    .findById(new LeaderboardEntry.LeaderboardId(discordId, UnoRoomManager.GAME_KEY))
                    .orElseGet(() -> leaderboardRepository.save(
                            new LeaderboardEntry(discordId, UnoRoomManager.GAME_KEY, now)
                    ));
            if (discordId.equals(winnerId)) {
                entry.recordWin(now);
            } else {
                entry.recordLoss(now);
            }
            leaderboardRepository.save(entry);
        }
    }

    public UnoIdentity identityFor(String discordId) {
        LobbyUser user = users.find(discordId).orElse(null);
        if (user == null) {
            return new UnoIdentity(discordId, "Player", "");
        }
        return new UnoIdentity(discordId, user.displayName(), user.getAvatarUrl());
    }

    private static int asInt(Object value) {
        if (value instanceof Number number) {
            return number.intValue();
        }
        return 0;
    }
}

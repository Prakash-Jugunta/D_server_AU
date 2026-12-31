package com.discordwebsite.backend.snake;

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
public class SnakeResultRecorder {

    private final DatabaseAvailability databaseAvailability;
    private final UserDirectoryService users;
    private final ObjectProvider<LeaderboardRepository> leaderboard;
    private final ObjectProvider<SnakeMatchRepository> matches;
    private final ObjectProvider<SnakeMatchPlayerRepository> matchPlayers;
    private final ObjectProvider<SnakeHighScoreRepository> highScores;

    public SnakeResultRecorder(
            DatabaseAvailability databaseAvailability,
            UserDirectoryService users,
            ObjectProvider<LeaderboardRepository> leaderboard,
            ObjectProvider<SnakeMatchRepository> matches,
            ObjectProvider<SnakeMatchPlayerRepository> matchPlayers,
            ObjectProvider<SnakeHighScoreRepository> highScores
    ) {
        this.databaseAvailability = databaseAvailability;
        this.users = users;
        this.leaderboard = leaderboard;
        this.matches = matches;
        this.matchPlayers = matchPlayers;
        this.highScores = highScores;
    }

    @Transactional
    public void record(SnakeRoomManager.SnakeRoomView finished) {
        if (!databaseAvailability.isEnabled() || finished == null || finished.results() == null) {
            return;
        }
        LeaderboardRepository leaderboardRepository = leaderboard.getIfAvailable();
        SnakeMatchRepository matchRepository = matches.getIfAvailable();
        SnakeMatchPlayerRepository playerRepository = matchPlayers.getIfAvailable();
        SnakeHighScoreRepository highScoreRepository = highScores.getIfAvailable();
        if (leaderboardRepository == null || matchRepository == null || playerRepository == null || highScoreRepository == null) {
            return;
        }

        Instant now = Instant.now();
        String winnerId = String.valueOf(finished.results().getOrDefault("winnerId", ""));
        boolean draw = Boolean.TRUE.equals(finished.results().get("draw"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rankings = (List<Map<String, Object>>) finished.results().get("rankings");
        if (rankings == null || rankings.isEmpty()) {
            return;
        }

        SnakeMatch match = matchRepository.save(new SnakeMatch(
                finished.code(),
                finished.mode(),
                winnerId.isBlank() ? null : winnerId,
                draw ? "draw" : "win",
                rankings.size(),
                now
        ));

        for (Map<String, Object> row : rankings) {
            String discordId = String.valueOf(row.get("discordId"));
            if (users.find(discordId).isEmpty()) {
                continue;
            }
            int score = asInt(row.get("score"));
            int kills = asInt(row.get("kills"));
            int placement = asInt(row.get("placement"));
            int length = asInt(row.get("length"));
            String displayName = String.valueOf(row.getOrDefault("displayName", "Player"));
            playerRepository.save(new SnakeMatchPlayer(
                    match.getId(), discordId, displayName, score, kills, placement, length
            ));

            LeaderboardEntry entry = leaderboardRepository
                    .findById(new LeaderboardEntry.LeaderboardId(discordId, SnakeRoomManager.GAME_KEY))
                    .orElseGet(() -> leaderboardRepository.save(
                            new LeaderboardEntry(discordId, SnakeRoomManager.GAME_KEY, now)
                    ));
            if (draw) {
                entry.recordDraw(now);
            } else if (discordId.equals(winnerId)) {
                entry.recordWin(now);
            } else {
                entry.recordLoss(now);
            }
            leaderboardRepository.save(entry);

            SnakeHighScore highScore = highScoreRepository.findById(discordId)
                    .orElseGet(() -> new SnakeHighScore(discordId, 0, now));
            highScore.consider(score, now);
            highScoreRepository.save(highScore);
        }
    }

    public SnakeIdentity identityFor(String discordId) {
        LobbyUser user = users.find(discordId).orElse(null);
        if (user == null) {
            return new SnakeIdentity(discordId, "Player", "");
        }
        return new SnakeIdentity(discordId, user.displayName(), user.getAvatarUrl());
    }

    private static int asInt(Object value) {
        if (value instanceof Number number) {
            return number.intValue();
        }
        return 0;
    }
}

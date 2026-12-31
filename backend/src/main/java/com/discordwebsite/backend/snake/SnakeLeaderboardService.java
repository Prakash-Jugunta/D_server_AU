package com.discordwebsite.backend.snake;

import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.dto.SnakeLeaderboardRow;
import com.discordwebsite.backend.play.LeaderboardEntry;
import com.discordwebsite.backend.play.LeaderboardRepository;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class SnakeLeaderboardService {

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<LeaderboardRepository> leaderboard;
    private final ObjectProvider<SnakeHighScoreRepository> highScores;
    private final UserDirectoryService users;

    public SnakeLeaderboardService(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<LeaderboardRepository> leaderboard,
            ObjectProvider<SnakeHighScoreRepository> highScores,
            UserDirectoryService users
    ) {
        this.databaseAvailability = databaseAvailability;
        this.leaderboard = leaderboard;
        this.highScores = highScores;
        this.users = users;
    }

    public List<SnakeLeaderboardRow> snake() {
        databaseAvailability.require();
        LeaderboardRepository repository = leaderboard.getIfAvailable();
        SnakeHighScoreRepository highScoreRepository = highScores.getIfAvailable();
        if (repository == null) {
            return List.of();
        }

        Map<String, Integer> highs = new HashMap<>();
        if (highScoreRepository != null) {
            for (SnakeHighScore highScore : highScoreRepository.findAll()) {
                highs.put(highScore.getDiscordId(), highScore.getHighScore());
            }
        }

        List<LeaderboardEntry> entries = new ArrayList<>(
                repository.findByGameKeyOrderByWinsDescDrawsDesc(SnakeRoomManager.GAME_KEY)
        );
        entries.sort(Comparator
                .comparingInt(LeaderboardEntry::score).reversed()
                .thenComparingInt(LeaderboardEntry::getWins).reversed()
                .thenComparingInt((LeaderboardEntry entry) -> highs.getOrDefault(entry.getDiscordId(), 0)).reversed());

        List<SnakeLeaderboardRow> rows = new ArrayList<>();
        int rank = 1;
        for (LeaderboardEntry entry : entries) {
            LobbyUser user = users.find(entry.getDiscordId()).orElse(null);
            rows.add(new SnakeLeaderboardRow(
                    rank++,
                    entry.getDiscordId(),
                    user == null ? "Member" : user.displayName(),
                    user == null ? null : user.getAvatarUrl(),
                    entry.getWins(),
                    entry.getLosses(),
                    entry.getDraws(),
                    entry.gamesPlayed(),
                    entry.score(),
                    highs.getOrDefault(entry.getDiscordId(), 0)
            ));
        }
        return rows;
    }
}

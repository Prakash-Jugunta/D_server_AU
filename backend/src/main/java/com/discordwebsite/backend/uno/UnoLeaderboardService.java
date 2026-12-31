package com.discordwebsite.backend.uno;

import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.dto.LeaderboardRow;
import com.discordwebsite.backend.play.LeaderboardEntry;
import com.discordwebsite.backend.play.LeaderboardRepository;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class UnoLeaderboardService {

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<LeaderboardRepository> leaderboard;
    private final UserDirectoryService users;

    public UnoLeaderboardService(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<LeaderboardRepository> leaderboard,
            UserDirectoryService users
    ) {
        this.databaseAvailability = databaseAvailability;
        this.leaderboard = leaderboard;
        this.users = users;
    }

    public List<LeaderboardRow> uno() {
        databaseAvailability.require();
        LeaderboardRepository repository = leaderboard.getIfAvailable();
        if (repository == null) {
            return List.of();
        }
        List<LeaderboardEntry> entries = new ArrayList<>(
                repository.findByGameKeyOrderByWinsDescDrawsDesc(UnoRoomManager.GAME_KEY)
        );
        entries.sort(Comparator
                .comparingInt(LeaderboardEntry::score).reversed()
                .thenComparingInt(LeaderboardEntry::getWins).reversed()
                .thenComparingInt(LeaderboardEntry::gamesPlayed).reversed());

        List<LeaderboardRow> rows = new ArrayList<>();
        int rank = 1;
        for (LeaderboardEntry entry : entries) {
            LobbyUser user = users.find(entry.getDiscordId()).orElse(null);
            rows.add(new LeaderboardRow(
                    rank++,
                    entry.getDiscordId(),
                    user == null ? "Member" : user.displayName(),
                    user == null ? null : user.getAvatarUrl(),
                    entry.getWins(),
                    entry.getLosses(),
                    entry.getDraws(),
                    entry.gamesPlayed(),
                    entry.score()
            ));
        }
        return rows;
    }
}

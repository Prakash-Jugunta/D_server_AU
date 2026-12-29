package com.discordwebsite.backend.play;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;

@Entity
@Table(name = "leaderboard_entries")
@IdClass(LeaderboardEntry.LeaderboardId.class)
public class LeaderboardEntry {

    @Id
    @Column(name = "discord_id", length = 32)
    private String discordId;

    @Id
    @Column(name = "game_key", length = 40)
    private String gameKey;

    @Column(nullable = false)
    private int wins;

    @Column(nullable = false)
    private int losses;

    @Column(nullable = false)
    private int draws;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected LeaderboardEntry() {
    }

    public LeaderboardEntry(String discordId, String gameKey, Instant now) {
        this.discordId = discordId;
        this.gameKey = gameKey;
        this.updatedAt = now;
    }

    public void recordWin(Instant now) {
        wins++;
        updatedAt = now;
    }

    public void recordLoss(Instant now) {
        losses++;
        updatedAt = now;
    }

    public void recordDraw(Instant now) {
        draws++;
        updatedAt = now;
    }

    public String getDiscordId() {
        return discordId;
    }

    public String getGameKey() {
        return gameKey;
    }

    public int getWins() {
        return wins;
    }

    public int getLosses() {
        return losses;
    }

    public int getDraws() {
        return draws;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public int gamesPlayed() {
        return wins + losses + draws;
    }

    public int score() {
        return wins * 3 + draws;
    }

    public static class LeaderboardId implements Serializable {
        private String discordId;
        private String gameKey;

        public LeaderboardId() {
        }

        public LeaderboardId(String discordId, String gameKey) {
            this.discordId = discordId;
            this.gameKey = gameKey;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) {
                return true;
            }
            if (!(other instanceof LeaderboardId that)) {
                return false;
            }
            return Objects.equals(discordId, that.discordId)
                    && Objects.equals(gameKey, that.gameKey);
        }

        @Override
        public int hashCode() {
            return Objects.hash(discordId, gameKey);
        }
    }
}

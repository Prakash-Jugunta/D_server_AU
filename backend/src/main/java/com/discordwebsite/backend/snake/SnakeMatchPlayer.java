package com.discordwebsite.backend.snake;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.util.Objects;

@Entity
@Table(name = "snake_match_players")
@IdClass(SnakeMatchPlayer.MatchPlayerId.class)
public class SnakeMatchPlayer {

    @Id
    @Column(name = "match_id")
    private Long matchId;

    @Id
    @Column(name = "discord_id", length = 32)
    private String discordId;

    @Column(name = "display_name", nullable = false, length = 80)
    private String displayName;

    @Column(nullable = false)
    private int score;

    @Column(nullable = false)
    private int kills;

    @Column(nullable = false)
    private int placement;

    @Column(nullable = false)
    private int length;

    protected SnakeMatchPlayer() {
    }

    public SnakeMatchPlayer(
            Long matchId,
            String discordId,
            String displayName,
            int score,
            int kills,
            int placement,
            int length
    ) {
        this.matchId = matchId;
        this.discordId = discordId;
        this.displayName = displayName;
        this.score = score;
        this.kills = kills;
        this.placement = placement;
        this.length = length;
    }

    public static class MatchPlayerId implements Serializable {
        private Long matchId;
        private String discordId;

        public MatchPlayerId() {
        }

        public MatchPlayerId(Long matchId, String discordId) {
            this.matchId = matchId;
            this.discordId = discordId;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) {
                return true;
            }
            if (!(other instanceof MatchPlayerId that)) {
                return false;
            }
            return Objects.equals(matchId, that.matchId) && Objects.equals(discordId, that.discordId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(matchId, discordId);
        }
    }
}

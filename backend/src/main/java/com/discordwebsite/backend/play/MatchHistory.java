package com.discordwebsite.backend.play;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "match_history")
public class MatchHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "game_key", nullable = false, length = 40)
    private String gameKey;

    @Column(name = "room_code", nullable = false, length = 12)
    private String roomCode;

    @Column(name = "player_one_id", nullable = false, length = 32)
    private String playerOneId;

    @Column(name = "player_two_id", length = 32)
    private String playerTwoId;

    @Column(name = "winner_id", length = 32)
    private String winnerId;

    @Column(nullable = false, length = 20)
    private String result;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected MatchHistory() {
    }

    public MatchHistory(
            String gameKey,
            String roomCode,
            String playerOneId,
            String playerTwoId,
            String winnerId,
            String result,
            Instant createdAt
    ) {
        this.gameKey = gameKey;
        this.roomCode = roomCode;
        this.playerOneId = playerOneId;
        this.playerTwoId = playerTwoId;
        this.winnerId = winnerId;
        this.result = result;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getRoomCode() {
        return roomCode;
    }

    public String getResult() {
        return result;
    }
}

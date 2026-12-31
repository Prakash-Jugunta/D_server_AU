package com.discordwebsite.backend.uno;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "uno_matches")
public class UnoMatch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_code", nullable = false, length = 12)
    private String roomCode;

    @Column(name = "winner_id", length = 32)
    private String winnerId;

    @Column(nullable = false, length = 20)
    private String result;

    @Column(name = "player_count", nullable = false)
    private int playerCount;

    @Column(name = "winner_score", nullable = false)
    private int winnerScore;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected UnoMatch() {
    }

    public UnoMatch(String roomCode, String winnerId, String result, int playerCount, int winnerScore, Instant createdAt) {
        this.roomCode = roomCode;
        this.winnerId = winnerId;
        this.result = result;
        this.playerCount = playerCount;
        this.winnerScore = winnerScore;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }
}

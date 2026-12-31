package com.discordwebsite.backend.snake;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "snake_matches")
public class SnakeMatch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_code", nullable = false, length = 12)
    private String roomCode;

    @Column(nullable = false, length = 20)
    private String mode;

    @Column(name = "winner_id", length = 32)
    private String winnerId;

    @Column(nullable = false, length = 20)
    private String result;

    @Column(name = "player_count", nullable = false)
    private int playerCount;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected SnakeMatch() {
    }

    public SnakeMatch(String roomCode, String mode, String winnerId, String result, int playerCount, Instant createdAt) {
        this.roomCode = roomCode;
        this.mode = mode;
        this.winnerId = winnerId;
        this.result = result;
        this.playerCount = playerCount;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }
}

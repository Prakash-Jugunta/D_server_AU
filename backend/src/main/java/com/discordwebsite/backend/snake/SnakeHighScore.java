package com.discordwebsite.backend.snake;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "snake_high_scores")
public class SnakeHighScore {

    @Id
    @Column(name = "discord_id", length = 32)
    private String discordId;

    @Column(name = "high_score", nullable = false)
    private int highScore;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SnakeHighScore() {
    }

    public SnakeHighScore(String discordId, int highScore, Instant updatedAt) {
        this.discordId = discordId;
        this.highScore = highScore;
        this.updatedAt = updatedAt;
    }

    public void consider(int score, Instant now) {
        if (score > highScore) {
            highScore = score;
            updatedAt = now;
        }
    }

    public String getDiscordId() {
        return discordId;
    }

    public int getHighScore() {
        return highScore;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}

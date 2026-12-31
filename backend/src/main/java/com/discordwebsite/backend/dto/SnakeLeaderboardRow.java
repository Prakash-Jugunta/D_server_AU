package com.discordwebsite.backend.dto;

public record SnakeLeaderboardRow(
        int rank,
        String discordId,
        String displayName,
        String avatarUrl,
        int wins,
        int losses,
        int draws,
        int gamesPlayed,
        int score,
        int highScore
) {
}

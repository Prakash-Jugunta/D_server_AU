package com.discordwebsite.backend.dto;

public record LeaderboardRow(
        int rank,
        String discordId,
        String displayName,
        String avatarUrl,
        int wins,
        int losses,
        int draws,
        int gamesPlayed,
        int score
) {
}

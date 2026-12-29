package com.discordwebsite.backend.dto;

import java.time.Instant;

public record GameRecommendationView(
        Long id,
        String gameName,
        String platform,
        String genre,
        String whyRecommend,
        String difficulty,
        String playtime,
        int rating,
        Instant createdAt,
        AuthorView author
) {
}

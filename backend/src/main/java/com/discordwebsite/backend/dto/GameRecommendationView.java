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
        String imageUrl,
        String sourceUrl,
        Integer year,
        Instant createdAt,
        AuthorView author
) {
}

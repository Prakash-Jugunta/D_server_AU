package com.discordwebsite.backend.dto;

import java.time.Instant;

public record MovieView(
        Long id,
        String title,
        String genre,
        int rating,
        String review,
        String posterUrl,
        String imageUrl,
        String sourceUrl,
        Integer year,
        String mediaType,
        Instant createdAt,
        long likes,
        boolean likedByMe,
        AuthorView author
) {
}

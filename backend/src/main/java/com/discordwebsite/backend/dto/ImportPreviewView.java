package com.discordwebsite.backend.dto;

public record ImportPreviewView(
        String title,
        String imageUrl,
        Integer year,
        String genre,
        String description,
        String type,
        String sourceUrl
) {
}

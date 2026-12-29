package com.discordwebsite.backend.dto;

public record AuthorView(
        String discordId,
        String username,
        String displayName,
        String avatarUrl
) {
}

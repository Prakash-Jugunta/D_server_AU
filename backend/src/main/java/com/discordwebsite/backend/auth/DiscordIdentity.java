package com.discordwebsite.backend.auth;

public record DiscordIdentity(
        String id,
        String username,
        String globalName,
        String avatarUrl,
        String email
) {
    public String displayName() {
        return globalName == null || globalName.isBlank() ? username : globalName;
    }
}

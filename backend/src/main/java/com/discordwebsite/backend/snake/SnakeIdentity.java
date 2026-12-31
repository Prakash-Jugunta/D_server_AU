package com.discordwebsite.backend.snake;

public record SnakeIdentity(String discordId, String displayName, String avatarUrl) {
    public SnakeIdentity {
        if (displayName == null || displayName.isBlank()) {
            displayName = "Player";
        }
        if (avatarUrl == null) {
            avatarUrl = "";
        }
    }
}

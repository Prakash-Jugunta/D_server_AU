package com.discordwebsite.backend.uno;

public record UnoIdentity(String discordId, String displayName, String avatarUrl) {
    public UnoIdentity {
        if (displayName == null || displayName.isBlank()) {
            displayName = "Player";
        }
        if (avatarUrl == null) {
            avatarUrl = "";
        }
    }
}

package com.discordwebsite.backend.play;

public record GamePlayer(
        String discordId,
        String displayName,
        String avatarUrl,
        int seat
) {
}

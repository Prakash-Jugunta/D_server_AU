package com.discordwebsite.backend.uno;

final class UnoSeat {

    final String discordId;
    String displayName;
    String avatarUrl;
    boolean ready;
    boolean connected = true;
    boolean spectator;
    long lastHeardAt;
    long disconnectedAt;

    UnoSeat(String discordId, String displayName, String avatarUrl, long now) {
        this.discordId = discordId;
        this.displayName = displayName;
        this.avatarUrl = avatarUrl == null ? "" : avatarUrl;
        this.lastHeardAt = now;
    }
}

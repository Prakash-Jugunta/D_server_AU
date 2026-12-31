package com.discordwebsite.backend.snake;

final class SnakeSeat {
    final String discordId;
    String displayName;
    String avatarUrl;
    final String color;
    boolean ready;
    boolean connected = true;
    boolean spectator;
    long lastHeardAt;
    long disconnectedAt;
    int lastSeq;

    SnakeSeat(String discordId, String displayName, String avatarUrl, String color, long now) {
        this.discordId = discordId;
        this.displayName = displayName;
        this.avatarUrl = avatarUrl == null ? "" : avatarUrl;
        this.color = color;
        this.lastHeardAt = now;
    }
}

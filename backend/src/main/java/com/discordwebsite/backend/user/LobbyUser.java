package com.discordwebsite.backend.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "lobby_users")
public class LobbyUser {

    @Id
    @Column(name = "discord_id", length = 32)
    private String discordId;

    @Column(nullable = false, length = 80)
    private String username;

    @Column(name = "global_name", length = 80)
    private String globalName;

    @Column(name = "avatar_url", length = 512)
    private String avatarUrl;

    @Column(name = "last_seen_at", nullable = false)
    private Instant lastSeenAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected LobbyUser() {
    }

    public LobbyUser(
            String discordId,
            String username,
            String globalName,
            String avatarUrl,
            Instant now
    ) {
        this.discordId = discordId;
        this.username = username;
        this.globalName = globalName;
        this.avatarUrl = avatarUrl;
        this.createdAt = now;
        this.lastSeenAt = now;
    }

    public void touch(String username, String globalName, String avatarUrl, Instant now) {
        this.username = username;
        this.globalName = globalName;
        this.avatarUrl = avatarUrl;
        this.lastSeenAt = now;
    }

    public String getDiscordId() {
        return discordId;
    }

    public String getUsername() {
        return username;
    }

    public String getGlobalName() {
        return globalName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public Instant getLastSeenAt() {
        return lastSeenAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String displayName() {
        return globalName == null || globalName.isBlank() ? username : globalName;
    }
}

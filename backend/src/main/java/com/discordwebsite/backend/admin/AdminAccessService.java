package com.discordwebsite.backend.admin;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * While the Discord bot is disabled, admin access is granted only when the
 * logged-in Discord ID is listed in ADMIN_DISCORD_IDS. An empty list fails closed.
 */
@Service
public class AdminAccessService {

    private final Set<String> adminDiscordIds;

    public AdminAccessService(
            @Value("${app.admin-discord-ids:}") String adminDiscordIds
    ) {
        this.adminDiscordIds = Arrays.stream(adminDiscordIds.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toSet());
    }

    public boolean isAdmin(String discordId) {
        if (discordId == null || adminDiscordIds.isEmpty()) {
            return false;
        }
        String normalizedId = discordId.trim();
        return !normalizedId.isEmpty() && adminDiscordIds.contains(normalizedId);
    }
}

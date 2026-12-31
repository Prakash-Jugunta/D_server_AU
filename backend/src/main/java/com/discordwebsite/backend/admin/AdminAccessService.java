package com.discordwebsite.backend.admin;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2UserAuthority;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AdminAccessService {

    private final Set<String> adminDiscordIds;

    public AdminAccessService(
            @Value("${app.lobby-admin-ids:},${app.admin-discord-ids:}") String adminDiscordIds
    ) {
        this.adminDiscordIds = Arrays.stream(adminDiscordIds.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toSet());
    }

    public boolean isAdminPrincipal(OAuth2User principal) {
        // ID-only sessions also use OAuth2User, but lack Discord's OAuth2 authority.
        String id = principal.getAttribute("id");
        return isAdmin(id) && ("admin-user".equals(id)
                || principal.getAuthorities().stream().anyMatch(OAuth2UserAuthority.class::isInstance));
    }

    public boolean isAdmin(String discordId) {
        if (discordId == null || adminDiscordIds.isEmpty()) {
            return false;
        }
        String normalizedId = discordId.trim();
        return !normalizedId.isEmpty() && adminDiscordIds.contains(normalizedId);
    }
}

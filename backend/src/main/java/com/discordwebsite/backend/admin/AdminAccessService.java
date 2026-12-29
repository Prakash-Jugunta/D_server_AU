package com.discordwebsite.backend.admin;

import net.dv8tion.jda.api.JDA;
import net.dv8tion.jda.api.entities.Guild;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AdminAccessService {

    private static final Logger log = LoggerFactory.getLogger(AdminAccessService.class);

    private final ObjectProvider<JDA> jdaProvider;
    private final RestClient discordRestClient;
    private final String guildId;
    private final Set<String> fallbackAdminIds;

    private volatile String cachedOwnerId;
    private volatile Instant cachedAt = Instant.EPOCH;

    public AdminAccessService(
            ObjectProvider<JDA> jdaProvider,
            RestClient.Builder restClientBuilder,
            @Value("${discord.bot-token}") String botToken,
            @Value("${discord.guild-id}") String guildId,
            @Value("${discord.api-url}") String apiUrl,
            @Value("${app.admin-discord-ids:}") String adminDiscordIds
    ) {
        this.jdaProvider = jdaProvider;
        this.guildId = guildId;
        this.fallbackAdminIds = Arrays.stream(adminDiscordIds.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toSet());
        this.discordRestClient = restClientBuilder
                .baseUrl(apiUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bot " + botToken)
                .defaultHeader(
                        HttpHeaders.USER_AGENT,
                        "DiscordBot (https://github.com/Prakash-Jugunta/D_server_AU, 1.0)"
                )
                .build();
    }

    public boolean isAdmin(String discordId) {
        if (discordId == null || discordId.isBlank()) {
            return false;
        }
        if (fallbackAdminIds.contains(discordId)) {
            return true;
        }
        String ownerId = resolveOwnerId();
        return ownerId != null && ownerId.equals(discordId);
    }

    public String resolveOwnerId() {
        if (cachedOwnerId != null && cachedAt.isAfter(Instant.now().minus(Duration.ofMinutes(10)))) {
            return cachedOwnerId;
        }

        String ownerId = ownerFromJda();
        if (ownerId == null) {
            ownerId = ownerFromApi();
        }
        if (ownerId != null) {
            cachedOwnerId = ownerId;
            cachedAt = Instant.now();
        }
        return ownerId;
    }

    private String ownerFromJda() {
        try {
            JDA jda = jdaProvider.getIfAvailable();
            if (jda == null) {
                return null;
            }
            Guild guild = jda.getGuildById(guildId);
            return guild == null ? null : guild.getOwnerId();
        } catch (RuntimeException error) {
            log.warn("Unable to resolve guild owner from JDA", error);
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private String ownerFromApi() {
        try {
            Map<String, Object> guild = discordRestClient.get()
                    .uri("/guilds/{guildId}", guildId)
                    .retrieve()
                    .body(Map.class);
            if (guild == null || guild.get("owner_id") == null) {
                return null;
            }
            return String.valueOf(guild.get("owner_id"));
        } catch (RuntimeException error) {
            log.warn("Unable to resolve guild owner from Discord API", error);
            return null;
        }
    }
}

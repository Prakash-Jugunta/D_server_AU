package com.discordwebsite.backend.service;

import com.discordwebsite.backend.dto.DiscordGuildCounts;
import com.discordwebsite.backend.dto.ServerOverviewResponse;

import net.dv8tion.jda.api.JDA;
import net.dv8tion.jda.api.entities.Guild;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

@Service
public class ServerInfoService {

    private final JDA jda;
    private final RestClient discordRestClient;
    private final String guildId;

    public ServerInfoService(
            JDA jda,
            RestClient.Builder restClientBuilder,
            @Value("${discord.bot-token}") String botToken,
            @Value("${discord.guild-id}") String guildId,
            @Value("${discord.api-url}") String apiUrl
    ) {

        this.jda = jda;
        this.guildId = guildId;

        this.discordRestClient = restClientBuilder
                .baseUrl(apiUrl)
                .defaultHeader(
                        HttpHeaders.AUTHORIZATION,
                        "Bot " + botToken
                )
                .defaultHeader(
                        HttpHeaders.USER_AGENT,
                        "DiscordBot (https://github.com/Prakash-Jugunta/D_server_AU, 1.0)"
                )
                .build();
    }

    public ServerOverviewResponse getServerOverview() {

        // Get our server from JDA.
        Guild guild = jda.getGuildById(guildId);

        if (guild == null) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Discord server not found. Check bot installation and server ID."
            );
        }

        // Retrieve approximate server counts from Discord REST API.
        DiscordGuildCounts counts = discordRestClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/guilds/{guildId}")
                        .queryParam("with_counts", true)
                        .build(guildId)
                )
                .retrieve()
                .body(DiscordGuildCounts.class);

        // Get server creation timestamp from its Snowflake ID.
        OffsetDateTime createdAt = guild.getTimeCreated();

        // Calculate the server's age.
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        long ageInDays = ChronoUnit.DAYS.between(
                createdAt,
                now
        );

        return new ServerOverviewResponse(

                guild.getName(),

                guild.getIconUrl(),

                createdAt,

                ageInDays,

                counts == null
                        ? null
                        : counts.approximateMemberCount(),

                counts == null
                        ? null
                        : counts.approximatePresenceCount(),

                now

        );
    }
}
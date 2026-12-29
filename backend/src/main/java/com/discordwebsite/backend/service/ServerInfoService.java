package com.discordwebsite.backend.service;

import com.discordwebsite.backend.dto.DiscordGuildCounts;
import com.discordwebsite.backend.dto.ServerOverviewResponse;

import net.dv8tion.jda.api.JDA;
import net.dv8tion.jda.api.entities.Guild;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

@Service
public class ServerInfoService {

    static final String UNAVAILABLE_MESSAGE = "Stats temporarily unavailable.";

    private final ObjectProvider<JDA> jdaProvider;
    private final RestClient discordRestClient;
    private final String guildId;
    private final boolean botEnabled;

    public ServerInfoService(
            ObjectProvider<JDA> jdaProvider,
            RestClient.Builder restClientBuilder,
            @Value("${discord.bot-token:}") String botToken,
            @Value("${discord.guild-id}") String guildId,
            @Value("${discord.api-url}") String apiUrl,
            @Value("${discord.bot-enabled:false}") boolean botEnabled
    ) {

        this.jdaProvider = jdaProvider;
        this.guildId = guildId;
        this.botEnabled = botEnabled;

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

        if (!botEnabled) {
            return unavailable();
        }

        JDA jda = jdaProvider.getIfAvailable();
        if (jda == null) {
            return unavailable();
        }

        try {
            Guild guild = jda.getGuildById(guildId);

            if (guild == null) {
                return unavailable();
            }

            DiscordGuildCounts counts = discordRestClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/guilds/{guildId}")
                            .queryParam("with_counts", true)
                            .build(guildId)
                    )
                    .retrieve()
                    .body(DiscordGuildCounts.class);

            OffsetDateTime createdAt = guild.getTimeCreated();
            OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
            long ageInDays = ChronoUnit.DAYS.between(createdAt, now);

            return new ServerOverviewResponse(
                    guild.getName(),
                    guild.getIconUrl(),
                    createdAt,
                    ageInDays,
                    counts == null ? null : counts.approximateMemberCount(),
                    counts == null ? null : counts.approximatePresenceCount(),
                    now,
                    true,
                    null
            );
        } catch (RuntimeException error) {
            return unavailable();
        }
    }

    private static ServerOverviewResponse unavailable() {
        return new ServerOverviewResponse(
                "Anything but Among us",
                null,
                null,
                0,
                null,
                null,
                OffsetDateTime.now(ZoneOffset.UTC),
                false,
                UNAVAILABLE_MESSAGE
        );
    }
}

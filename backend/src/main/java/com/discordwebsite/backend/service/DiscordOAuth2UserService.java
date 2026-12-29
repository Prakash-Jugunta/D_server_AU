package com.discordwebsite.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class DiscordOAuth2UserService extends DefaultOAuth2UserService {

    private static final Logger log = LoggerFactory.getLogger(DiscordOAuth2UserService.class);

    private final RestClient restClient;
    private final String requiredGuildId;

    public DiscordOAuth2UserService(
            RestClient.Builder builder,
            @Value("${discord.guild-id}") String requiredGuildId
    ) {
        this.restClient = builder.build();
        this.requiredGuildId = requiredGuildId;
    }

    @Override
    public OAuth2User loadUser(OAuth2UserRequest userRequest)
            throws OAuth2AuthenticationException {

        OAuth2User oauth2User;
        try {
            oauth2User = super.loadUser(userRequest);
        } catch (OAuth2AuthenticationException exception) {
            if (isDiscordUnavailable(exception)) {
                throw discordUnavailable(exception);
            }
            throw exception;
        } catch (RestClientException exception) {
            throw discordUnavailable(exception);
        }

        String accessToken = userRequest
                .getAccessToken()
                .getTokenValue();

        List<Map<String, Object>> guilds;
        try {
            guilds = restClient.get()
                    .uri("https://discord.com/api/users/@me/guilds")
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<Map<String, Object>>
                            >() {});
        } catch (RestClientException exception) {
            throw discordUnavailable(exception);
        }

        boolean isMember = guilds != null && guilds.stream()
                .anyMatch(guild ->
                        requiredGuildId.equals(guild.get("id"))
                );

        if (!isMember) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("not_member"),
                    "You must be a member of our Discord server to access this website."
            );
        }

        return oauth2User;
    }

    static boolean isDiscordUnavailable(Throwable error) {
        Throwable current = error;
        while (current != null) {
            if (current instanceof RestClientResponseException responseException) {
                int status = responseException.getStatusCode().value();
                if (status == 429 || status >= 500) {
                    return true;
                }
            }
            String message = current.getMessage();
            if (message != null) {
                String lower = message.toLowerCase(Locale.ROOT);
                if (lower.contains("429")
                        || lower.contains("rate limit")
                        || lower.contains("cloudflare")
                        || lower.contains("timed out")
                        || lower.contains("timeout")) {
                    return true;
                }
            }
            current = current.getCause();
        }
        return error instanceof RestClientException;
    }

    private OAuth2AuthenticationException discordUnavailable(Throwable cause) {
        log.warn(
                "Discord API was unavailable during login: type={}, message={}",
                cause.getClass().getName(),
                cause.getMessage() == null ? "" : cause.getMessage().replaceAll("(?i)Bearer\\s+\\S+", "Bearer [redacted]")
        );
        OAuth2AuthenticationException exception = new OAuth2AuthenticationException(
                new OAuth2Error("discord_unavailable"),
                "Discord is temporarily unavailable. Please try again later."
        );
        exception.initCause(cause);
        return exception;
    }
}

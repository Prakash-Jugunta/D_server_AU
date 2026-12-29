package com.discordwebsite.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DiscordOAuth2UserServiceTest {

    @Test
    void treatsRateLimitsAndCloudflareBlocksAsUnavailable() {
        HttpClientErrorException tooMany = HttpClientErrorException.create(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too Many Requests",
                HttpHeaders.EMPTY,
                "rate limited".getBytes(StandardCharsets.UTF_8),
                StandardCharsets.UTF_8
        );

        assertTrue(DiscordOAuth2UserService.isDiscordUnavailable(tooMany));
        assertTrue(DiscordOAuth2UserService.isDiscordUnavailable(
                new ResourceAccessException("I/O error: Read timed out")
        ));
        assertTrue(DiscordOAuth2UserService.isDiscordUnavailable(
                new RuntimeException("Encountered cloudflare rate limit")
        ));
        assertFalse(DiscordOAuth2UserService.isDiscordUnavailable(
                new IllegalStateException("not a member")
        ));
    }
}

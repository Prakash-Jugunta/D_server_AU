package com.discordwebsite.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class DiscordLoginFailureHandlerTest {

    @Test
    void redirectsToConfiguredFrontendWithReason() throws Exception {
        DiscordLoginFailureHandler handler =
                new DiscordLoginFailureHandler("https://d-server-au.vercel.app/");

        MockHttpServletResponse response = new MockHttpServletResponse();
        handler.onAuthenticationFailure(
                new MockHttpServletRequest(),
                response,
                new OAuth2AuthenticationException(new OAuth2Error("not_member"), "Join the server")
        );

        assertEquals(
                "https://d-server-au.vercel.app/access-denied?reason=not_member",
                response.getRedirectedUrl()
        );
    }

    @Test
    void mapsDiscordUnavailableAndDoesNotLeakTokens() throws Exception {
        DiscordLoginFailureHandler handler =
                new DiscordLoginFailureHandler("https://d-server-au.vercel.app");

        MockHttpServletResponse response = new MockHttpServletResponse();
        handler.onAuthenticationFailure(
                new MockHttpServletRequest(),
                response,
                new OAuth2AuthenticationException(
                        new OAuth2Error("discord_unavailable"),
                        "Discord is temporarily unavailable"
                )
        );

        assertEquals(
                "https://d-server-au.vercel.app/access-denied?reason=discord_unavailable",
                response.getRedirectedUrl()
        );
        assertEquals(
                "Bearer [redacted]",
                DiscordLoginFailureHandler.safeMessage("Bearer secret-token-value")
        );
        assertFalse(DiscordLoginFailureHandler.safeMessage("access_token=abc123").contains("abc123"));
    }

    @Test
    void unknownFailuresUseLoginFailedReason() throws Exception {
        DiscordLoginFailureHandler handler =
                new DiscordLoginFailureHandler("http://localhost:5173");

        MockHttpServletResponse response = new MockHttpServletResponse();
        handler.onAuthenticationFailure(
                new MockHttpServletRequest(),
                response,
                new BadCredentialsException("nope")
        );

        assertEquals(
                "http://localhost:5173/access-denied?reason=login_failed",
                response.getRedirectedUrl()
        );
    }
}

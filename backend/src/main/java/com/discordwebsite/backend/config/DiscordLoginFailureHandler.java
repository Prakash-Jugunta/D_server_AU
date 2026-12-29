package com.discordwebsite.backend.config;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Component
public class DiscordLoginFailureHandler implements AuthenticationFailureHandler {

    private static final Logger log = LoggerFactory.getLogger(DiscordLoginFailureHandler.class);

    private final String frontendUrl;

    public DiscordLoginFailureHandler(
            @Value("${app.frontend-url:https://d-server-au.vercel.app}") String frontendUrl
    ) {
        this.frontendUrl = FrontendOrigins.stripTrailingSlash(frontendUrl);
    }

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception
    ) throws IOException, ServletException {

        String errorCode = oauth2ErrorCode(exception);
        String reason = reasonFor(errorCode);

        log.warn(
                "Discord login failed: type={}, message={}, oauth2Error={}",
                exception.getClass().getName(),
                safeMessage(exception.getMessage()),
                errorCode == null ? "none" : errorCode
        );

        String redirect = UriComponentsBuilder
                .fromUriString(frontendUrl + "/access-denied")
                .queryParam("reason", reason)
                .build()
                .toUriString();

        response.sendRedirect(redirect);
    }

    static String reasonFor(String errorCode) {
        if ("not_member".equals(errorCode) || "access_denied".equals(errorCode)) {
            return "not_member";
        }
        if ("discord_unavailable".equals(errorCode)) {
            return "discord_unavailable";
        }
        return "login_failed";
    }

    private static String oauth2ErrorCode(AuthenticationException exception) {
        if (exception instanceof OAuth2AuthenticationException oauth2Exception) {
            OAuth2Error error = oauth2Exception.getError();
            return error == null ? null : error.getErrorCode();
        }
        return null;
    }

    static String safeMessage(String message) {
        if (message == null || message.isBlank()) {
            return "";
        }
        return message
                .replaceAll("(?i)(access_token|refresh_token|id_token|client_secret|authorization)=([^&\\s]+)", "$1=[redacted]")
                .replaceAll("(?i)Bearer\\s+\\S+", "Bearer [redacted]");
    }
}

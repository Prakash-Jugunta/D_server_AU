package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.auth.IdLoginRateLimiter;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.UserDirectoryService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@RestController
public class IdLoginController {

    private static final Pattern SNOWFLAKE = Pattern.compile("\\d{17,20}");

    private final boolean enabled;
    private final Set<String> allowedIds;
    private final UserDirectoryService users;
    private final IdLoginRateLimiter rateLimiter;

    public IdLoginController(
            UserDirectoryService users,
            IdLoginRateLimiter rateLimiter,
            @Value("${app.id-login-enabled:false}") boolean enabled,
            @Value("${app.id-login-allowed-ids:}") String allowedIds,
            @Value("${app.admin-discord-ids:}") String adminDiscordIds
    ) {
        this.users = users;
        this.rateLimiter = rateLimiter;
        this.enabled = enabled;
        Set<String> configured = parseIds(allowedIds);
        this.allowedIds = configured.isEmpty() ? parseIds(adminDiscordIds) : configured;
    }

    @PostMapping("/api/auth/id-login")
    public Map<String, String> login(
            @RequestBody(required = false) Map<String, String> body,
            HttpServletRequest request
    ) {
        if (!enabled) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "ID login is turned off.");
        }

        if (!rateLimiter.allow(clientIp(request))) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many ID login attempts. Please wait a minute and try again."
            );
        }

        String discordId = body == null ? null : body.get("discordId");
        if (discordId != null) {
            discordId = discordId.trim();
        }
        if (discordId == null || !SNOWFLAKE.matcher(discordId).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a Discord user ID made of 17 to 20 digits."
            );
        }
        if (!allowedIds.contains(discordId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "That Discord ID is not on the temporary login allow-list."
            );
        }

        LobbyUser stored = users.find(discordId).orElse(null);
        String username = stored == null ? discordId : stored.getUsername();
        String globalName = stored == null || stored.getGlobalName() == null || stored.getGlobalName().isBlank()
                ? discordId
                : stored.getGlobalName();
        String avatarUrl = stored == null ? null : stored.getAvatarUrl();

        Map<String, Object> attributes = new HashMap<>();
        attributes.put("id", discordId);
        attributes.put("username", username);
        attributes.put("global_name", globalName);
        if (avatarUrl != null && !avatarUrl.isBlank()) {
            attributes.put("avatar_url", avatarUrl);
        }

        OAuth2User principal = new DefaultOAuth2User(List.of(), attributes, "id");
        OAuth2AuthenticationToken authentication = new OAuth2AuthenticationToken(
                principal,
                List.of(),
                "discord"
        );

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);

        HttpSession session = request.getSession(true);
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);

        users.remember(new DiscordIdentity(discordId, username, globalName, avatarUrl, null));

        return Map.of(
                "status", "ok",
                "id", discordId
        );
    }

    static Set<String> parseIds(String raw) {
        if (raw == null || raw.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toSet());
    }

    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}

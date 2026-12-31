package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.user.UserDirectoryService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dev")
@ConditionalOnProperty(name = "app.dev-login", havingValue = "true")
public class DevLoginController {

    private final UserDirectoryService users;
    private final boolean enabled;

    public DevLoginController(
            UserDirectoryService users,
            @Value("${app.dev-login:false}") boolean enabled
    ) {
        this.users = users;
        this.enabled = enabled;
    }

    @PostMapping("/login")
    public Map<String, String> login(
            @RequestBody(required = false) Map<String, String> body,
            HttpServletRequest request
    ) {
        if (!enabled) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        String role = body == null ? "admin" : body.getOrDefault("role", "admin");
        boolean admin = "admin".equalsIgnoreCase(role) || role == null || role.isBlank();
        String id;
        String username;
        String globalName;
        if ("member".equalsIgnoreCase(role) || "jk".equalsIgnoreCase(role)) {
            admin = false;
            id = "crew-jk";
            username = "jk";
            globalName = "JK";
        } else if ("tree".equalsIgnoreCase(role)) {
            admin = false;
            id = "crew-tree";
            username = "tree";
            globalName = "Tree";
        } else if ("vii".equalsIgnoreCase(role)) {
            admin = false;
            id = "crew-vii";
            username = "vii";
            globalName = "Vii";
        } else {
            id = "admin-user";
            username = "prakash";
            globalName = "Prakash";
        }

        OAuth2User principal = new DefaultOAuth2User(
                List.of(),
                Map.of(
                        "id", id,
                        "username", username,
                        "global_name", globalName
                ),
                "id"
        );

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

        users.remember(new DiscordIdentity(id, username, globalName, null, null));

        return Map.of(
                "status", "ok",
                "id", id,
                "role", admin ? "admin" : "member"
        );
    }
}

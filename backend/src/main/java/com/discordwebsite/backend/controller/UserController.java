
package com.discordwebsite.backend.controller;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.web.client.RestClient;
import org.springframework.core.ParameterizedTypeReference;

import java.util.Map;
import java.util.List;

@RestController
public class UserController {

    private final RestClient restClient;

    public UserController(RestClient.Builder builder) {
        this.restClient = builder.build();
    }

    // Get logged-in user's Discord profile
    @GetMapping("/api/user/me")
    public Map<String, Object> getCurrentUser(
            @AuthenticationPrincipal OAuth2User oauth2User
    ) {
        return oauth2User.getAttributes();
    }

    // Get logged-in user's Discord servers
    @GetMapping("/api/user/guilds")
    public List<Map<String, Object>> getUserGuilds(
            @RegisteredOAuth2AuthorizedClient("discord")
            OAuth2AuthorizedClient authorizedClient
    ) {

        String accessToken = authorizedClient
                .getAccessToken()
                .getTokenValue();

        return restClient.get()
                .uri("https://discord.com/api/users/@me/guilds")
                .header("Authorization", "Bearer " + accessToken)
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<Map<String, Object>>
                        >() {});
    }
}

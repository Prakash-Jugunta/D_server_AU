
package com.discordwebsite.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class DiscordOAuth2UserService extends DefaultOAuth2UserService {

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

        // Step 1: Retrieve the Discord user profile
        OAuth2User oauth2User = super.loadUser(userRequest);

        // Step 2: Retrieve the access token
        String accessToken = userRequest
                .getAccessToken()
                .getTokenValue();

        // Step 3: Fetch the user's Discord guilds
        List<Map<String, Object>> guilds = restClient.get()
                .uri("https://discord.com/api/users/@me/guilds")
                .header("Authorization", "Bearer " + accessToken)
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<Map<String, Object>>
                        >() {});

        // Step 4: Check membership
        boolean isMember = guilds != null && guilds.stream()
                .anyMatch(guild ->
                        requiredGuildId.equals(guild.get("id"))
                );

        // Step 5: Reject non-members
        if (!isMember) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("access_denied"),
                    "You must be a member of our Discord server to access this website."
            );
        }
        System.out.println("Checking Discord server membership...");

        System.out.println("Required Guild ID: " + requiredGuildId);

        System.out.println("User belongs to server: " + isMember);

        // Step 6: Return the authenticated user
        return oauth2User;
    }
}


package com.discordwebsite.backend.controller;
import com.discordwebsite.backend.dto.UserDTO;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.web.client.RestClient;
import org.springframework.core.ParameterizedTypeReference;
import com.discordwebsite.backend.dto.GuildDTO;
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
    public UserDTO getCurrentUser(
            @AuthenticationPrincipal OAuth2User oauth2User
    ) {

        Map<String, Object> attributes = oauth2User.getAttributes();

        String id = (String) attributes.get("id");
        String username = (String) attributes.get("username");
        String globalName = (String) attributes.get("global_name");
        String avatar = (String) attributes.get("avatar");
        String email = (String) attributes.get("email");

        String avatarUrl = null;

        if (avatar != null) {
            avatarUrl = "https://cdn.discordapp.com/avatars/"
                    + id + "/" + avatar + ".png";
        }

        return new UserDTO(
                id,
                username,
                globalName,
                avatarUrl,
                email
        );
    }

    // Get logged-in user's Discord servers

    @GetMapping("/api/user/guilds")
    public List<GuildDTO> getUserGuilds(
            @RegisteredOAuth2AuthorizedClient("discord")
            OAuth2AuthorizedClient authorizedClient
    ) {

        String accessToken = authorizedClient
                .getAccessToken()
                .getTokenValue();

        List<Map<String, Object>> guilds = restClient.get()
                .uri("https://discord.com/api/users/@me/guilds")
                .header("Authorization", "Bearer " + accessToken)
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<Map<String, Object>>
                        >() {
                });

        return guilds.stream()
                .map(guild -> {

                    String id = (String) guild.get("id");
                    String name = (String) guild.get("name");
                    String icon = (String) guild.get("icon");
                    boolean owner = Boolean.TRUE.equals(guild.get("owner"));

                    String iconUrl = null;

                    if (icon != null) {
                        String extension = icon.startsWith("a_")
                                ? "gif" : "png";

                        iconUrl = "https://cdn.discordapp.com/icons/"
                                + id + "/" + icon + "." + extension;
                    }

                    return new GuildDTO(
                            id,
                            name,
                            iconUrl,
                            owner
                    );
                })
                .toList();
    }
}

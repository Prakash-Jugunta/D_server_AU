package com.discordwebsite.backend.controller;
import com.discordwebsite.backend.admin.AdminAccessService;
import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.dto.UserDTO;
import com.discordwebsite.backend.user.UserDirectoryService;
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
    private final CurrentUserService currentUserService;
    private final AdminAccessService adminAccessService;
    private final UserDirectoryService userDirectoryService;
    private final DatabaseAvailability databaseAvailability;

    public UserController(
            RestClient.Builder builder,
            CurrentUserService currentUserService,
            AdminAccessService adminAccessService,
            UserDirectoryService userDirectoryService,
            DatabaseAvailability databaseAvailability
    ) {
        this.restClient = builder.build();
        this.currentUserService = currentUserService;
        this.adminAccessService = adminAccessService;
        this.userDirectoryService = userDirectoryService;
        this.databaseAvailability = databaseAvailability;
    }

    // Get logged-in user's Discord profile
    @GetMapping("/api/user/me")
    public UserDTO getCurrentUser(
            @AuthenticationPrincipal OAuth2User oauth2User
    ) {

        DiscordIdentity identity = currentUserService.from(oauth2User);
        userDirectoryService.remember(identity);

        return new UserDTO(
                identity.id(),
                identity.username(),
                identity.globalName(),
                identity.avatarUrl(),
                identity.email(),
                adminAccessService.isAdminPrincipal(oauth2User),
                databaseAvailability.isEnabled()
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

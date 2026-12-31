package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.dto.SnakeLeaderboardRow;
import com.discordwebsite.backend.play.RealtimeTokenService;
import com.discordwebsite.backend.snake.SnakeLeaderboardService;
import com.discordwebsite.backend.snake.SnakeRoomService;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/snake")
public class SnakeController {

    private final CurrentUserService currentUserService;
    private final UserDirectoryService userDirectoryService;
    private final RealtimeTokenService realtimeTokenService;
    private final SnakeRoomService rooms;
    private final SnakeLeaderboardService leaderboardService;
    private final String realtimePublicUrl;

    public SnakeController(
            CurrentUserService currentUserService,
            UserDirectoryService userDirectoryService,
            RealtimeTokenService realtimeTokenService,
            SnakeRoomService rooms,
            SnakeLeaderboardService leaderboardService,
            @Value("${app.realtime-public-url:}") String realtimePublicUrl
    ) {
        this.currentUserService = currentUserService;
        this.userDirectoryService = userDirectoryService;
        this.realtimeTokenService = realtimeTokenService;
        this.rooms = rooms;
        this.leaderboardService = leaderboardService;
        this.realtimePublicUrl = realtimePublicUrl;
    }

    @GetMapping("/session")
    public Map<String, String> session() {
        DiscordIdentity identity = currentUserService.requireIdentity();
        userDirectoryService.remember(identity);
        String token = realtimeTokenService.issue(identity.id());
        String wsBase = realtimePublicUrl == null || realtimePublicUrl.isBlank()
                ? ""
                : realtimePublicUrl.replaceAll("/$", "");
        return Map.of(
                "token", realtimeTokenService.encodeForQuery(token),
                "wsUrl", wsBase.isBlank() ? "/ws/snake" : wsBase + "/ws/snake",
                "discordId", identity.id()
        );
    }

    @GetMapping("/rooms")
    public List<Map<String, Object>> rooms() {
        currentUserService.requireIdentity();
        return rooms.listPublic();
    }

    @GetMapping("/leaderboard")
    public List<SnakeLeaderboardRow> leaderboard() {
        currentUserService.requireIdentity();
        return leaderboardService.snake();
    }
}

package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.dto.LeaderboardRow;
import com.discordwebsite.backend.play.RealtimeTokenService;
import com.discordwebsite.backend.uno.UnoLeaderboardService;
import com.discordwebsite.backend.uno.UnoRoomService;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/uno")
public class UnoController {

    private final CurrentUserService currentUserService;
    private final UserDirectoryService userDirectoryService;
    private final RealtimeTokenService realtimeTokenService;
    private final UnoRoomService rooms;
    private final UnoLeaderboardService leaderboardService;
    private final String realtimePublicUrl;

    public UnoController(
            CurrentUserService currentUserService,
            UserDirectoryService userDirectoryService,
            RealtimeTokenService realtimeTokenService,
            UnoRoomService rooms,
            UnoLeaderboardService leaderboardService,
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
                "wsUrl", wsBase.isBlank() ? "/ws/uno" : wsBase + "/ws/uno",
                "discordId", identity.id()
        );
    }

    @GetMapping("/rooms")
    public List<Map<String, Object>> rooms() {
        currentUserService.requireIdentity();
        return rooms.listPublic();
    }

    @GetMapping("/leaderboard")
    public List<LeaderboardRow> leaderboard() {
        currentUserService.requireIdentity();
        return leaderboardService.uno();
    }
}

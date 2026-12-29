package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.dto.LeaderboardRow;
import com.discordwebsite.backend.play.GameRoom;
import com.discordwebsite.backend.play.GameRoomService;
import com.discordwebsite.backend.play.LeaderboardService;
import com.discordwebsite.backend.play.RealtimeTokenService;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/play")
public class PlayController {

    private final CurrentUserService currentUserService;
    private final UserDirectoryService userDirectoryService;
    private final GameRoomService rooms;
    private final LeaderboardService leaderboardService;
    private final RealtimeTokenService realtimeTokenService;
    private final String realtimePublicUrl;

    public PlayController(
            CurrentUserService currentUserService,
            UserDirectoryService userDirectoryService,
            GameRoomService rooms,
            LeaderboardService leaderboardService,
            RealtimeTokenService realtimeTokenService,
            @Value("${app.realtime-public-url:}") String realtimePublicUrl
    ) {
        this.currentUserService = currentUserService;
        this.userDirectoryService = userDirectoryService;
        this.rooms = rooms;
        this.leaderboardService = leaderboardService;
        this.realtimeTokenService = realtimeTokenService;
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
                "wsUrl", wsBase.isBlank() ? "/ws/connect-four" : wsBase + "/ws/connect-four",
                "discordId", identity.id()
        );
    }

    @PostMapping("/rooms")
    public Map<String, Object> createRoom() {
        DiscordIdentity identity = currentUserService.requireIdentity();
        GameRoom room = rooms.create(identity);
        return rooms.snapshot(room);
    }

    @PostMapping("/rooms/join")
    public Map<String, Object> joinRoom(@RequestBody Map<String, String> body) {
        DiscordIdentity identity = currentUserService.requireIdentity();
        GameRoom room = rooms.join(body.get("code"), identity);
        return rooms.snapshot(room);
    }

    @GetMapping("/rooms/{code}")
    public Map<String, Object> getRoom(@PathVariable String code) {
        currentUserService.requireIdentity();
        return rooms.snapshot(rooms.require(code));
    }

    @GetMapping("/leaderboard")
    public List<LeaderboardRow> leaderboard() {
        currentUserService.requireIdentity();
        return leaderboardService.connectFour();
    }
}

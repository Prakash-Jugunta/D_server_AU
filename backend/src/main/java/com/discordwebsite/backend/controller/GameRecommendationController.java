package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.dto.GameRecommendationRequest;
import com.discordwebsite.backend.dto.GameRecommendationView;
import com.discordwebsite.backend.game.GameRecommendationService;
import com.discordwebsite.backend.user.UserDirectoryService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/game-recs")
public class GameRecommendationController {

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<GameRecommendationService> gameRecommendationService;
    private final CurrentUserService currentUserService;
    private final UserDirectoryService userDirectoryService;

    public GameRecommendationController(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<GameRecommendationService> gameRecommendationService,
            CurrentUserService currentUserService,
            UserDirectoryService userDirectoryService
    ) {
        this.databaseAvailability = databaseAvailability;
        this.gameRecommendationService = gameRecommendationService;
        this.currentUserService = currentUserService;
        this.userDirectoryService = userDirectoryService;
    }

    @GetMapping
    public List<GameRecommendationView> list(
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) String platform,
            @RequestParam(required = false) String q
    ) {
        DiscordIdentity identity = currentUserService.requireIdentity();
        userDirectoryService.remember(identity);
        return games().list(genre, platform, q);
    }

    @PostMapping
    public GameRecommendationView create(@Valid @RequestBody GameRecommendationRequest request) {
        DiscordIdentity identity = currentUserService.requireIdentity();
        return games().create(identity, request);
    }

    private GameRecommendationService games() {
        databaseAvailability.require();
        GameRecommendationService service = gameRecommendationService.getIfAvailable();
        if (service == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                    "The community database is not configured yet. Set DATABASE_URL on the backend and restart."
            );
        }
        return service;
    }
}

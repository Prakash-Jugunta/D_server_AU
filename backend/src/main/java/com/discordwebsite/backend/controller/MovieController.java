package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.dto.MovieCreateRequest;
import com.discordwebsite.backend.dto.MovieView;
import com.discordwebsite.backend.movie.MovieService;
import com.discordwebsite.backend.user.UserDirectoryService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/movies")
public class MovieController {

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<MovieService> movieService;
    private final CurrentUserService currentUserService;
    private final UserDirectoryService userDirectoryService;

    public MovieController(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<MovieService> movieService,
            CurrentUserService currentUserService,
            UserDirectoryService userDirectoryService
    ) {
        this.databaseAvailability = databaseAvailability;
        this.movieService = movieService;
        this.currentUserService = currentUserService;
        this.userDirectoryService = userDirectoryService;
    }

    @GetMapping
    public List<MovieView> list(
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) String q
    ) {
        DiscordIdentity identity = currentUserService.requireIdentity();
        userDirectoryService.remember(identity);
        return movies().list(genre, q, identity.id());
    }

    @PostMapping
    public MovieView create(@Valid @RequestBody MovieCreateRequest request) {
        DiscordIdentity identity = currentUserService.requireIdentity();
        return movies().create(identity, request);
    }

    @PostMapping("/{id}/like")
    public MovieView like(@PathVariable Long id) {
        DiscordIdentity identity = currentUserService.requireIdentity();
        return movies().toggleLike(id, identity);
    }

    private MovieService movies() {
        databaseAvailability.require();
        MovieService service = movieService.getIfAvailable();
        if (service == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                    "The community database is not configured yet. Set DATABASE_URL on the backend and restart."
            );
        }
        return service;
    }
}

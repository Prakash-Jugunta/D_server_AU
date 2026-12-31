package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.admin.AdminGuard;
import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.game.GameRecommendationService;
import com.discordwebsite.backend.movie.MovieService;
import com.discordwebsite.backend.play.GameRoom;
import com.discordwebsite.backend.play.GameRoomService;
import com.discordwebsite.backend.play.MatchHistoryRepository;
import com.discordwebsite.backend.snake.SnakeMatchRepository;
import com.discordwebsite.backend.snake.SnakeRoomService;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.LobbyUserRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminGuard adminGuard;
    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<LobbyUserRepository> users;
    private final ObjectProvider<MovieService> movies;
    private final ObjectProvider<GameRecommendationService> games;
    private final ObjectProvider<MatchHistoryRepository> matches;
    private final GameRoomService rooms;
    private final SnakeRoomService snakeRooms;
    private final ObjectProvider<SnakeMatchRepository> snakeMatches;

    public AdminController(
            AdminGuard adminGuard,
            DatabaseAvailability databaseAvailability,
            ObjectProvider<LobbyUserRepository> users,
            ObjectProvider<MovieService> movies,
            ObjectProvider<GameRecommendationService> games,
            ObjectProvider<MatchHistoryRepository> matches,
            GameRoomService rooms,
            SnakeRoomService snakeRooms,
            ObjectProvider<SnakeMatchRepository> snakeMatches
    ) {
        this.adminGuard = adminGuard;
        this.databaseAvailability = databaseAvailability;
        this.users = users;
        this.movies = movies;
        this.games = games;
        this.matches = matches;
        this.rooms = rooms;
        this.snakeRooms = snakeRooms;
        this.snakeMatches = snakeMatches;
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        adminGuard.requireAdmin();
        LobbyUserRepository userRepository = users.getIfAvailable();
        MovieService movieService = movies.getIfAvailable();
        GameRecommendationService gameService = games.getIfAvailable();
        MatchHistoryRepository matchRepository = matches.getIfAvailable();
        SnakeMatchRepository snakeMatchRepository = snakeMatches.getIfAvailable();
        long matchCount = (matchRepository == null ? 0 : matchRepository.count())
                + (snakeMatchRepository == null ? 0 : snakeMatchRepository.count());

        return Map.of(
                "databaseReady", databaseAvailability.isEnabled(),
                "users", userRepository == null ? 0 : userRepository.count(),
                "movies", movieService == null ? 0 : movieService.count(),
                "games", gameService == null ? 0 : gameService.count(),
                "matches", matchCount,
                "openRooms", rooms.list().size() + snakeRooms.roomCount()
        );
    }

    @GetMapping("/users")
    public List<Map<String, Object>> listUsers() {
        adminGuard.requireAdmin();
        databaseAvailability.require();
        LobbyUserRepository repository = require(users.getIfAvailable());
        return repository.findAll().stream()
                .map(this::userView)
                .toList();
    }

    @GetMapping("/movies")
    public Object movies() {
        var admin = adminGuard.requireAdmin();
        databaseAvailability.require();
        return require(movies.getIfAvailable()).list(null, null, admin.id());
    }

    @DeleteMapping("/movies/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMovie(@PathVariable Long id) {
        adminGuard.requireAdmin();
        databaseAvailability.require();
        require(movies.getIfAvailable()).delete(id);
    }

    @GetMapping("/games")
    public Object games() {
        adminGuard.requireAdmin();
        databaseAvailability.require();
        return require(games.getIfAvailable()).list(null, null, null);
    }

    @DeleteMapping("/games/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGame(@PathVariable Long id) {
        adminGuard.requireAdmin();
        databaseAvailability.require();
        require(games.getIfAvailable()).delete(id);
    }

    @GetMapping("/rooms")
    public List<Map<String, Object>> listRooms() {
        adminGuard.requireAdmin();
        List<Map<String, Object>> open = new java.util.ArrayList<>();
        for (GameRoom room : rooms.list()) {
            Map<String, Object> snapshot = new java.util.LinkedHashMap<>(rooms.snapshot(room));
            snapshot.put("game", "connect-four");
            open.add(snapshot);
        }
        open.addAll(snakeRooms.listAll());
        return open;
    }

    @DeleteMapping("/rooms/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void closeRoom(@PathVariable String code) {
        adminGuard.requireAdmin();
        rooms.close(code);
        snakeRooms.close(code);
    }

    private Map<String, Object> userView(LobbyUser user) {
        return Map.of(
                "discordId", user.getDiscordId(),
                "username", user.getUsername(),
                "displayName", user.displayName(),
                "avatarUrl", user.getAvatarUrl() == null ? "" : user.getAvatarUrl(),
                "lastSeenAt", user.getLastSeenAt().toString(),
                "createdAt", user.getCreatedAt().toString()
        );
    }

    private static <T> T require(T value) {
        if (value == null) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "The community database is not configured yet. Set DATABASE_URL on the backend and restart."
            );
        }
        return value;
    }
}

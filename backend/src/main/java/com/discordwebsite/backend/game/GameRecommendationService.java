package com.discordwebsite.backend.game;

import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.dto.AuthorView;
import com.discordwebsite.backend.dto.GameRecommendationRequest;
import com.discordwebsite.backend.dto.GameRecommendationView;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class GameRecommendationService {

    private static final Set<String> DIFFICULTIES = Set.of(
            "Easy", "Medium", "Hard", "Soulslike"
    );

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<GameRecommendationRepository> games;
    private final UserDirectoryService users;

    public GameRecommendationService(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<GameRecommendationRepository> games,
            UserDirectoryService users
    ) {
        this.databaseAvailability = databaseAvailability;
        this.games = games;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<GameRecommendationView> list(String genre, String platform, String query) {
        databaseAvailability.require();
        return gameRepo().search(blankToEmpty(genre), blankToEmpty(platform), blankToEmpty(query))
                .stream()
                .map(this::toView)
                .toList();
    }

    @Transactional
    public GameRecommendationView create(DiscordIdentity author, GameRecommendationRequest request) {
        databaseAvailability.require();
        users.remember(author);

        String difficulty = normalizeDifficulty(request.difficulty());
        GameRecommendation game = new GameRecommendation(
                author.id(),
                request.gameName().trim(),
                request.platform().trim(),
                request.genre().trim(),
                request.whyRecommend().trim(),
                difficulty,
                request.playtime().trim(),
                request.rating(),
                Instant.now()
        );
        game.setLinks(sanitizeHttps(request.imageUrl(), "Image URL"), sanitizeHttps(request.sourceUrl(), "Source URL"), sanitizeYear(request.year()));
        GameRecommendation saved = gameRepo().save(game);
        return toView(saved);
    }

    @Transactional
    public void delete(Long id) {
        databaseAvailability.require();
        if (!gameRepo().existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Game recommendation not found.");
        }
        gameRepo().deleteById(id);
    }

    public long count() {
        GameRecommendationRepository repository = games.getIfAvailable();
        return databaseAvailability.isEnabled() && repository != null ? repository.count() : 0;
    }

    private GameRecommendationRepository gameRepo() {
        databaseAvailability.require();
        return games.getIfAvailable();
    }

    private GameRecommendationView toView(GameRecommendation game) {
        LobbyUser author = users.find(game.getAuthorDiscordId()).orElse(null);
        AuthorView authorView = new AuthorView(
                game.getAuthorDiscordId(),
                author == null ? "member" : author.getUsername(),
                author == null ? "Member" : author.displayName(),
                author == null ? null : author.getAvatarUrl()
        );
        return new GameRecommendationView(
                game.getId(),
                game.getGameName(),
                game.getPlatform(),
                game.getGenre(),
                game.getWhyRecommend(),
                game.getDifficulty(),
                game.getPlaytime(),
                game.getRating(),
                game.getImageUrl(),
                game.getSourceUrl(),
                game.getReleaseYear(),
                game.getCreatedAt(),
                authorView
        );
    }

    private static String normalizeDifficulty(String difficulty) {
        String trimmed = difficulty.trim();
        return DIFFICULTIES.stream()
                .filter(option -> option.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElse(trimmed);
    }

    private static String blankToEmpty(String value) {
        return value == null || value.isBlank() ? "" : value.trim();
    }

    private static String sanitizeHttps(String value, String label) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        try {
            java.net.URI uri = java.net.URI.create(trimmed);
            String scheme = uri.getScheme();
            if (scheme == null || !(scheme.equalsIgnoreCase("https") || scheme.equalsIgnoreCase("http")) || uri.getHost() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " must start with http or https.");
            }
            if (label.startsWith("Source") && !scheme.equalsIgnoreCase("https")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source URL must be an https link.");
            }
            return trimmed;
        } catch (IllegalArgumentException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " is not valid.");
        }
    }

    private static Integer sanitizeYear(Integer year) {
        if (year == null) {
            return null;
        }
        if (year < 1950 || year > 2100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Year is out of range.");
        }
        return year;
    }
}

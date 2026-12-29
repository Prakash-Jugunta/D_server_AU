package com.discordwebsite.backend.movie;

import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.config.DatabaseAvailability;
import com.discordwebsite.backend.dto.AuthorView;
import com.discordwebsite.backend.dto.MovieCreateRequest;
import com.discordwebsite.backend.dto.MovieView;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.UserDirectoryService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class MovieService {

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<MovieRecommendationRepository> movies;
    private final ObjectProvider<MovieLikeRepository> likes;
    private final UserDirectoryService users;

    public MovieService(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<MovieRecommendationRepository> movies,
            ObjectProvider<MovieLikeRepository> likes,
            UserDirectoryService users
    ) {
        this.databaseAvailability = databaseAvailability;
        this.movies = movies;
        this.likes = likes;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<MovieView> list(String genre, String query, String viewerId) {
        databaseAvailability.require();
        Map<Long, Long> likeCounts = likeCounts();
        return movieRepo().search(blankToEmpty(genre), blankToEmpty(query)).stream()
                .map(movie -> toView(movie, likeCounts.getOrDefault(movie.getId(), 0L), viewerId))
                .toList();
    }

    @Transactional
    public MovieView create(DiscordIdentity author, MovieCreateRequest request) {
        databaseAvailability.require();
        users.remember(author);
        String imageUrl = sanitizePoster(firstNonBlank(request.imageUrl(), request.posterUrl()));
        MovieRecommendation movie = new MovieRecommendation(
                author.id(),
                request.title().trim(),
                request.genre().trim(),
                request.rating(),
                request.review().trim(),
                imageUrl,
                Instant.now()
        );
        movie.setLinks(imageUrl, sanitizeSource(request.sourceUrl()), sanitizeYear(request.year()), sanitizeMediaType(request.mediaType()));
        MovieRecommendation saved = movieRepo().save(movie);
        return toView(saved, 0, author.id());
    }

    @Transactional
    public MovieView toggleLike(Long movieId, DiscordIdentity viewer) {
        databaseAvailability.require();
        users.remember(viewer);
        MovieRecommendation movie = movieRepo().findById(movieId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie recommendation not found."));

        if (likeRepo().existsByMovieIdAndDiscordId(movieId, viewer.id())) {
            likeRepo().deleteByMovieIdAndDiscordId(movieId, viewer.id());
        } else {
            likeRepo().save(new MovieLike(movieId, viewer.id(), Instant.now()));
        }

        return toView(movie, likeRepo().countByMovieId(movieId), viewer.id());
    }

    @Transactional
    public void delete(Long movieId) {
        databaseAvailability.require();
        if (!movieRepo().existsById(movieId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie recommendation not found.");
        }
        likeRepo().deleteByMovieId(movieId);
        movieRepo().deleteById(movieId);
    }

    public long count() {
        MovieRecommendationRepository repository = movies.getIfAvailable();
        return databaseAvailability.isEnabled() && repository != null ? repository.count() : 0;
    }

    private MovieView toView(MovieRecommendation movie, long likeCount, String viewerId) {
        LobbyUser author = users.find(movie.getAuthorDiscordId()).orElse(null);
        AuthorView authorView = new AuthorView(
                movie.getAuthorDiscordId(),
                author == null ? "member" : author.getUsername(),
                author == null ? "Member" : author.displayName(),
                author == null ? null : author.getAvatarUrl()
        );
        boolean liked = viewerId != null && likeRepo().existsByMovieIdAndDiscordId(movie.getId(), viewerId);
        return new MovieView(
                movie.getId(),
                movie.getTitle(),
                movie.getGenre(),
                movie.getRating(),
                movie.getReview(),
                movie.getPosterUrl(),
                movie.getImageUrl(),
                movie.getSourceUrl(),
                movie.getReleaseYear(),
                movie.getMediaType(),
                movie.getCreatedAt(),
                likeCount,
                liked,
                authorView
        );
    }

    private Map<Long, Long> likeCounts() {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : likeRepo().countGroupedByMovie()) {
            counts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return counts;
    }

    private MovieRecommendationRepository movieRepo() {
        databaseAvailability.require();
        MovieRecommendationRepository repository = movies.getIfAvailable();
        if (repository == null) {
            databaseAvailability.require();
        }
        return repository;
    }

    private MovieLikeRepository likeRepo() {
        databaseAvailability.require();
        return likes.getIfAvailable();
    }

    private static String sanitizePoster(String posterUrl) {
        if (posterUrl == null || posterUrl.isBlank()) {
            return null;
        }
        String trimmed = posterUrl.trim();
        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme();
            if (scheme == null || !(scheme.equalsIgnoreCase("https") || scheme.equalsIgnoreCase("http"))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Poster URL must start with http or https.");
            }
            return trimmed;
        } catch (IllegalArgumentException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Poster URL is not valid.");
        }
    }

    private static String blankToEmpty(String value) {
        return value == null || value.isBlank() ? "" : value.trim();
    }

    private static String firstNonBlank(String first, String second) {
        if (first != null && !first.isBlank()) {
            return first;
        }
        return second;
    }

    private static String sanitizeSource(String sourceUrl) {
        if (sourceUrl == null || sourceUrl.isBlank()) {
            return null;
        }
        String trimmed = sourceUrl.trim();
        try {
            URI uri = URI.create(trimmed);
            if (uri.getScheme() == null || !uri.getScheme().equalsIgnoreCase("https") || uri.getHost() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source URL must be an https link.");
            }
            return trimmed;
        } catch (IllegalArgumentException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source URL is not valid.");
        }
    }

    private static Integer sanitizeYear(Integer year) {
        if (year == null) {
            return null;
        }
        if (year < 1870 || year > 2100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Year is out of range.");
        }
        return year;
    }

    private static String sanitizeMediaType(String mediaType) {
        if (mediaType == null || mediaType.isBlank()) {
            return "MOVIE";
        }
        String normalized = mediaType.trim().toUpperCase();
        return normalized.equals("SERIES") ? "SERIES" : "MOVIE";
    }
}

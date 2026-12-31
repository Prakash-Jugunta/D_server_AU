package com.discordwebsite.backend.config;

import com.discordwebsite.backend.game.GameRecommendation;
import com.discordwebsite.backend.game.GameRecommendationRepository;
import com.discordwebsite.backend.movie.MovieRecommendation;
import com.discordwebsite.backend.movie.MovieRecommendationRepository;
import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.LobbyUserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@Profile({"local", "dev"})
public class LocalDevSupport implements ApplicationRunner {

    private final ObjectProvider<LobbyUserRepository> users;
    private final ObjectProvider<MovieRecommendationRepository> movies;
    private final ObjectProvider<GameRecommendationRepository> games;

    public LocalDevSupport(
            ObjectProvider<LobbyUserRepository> users,
            ObjectProvider<MovieRecommendationRepository> movies,
            ObjectProvider<GameRecommendationRepository> games
    ) {
        this.users = users;
        this.movies = movies;
        this.games = games;
    }

    @Override
    public void run(ApplicationArguments args) {
        LobbyUserRepository userRepository = users.getIfAvailable();
        MovieRecommendationRepository movieRepository = movies.getIfAvailable();
        GameRecommendationRepository gameRepository = games.getIfAvailable();
        if (userRepository == null || movieRepository == null || gameRepository == null || userRepository.count() > 0) {
            return;
        }

        Instant now = Instant.now();
        userRepository.save(new LobbyUser("admin-user", "prakash", "Prakash", null, now));
        userRepository.save(new LobbyUser("crew-jk", "jk", "JK", null, now));
        userRepository.save(new LobbyUser("crew-tree", "tree", "Tree", null, now));
        userRepository.save(new LobbyUser("crew-vii", "vii", "Vii", null, now));

        movieRepository.save(new MovieRecommendation(
                "crew-jk",
                "Spider-Man: Into the Spider-Verse",
                "Animation",
                10,
                "The squad movie. Stylish, funny, and somehow still emotional on a rewatch.",
                null,
                now
        ));
        movieRepository.save(new MovieRecommendation(
                "crew-tree",
                "Knives Out",
                "Mystery",
                8,
                "Perfect lobby-night watch. Everyone thinks they solved it. Nobody did.",
                null,
                now.minusSeconds(3600)
        ));

        gameRepository.save(new GameRecommendation(
                "admin-user",
                "Lethal Company",
                "PC",
                "Horror",
                "Best played with the whole Discord in voice. The panic is the point.",
                "Medium",
                "1-2 hours",
                9,
                now
        ));
        gameRepository.save(new GameRecommendation(
                "crew-jk",
                "It Takes Two",
                "PC",
                "Co-op",
                "A two-player story that actually needs both people paying attention.",
                "Easy",
                "12 hours",
                9,
                now.minusSeconds(1800)
        ));
    }
}

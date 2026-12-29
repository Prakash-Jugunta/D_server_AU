package com.discordwebsite.backend.movie;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface MovieLikeRepository extends JpaRepository<MovieLike, MovieLike.MovieLikeId> {

    long countByMovieId(Long movieId);

    boolean existsByMovieIdAndDiscordId(Long movieId, String discordId);

    void deleteByMovieIdAndDiscordId(Long movieId, String discordId);

    void deleteByMovieId(Long movieId);

    @Query("select l.movieId, count(l) from MovieLike l group by l.movieId")
    List<Object[]> countGroupedByMovie();
}

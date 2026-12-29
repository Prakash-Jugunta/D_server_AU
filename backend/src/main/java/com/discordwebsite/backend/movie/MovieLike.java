package com.discordwebsite.backend.movie;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;

@Entity
@Table(name = "movie_likes")
@IdClass(MovieLike.MovieLikeId.class)
public class MovieLike {

    @Id
    @Column(name = "movie_id")
    private Long movieId;

    @Id
    @Column(name = "discord_id", length = 32)
    private String discordId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected MovieLike() {
    }

    public MovieLike(Long movieId, String discordId, Instant createdAt) {
        this.movieId = movieId;
        this.discordId = discordId;
        this.createdAt = createdAt;
    }

    public Long getMovieId() {
        return movieId;
    }

    public String getDiscordId() {
        return discordId;
    }

    public static class MovieLikeId implements Serializable {
        private Long movieId;
        private String discordId;

        public MovieLikeId() {
        }

        public MovieLikeId(Long movieId, String discordId) {
            this.movieId = movieId;
            this.discordId = discordId;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) {
                return true;
            }
            if (!(other instanceof MovieLikeId that)) {
                return false;
            }
            return Objects.equals(movieId, that.movieId)
                    && Objects.equals(discordId, that.discordId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(movieId, discordId);
        }
    }
}

package com.discordwebsite.backend.movie;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "movie_recommendations")
public class MovieRecommendation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "author_discord_id", nullable = false, length = 32)
    private String authorDiscordId;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 60)
    private String genre;

    @Column(nullable = false)
    private int rating;

    @Column(nullable = false, length = 800)
    private String review;

    @Column(name = "poster_url", length = 512)
    private String posterUrl;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected MovieRecommendation() {
    }

    public MovieRecommendation(
            String authorDiscordId,
            String title,
            String genre,
            int rating,
            String review,
            String posterUrl,
            Instant createdAt
    ) {
        this.authorDiscordId = authorDiscordId;
        this.title = title;
        this.genre = genre;
        this.rating = rating;
        this.review = review;
        this.posterUrl = posterUrl;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getAuthorDiscordId() {
        return authorDiscordId;
    }

    public String getTitle() {
        return title;
    }

    public String getGenre() {
        return genre;
    }

    public int getRating() {
        return rating;
    }

    public String getReview() {
        return review;
    }

    public String getPosterUrl() {
        return posterUrl;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

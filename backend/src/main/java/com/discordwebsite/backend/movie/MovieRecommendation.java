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

    @Column(name = "image_url", length = 512)
    private String imageUrl;

    @Column(name = "source_url", length = 512)
    private String sourceUrl;

    @Column(name = "release_year")
    private Integer releaseYear;

    @Column(name = "media_type", length = 20)
    private String mediaType;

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
        this.imageUrl = posterUrl;
        this.createdAt = createdAt;
    }

    public void setLinks(String imageUrl, String sourceUrl, Integer releaseYear, String mediaType) {
        this.imageUrl = imageUrl;
        this.posterUrl = imageUrl;
        this.sourceUrl = sourceUrl;
        this.releaseYear = releaseYear;
        this.mediaType = mediaType;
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
        return imageUrl != null ? imageUrl : posterUrl;
    }

    public String getImageUrl() {
        return getPosterUrl();
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public Integer getReleaseYear() {
        return releaseYear;
    }

    public String getMediaType() {
        return mediaType == null || mediaType.isBlank() ? "MOVIE" : mediaType;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

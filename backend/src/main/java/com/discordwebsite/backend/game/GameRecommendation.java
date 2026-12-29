package com.discordwebsite.backend.game;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "game_recommendations")
public class GameRecommendation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "author_discord_id", nullable = false, length = 32)
    private String authorDiscordId;

    @Column(name = "game_name", nullable = false, length = 160)
    private String gameName;

    @Column(nullable = false, length = 60)
    private String platform;

    @Column(nullable = false, length = 60)
    private String genre;

    @Column(name = "why_recommend", nullable = false, length = 800)
    private String whyRecommend;

    @Column(nullable = false, length = 40)
    private String difficulty;

    @Column(nullable = false, length = 60)
    private String playtime;

    @Column(nullable = false)
    private int rating;

    @Column(name = "image_url", length = 512)
    private String imageUrl;

    @Column(name = "source_url", length = 512)
    private String sourceUrl;

    @Column(name = "release_year")
    private Integer releaseYear;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected GameRecommendation() {
    }

    public GameRecommendation(
            String authorDiscordId,
            String gameName,
            String platform,
            String genre,
            String whyRecommend,
            String difficulty,
            String playtime,
            int rating,
            Instant createdAt
    ) {
        this.authorDiscordId = authorDiscordId;
        this.gameName = gameName;
        this.platform = platform;
        this.genre = genre;
        this.whyRecommend = whyRecommend;
        this.difficulty = difficulty;
        this.playtime = playtime;
        this.rating = rating;
        this.createdAt = createdAt;
    }

    public void setLinks(String imageUrl, String sourceUrl, Integer releaseYear) {
        this.imageUrl = imageUrl;
        this.sourceUrl = sourceUrl;
        this.releaseYear = releaseYear;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public Integer getReleaseYear() {
        return releaseYear;
    }

    public Long getId() {
        return id;
    }

    public String getAuthorDiscordId() {
        return authorDiscordId;
    }

    public String getGameName() {
        return gameName;
    }

    public String getPlatform() {
        return platform;
    }

    public String getGenre() {
        return genre;
    }

    public String getWhyRecommend() {
        return whyRecommend;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public String getPlaytime() {
        return playtime;
    }

    public int getRating() {
        return rating;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

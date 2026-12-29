package com.discordwebsite.backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GameRecommendationRequest(
        @NotBlank @Size(max = 160) String gameName,
        @NotBlank @Size(max = 60) String platform,
        @NotBlank @Size(max = 60) String genre,
        @NotBlank @Size(max = 800) String whyRecommend,
        @NotBlank @Size(max = 40) String difficulty,
        @NotBlank @Size(max = 60) String playtime,
        @Min(1) @Max(10) int rating,
        @Size(max = 512) String imageUrl,
        @Size(max = 512) String sourceUrl,
        Integer year
) {
}

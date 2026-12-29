package com.discordwebsite.backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MovieCreateRequest(
        @NotBlank @Size(max = 160) String title,
        @NotBlank @Size(max = 60) String genre,
        @Min(1) @Max(10) int rating,
        @NotBlank @Size(max = 800) String review,
        @Size(max = 512) String posterUrl,
        @Size(max = 512) String imageUrl,
        @Size(max = 512) String sourceUrl,
        Integer year,
        @Size(max = 20) String mediaType
) {
}

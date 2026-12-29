package com.discordwebsite.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ImportPreviewRequest(
        @NotBlank @Size(max = 512) String url
) {
}

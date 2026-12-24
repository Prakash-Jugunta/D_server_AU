package com.discordwebsite.backend.dto;

import java.time.LocalDate;

public record DailyActivityPoint(
        LocalDate date,
        long messages
) {}
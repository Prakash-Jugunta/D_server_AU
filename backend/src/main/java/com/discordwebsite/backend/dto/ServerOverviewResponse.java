package com.discordwebsite.backend.dto;

import java.time.OffsetDateTime;

public record ServerOverviewResponse(

        String name,

        String iconUrl,

        OffsetDateTime createdAt,

        long ageInDays,

        Integer approximateMemberCount,

        Integer approximateOnlineCount,

        OffsetDateTime fetchedAt,

        boolean available,

        String message

) {}

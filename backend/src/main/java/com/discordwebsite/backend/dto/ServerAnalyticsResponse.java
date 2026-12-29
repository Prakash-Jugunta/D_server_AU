package com.discordwebsite.backend.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public record ServerAnalyticsResponse(

        long totalMessages,

        double averageMessagesPerCalendarDay,

        double averageMessagesPerActiveDay,

        long activeDays,

        LocalDate mostActiveDay,

        long mostActiveDayMessages,

        String mostActiveChannel,

        long mostActiveChannelMessages,

        int longestActiveStreakDays,

        int scannedChannels,

        int skippedChannels,

        boolean historyComplete,

        String coverageNote,

        List<DailyActivityPoint> dailyActivity,

        OffsetDateTime lastUpdated,

        boolean available,

        String message

) {}


package com.discordwebsite.backend.service;

import com.discordwebsite.backend.dto.DailyActivityPoint;
import com.discordwebsite.backend.dto.ServerAnalyticsResponse;

import net.dv8tion.jda.api.JDA;
import net.dv8tion.jda.api.Permission;
import net.dv8tion.jda.api.entities.Guild;
import net.dv8tion.jda.api.entities.Message;
import net.dv8tion.jda.api.entities.channel.middleman.GuildMessageChannel;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

import java.util.ArrayList;
//import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.CompletableFuture;
//import java.util.concurrent.CompletionException;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.LongAdder;

@Service
public class ServerAnalyticsService {

    private static final Logger log =
            LoggerFactory.getLogger(ServerAnalyticsService.class);

    private final ObjectProvider<JDA> jdaProvider;
    private final String guildId;
    private final boolean botEnabled;

    private final AtomicBoolean refreshing = new AtomicBoolean(false);

    private volatile ServerAnalyticsResponse cachedAnalytics;

    public ServerAnalyticsService(
            ObjectProvider<JDA> jdaProvider,
            @Value("${discord.guild-id}") String guildId,
            @Value("${discord.bot-enabled:false}") boolean botEnabled
    ) {
        this.jdaProvider = jdaProvider;
        this.guildId = guildId;
        this.botEnabled = botEnabled;
    }

    // Initial scan after application startup.
    // Subsequent scans occur every 30 minutes.
    @Scheduled(
            initialDelay = 10_000,
            fixedDelay = 30 * 60 * 1000L
    )
    public void refreshAnalytics() {

        if (!botEnabled) {
            log.info("Skipping analytics collection because the Discord bot is disabled.");
            return;
        }

        if (!refreshing.compareAndSet(false, true)) {
            return;
        }

        try {
            log.info("Starting Discord historical analytics collection...");

            JDA jda = jdaProvider.getIfAvailable();
            if (jda == null) {
                log.info("Skipping analytics collection because Discord is not connected.");
                return;
            }

            Guild guild = jda.getGuildById(guildId);

            if (guild == null) {
                log.error("Discord server not found.");
                return;
            }

            Map<LocalDate, Long> dailyCounts = new TreeMap<>();

            Map<String, Long> channelCounts = new HashMap<>();

            Map<String, String> channelNames = new HashMap<>();

            int scannedChannels = 0;
            int skippedChannels = 0;

            List<GuildMessageChannel> channels = new ArrayList<>();

            channels.addAll(guild.getTextChannels());
            channels.addAll(guild.getNewsChannels());

            for (GuildMessageChannel channel : channels) {

                boolean canReadHistory =
                        guild.getSelfMember().hasPermission(
                                channel,
                                Permission.VIEW_CHANNEL,
                                Permission.MESSAGE_HISTORY
                        );

                if (!canReadHistory) {
                    skippedChannels++;

                    log.warn(
                            "Skipping inaccessible channel: {}",
                            channel.getName()
                    );

                    continue;
                }

                Map<LocalDate, Long> channelDailyCounts =
                        new HashMap<>();

                LongAdder channelTotal = new LongAdder();

                try {

                    CompletableFuture<?> collection =
                            channel.getIterableHistory()
                                    .cache(false)
                                    .forEachAsync(message -> {

                                        processMessage(
                                                message,
                                                channelDailyCounts,
                                                channelTotal
                                        );

                                        return true;
                                    });

                    // Wait for this channel's complete history.
                    collection.join();

                    // Merge only after successful collection.
                    channelDailyCounts.forEach(
                            (date, count) ->
                                    dailyCounts.merge(date, count, Long::sum)
                    );

                    channelCounts.put(
                            channel.getId(),
                            channelTotal.sum()
                    );

                    channelNames.put(
                            channel.getId(),
                            channel.getName()
                    );

                    scannedChannels++;

                    log.info(
                            "Processed #{}: {} messages",
                            channel.getName(),
                            channelTotal.sum()
                    );

                } catch (RuntimeException error) {

                    skippedChannels++;

                    log.error(
                            "Failed to process channel {}",
                            channel.getName(),
                            error
                    );
                }
            }

            ServerAnalyticsResponse result =
                    calculateStatistics(
                            guild,
                            dailyCounts,
                            channelCounts,
                            channelNames,
                            scannedChannels,
                            skippedChannels
                    );

            // Replace snapshot only after successful completion.
            cachedAnalytics = result;

            log.info(
                    "Analytics completed. Total messages: {}, active days: {}",
                    result.totalMessages(),
                    result.activeDays()
            );

        } catch (Exception error) {

            log.error("Analytics collection failed.", error);

        } finally {

            refreshing.set(false);
        }
    }

    private void processMessage(
            Message message,
            Map<LocalDate, Long> dailyCounts,
            LongAdder channelTotal
    ) {

        // Do not include bot-authored messages.
        // No author ID, username or message content is stored.
        if (message.getAuthor().isBot()) {
            return;
        }

        LocalDate messageDate = message
                .getTimeCreated()
                .withOffsetSameInstant(ZoneOffset.UTC)
                .toLocalDate();

        dailyCounts.merge(messageDate, 1L, Long::sum);

        channelTotal.increment();
    }

    private ServerAnalyticsResponse calculateStatistics(
            Guild guild,
            Map<LocalDate, Long> dailyCounts,
            Map<String, Long> channelCounts,
            Map<String, String> channelNames,
            int scannedChannels,
            int skippedChannels
    ) {

        long totalMessages = dailyCounts.values()
                .stream()
                .mapToLong(Long::longValue)
                .sum();

        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        LocalDate createdDate = guild.getTimeCreated()
                .withOffsetSameInstant(ZoneOffset.UTC)
                .toLocalDate();

        long calendarDays = Math.max(
                1,
                ChronoUnit.DAYS.between(createdDate, today) + 1
        );

        long activeDays = dailyCounts.size();

        double averagePerCalendarDay =
                totalMessages / (double) calendarDays;

        double averagePerActiveDay =
                activeDays == 0
                        ? 0
                        : totalMessages / (double) activeDays;

        // Find the busiest day.
        Map.Entry<LocalDate, Long> busiestDay =
                dailyCounts.entrySet()
                        .stream()
                        .max(Map.Entry.comparingByValue())
                        .orElse(null);

        // Find the busiest channel.
        Map.Entry<String, Long> busiestChannel =
                channelCounts.entrySet()
                        .stream()
                        .max(Map.Entry.comparingByValue())
                        .orElse(null);

        String busiestChannelName =
                busiestChannel == null
                        ? null
                        : channelNames.get(busiestChannel.getKey());

        // Calculate longest consecutive active-day streak.
        int longestStreak = 0;
        int currentStreak = 0;

        LocalDate previousDate = null;

        for (LocalDate date : dailyCounts.keySet()) {

            if (
                    previousDate != null &&
                    date.equals(previousDate.plusDays(1))
            ) {
                currentStreak++;

            } else {

                currentStreak = 1;
            }

            longestStreak = Math.max(
                    longestStreak,
                    currentStreak
            );

            previousDate = date;
        }

        List<DailyActivityPoint> dailyActivity =
                dailyCounts.entrySet()
                        .stream()
                        .map(entry -> new DailyActivityPoint(
                                entry.getKey(),
                                entry.getValue()
                        ))
                        .toList();

        String coverageNote =
                "Accessible text and announcement channels only. " +
                "Bot messages excluded. Threads and forum posts are not " +
                "included in this initial collection.";

        return new ServerAnalyticsResponse(

                totalMessages,

                averagePerCalendarDay,

                averagePerActiveDay,

                activeDays,

                busiestDay == null ? null : busiestDay.getKey(),

                busiestDay == null ? 0 : busiestDay.getValue(),

                busiestChannelName,

                busiestChannel == null ? 0 : busiestChannel.getValue(),

                longestStreak,

                scannedChannels,

                skippedChannels,

                skippedChannels == 0,

                coverageNote,

                dailyActivity,

                OffsetDateTime.now(ZoneOffset.UTC),

                true,

                null
        );
    }

    public ServerAnalyticsResponse getAnalytics() {
        if (!botEnabled) {
            return unavailable();
        }
        return cachedAnalytics == null ? unavailable() : cachedAnalytics;
    }

    private static ServerAnalyticsResponse unavailable() {
        return new ServerAnalyticsResponse(
                0,
                0,
                0,
                0,
                null,
                0,
                null,
                0,
                0,
                0,
                0,
                false,
                "Stats temporarily unavailable.",
                List.of(),
                OffsetDateTime.now(ZoneOffset.UTC),
                false,
                "Stats temporarily unavailable."
        );
    }

    public boolean isRefreshing() {
        return refreshing.get();
    }
}

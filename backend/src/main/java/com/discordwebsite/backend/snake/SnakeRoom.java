package com.discordwebsite.backend.snake;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

final class SnakeRoom {

    static final int MAX_PLAYERS = 8;
    static final String[] COLORS = {
            "#34d399", "#60a5fa", "#f472b6", "#fbbf24",
            "#a78bfa", "#fb7185", "#2dd4bf", "#f97316"
    };

    final String code;
    final Instant createdAt;
    final boolean publicRoom;
    final Map<String, SnakeSeat> seats = new LinkedHashMap<>();
    String hostId;
    SnakeEngine.Mode mode = SnakeEngine.Mode.LAST_STANDING;
    String speed = "normal";
    String status = "waiting";
    SnakeEngine engine;
    int countdown;
    long nextTickAt;
    long lastActivityAt;
    Long emptySince;
    boolean resultRecorded;
    final Random random;

    SnakeRoom(String code, boolean publicRoom, SnakeIdentity host, long now, Random random) {
        this.code = code;
        this.publicRoom = publicRoom;
        this.createdAt = Instant.ofEpochMilli(now);
        this.hostId = host.discordId();
        this.lastActivityAt = now;
        this.random = random;
        seats.put(host.discordId(), new SnakeSeat(
                host.discordId(), host.displayName(), host.avatarUrl(), COLORS[0], now
        ));
    }

    int tickMs() {
        return "fast".equals(speed) ? 90 : 120;
    }

    int timedTicks() {
        return Math.max(1, 90_000 / tickMs());
    }

    synchronized boolean isOpenForJoin() {
        return "waiting".equals(status) && seats.size() < MAX_PLAYERS;
    }

    synchronized int connectedCount() {
        int count = 0;
        for (SnakeSeat seat : seats.values()) {
            if (seat.connected) {
                count++;
            }
        }
        return count;
    }
}

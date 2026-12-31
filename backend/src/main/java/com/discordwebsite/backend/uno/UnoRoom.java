package com.discordwebsite.backend.uno;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Random;

final class UnoRoom {

    static final int MAX_PLAYERS = 10;
    static final int MIN_PLAYERS = 2;

    final String code;
    final Instant createdAt;
    final boolean publicRoom;
    final Map<String, UnoSeat> seats = new LinkedHashMap<>();
    final Random random;
    String hostId;
    boolean stacking;
    String status = "waiting";
    UnoEngine engine;
    int countdown;
    long nextTickAt;
    long turnEndsAt;
    long lastActivityAt;
    Long emptySince;
    boolean resultRecorded;
    int lastSeq = -1;

    UnoRoom(String code, boolean publicRoom, UnoIdentity host, long now, Random random) {
        this.code = code;
        this.publicRoom = publicRoom;
        this.createdAt = Instant.ofEpochMilli(now);
        this.hostId = host.discordId();
        this.lastActivityAt = now;
        this.random = random;
        seats.put(host.discordId(), new UnoSeat(
                host.discordId(), host.displayName(), host.avatarUrl(), now
        ));
        seats.get(host.discordId()).ready = true;
    }

    synchronized boolean isOpenForJoin() {
        long seated = seats.values().stream().filter(seat -> !seat.spectator).count();
        return "waiting".equals(status) && seated < MAX_PLAYERS;
    }

    synchronized int connectedCount() {
        int count = 0;
        for (UnoSeat seat : seats.values()) {
            if (seat.connected) {
                count++;
            }
        }
        return count;
    }

    synchronized int seatedCount() {
        int count = 0;
        for (UnoSeat seat : seats.values()) {
            if (!seat.spectator) {
                count++;
            }
        }
        return count;
    }
}

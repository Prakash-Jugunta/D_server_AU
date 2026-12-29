package com.discordwebsite.backend.auth;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class IdLoginRateLimiter {

    private static final int MAX_ATTEMPTS = 10;
    private static final long WINDOW_SECONDS = 60;

    private final Map<String, Deque<Long>> attempts = new ConcurrentHashMap<>();

    public boolean allow(String ip) {
        String key = ip == null || ip.isBlank() ? "unknown" : ip;
        long now = Instant.now().getEpochSecond();
        Deque<Long> window = attempts.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (window) {
            while (!window.isEmpty() && now - window.peekFirst() >= WINDOW_SECONDS) {
                window.removeFirst();
            }
            if (window.size() >= MAX_ATTEMPTS) {
                return false;
            }
            window.addLast(now);
            return true;
        }
    }
}

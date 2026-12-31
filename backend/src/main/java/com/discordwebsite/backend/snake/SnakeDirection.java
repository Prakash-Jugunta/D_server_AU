package com.discordwebsite.backend.snake;

public enum SnakeDirection {
    UP(0, -1),
    DOWN(0, 1),
    LEFT(-1, 0),
    RIGHT(1, 0);

    private final int dx;
    private final int dy;

    SnakeDirection(int dx, int dy) {
        this.dx = dx;
        this.dy = dy;
    }

    public int dx() {
        return dx;
    }

    public int dy() {
        return dy;
    }

    public boolean opposite(SnakeDirection other) {
        return other != null && dx + other.dx == 0 && dy + other.dy == 0;
    }

    public static SnakeDirection parse(String raw) {
        if (raw == null) {
            return null;
        }
        try {
            return SnakeDirection.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException error) {
            return null;
        }
    }
}

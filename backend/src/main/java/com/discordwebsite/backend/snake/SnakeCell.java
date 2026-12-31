package com.discordwebsite.backend.snake;

public record SnakeCell(int x, int y) {
    public SnakeCell step(SnakeDirection direction) {
        return new SnakeCell(x + direction.dx(), y + direction.dy());
    }

    public boolean equalsCell(int otherX, int otherY) {
        return x == otherX && y == otherY;
    }
}

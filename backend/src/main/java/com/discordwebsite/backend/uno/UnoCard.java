package com.discordwebsite.backend.uno;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

public final class UnoCard {

    public enum Color {
        RED, YELLOW, GREEN, BLUE, WILD;

        public static Color parsePlayable(String raw) {
            if (raw == null) {
                throw new UnoRoomException("Choose a color.");
            }
            return switch (raw.trim().toUpperCase()) {
                case "RED" -> RED;
                case "YELLOW" -> YELLOW;
                case "GREEN" -> GREEN;
                case "BLUE" -> BLUE;
                default -> throw new UnoRoomException("Choose red, yellow, green, or blue.");
            };
        }

        public boolean isPlayColor() {
            return this != WILD;
        }
    }

    public enum Rank {
        ZERO, ONE, TWO, THREE, FOUR, FIVE, SIX, SEVEN, EIGHT, NINE,
        SKIP, REVERSE, DRAW_TWO, WILD, WILD_DRAW_FOUR;

        public boolean isNumber() {
            return ordinal() <= NINE.ordinal();
        }

        public int faceValue() {
            return isNumber() ? ordinal() : -1;
        }

        public String label() {
            return switch (this) {
                case ZERO -> "0";
                case ONE -> "1";
                case TWO -> "2";
                case THREE -> "3";
                case FOUR -> "4";
                case FIVE -> "5";
                case SIX -> "6";
                case SEVEN -> "7";
                case EIGHT -> "8";
                case NINE -> "9";
                case SKIP -> "Skip";
                case REVERSE -> "Reverse";
                case DRAW_TWO -> "Draw Two";
                case WILD -> "Wild";
                case WILD_DRAW_FOUR -> "Wild Draw Four";
            };
        }
    }

    private final String id;
    private final Color color;
    private final Rank rank;

    public UnoCard(String id, Color color, Rank rank) {
        this.id = Objects.requireNonNull(id);
        this.color = Objects.requireNonNull(color);
        this.rank = Objects.requireNonNull(rank);
    }

    public String id() {
        return id;
    }

    public Color color() {
        return color;
    }

    public Rank rank() {
        return rank;
    }

    public boolean isWild() {
        return color == Color.WILD;
    }

    public int points() {
        if (rank.isNumber()) {
            return rank.faceValue();
        }
        if (rank == Rank.WILD || rank == Rank.WILD_DRAW_FOUR) {
            return 50;
        }
        return 20;
    }

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("color", color.name());
        map.put("rank", rank.name());
        map.put("label", rank.label());
        map.put("points", points());
        return map;
    }

    @Override
    public String toString() {
        return color + " " + rank.label();
    }
}

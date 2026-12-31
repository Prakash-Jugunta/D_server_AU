package com.discordwebsite.backend.uno;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class UnoDeck {

    private UnoDeck() {
    }

    public static List<UnoCard> standard() {
        List<UnoCard> cards = new ArrayList<>(108);
        int serial = 0;
        for (UnoCard.Color color : List.of(
                UnoCard.Color.RED, UnoCard.Color.YELLOW, UnoCard.Color.GREEN, UnoCard.Color.BLUE
        )) {
            cards.add(card(serial++, color, UnoCard.Rank.ZERO));
            for (UnoCard.Rank rank : List.of(
                    UnoCard.Rank.ONE, UnoCard.Rank.TWO, UnoCard.Rank.THREE, UnoCard.Rank.FOUR,
                    UnoCard.Rank.FIVE, UnoCard.Rank.SIX, UnoCard.Rank.SEVEN, UnoCard.Rank.EIGHT, UnoCard.Rank.NINE,
                    UnoCard.Rank.SKIP, UnoCard.Rank.REVERSE, UnoCard.Rank.DRAW_TWO
            )) {
                cards.add(card(serial++, color, rank));
                cards.add(card(serial++, color, rank));
            }
        }
        for (int i = 0; i < 4; i++) {
            cards.add(card(serial++, UnoCard.Color.WILD, UnoCard.Rank.WILD));
            cards.add(card(serial++, UnoCard.Color.WILD, UnoCard.Rank.WILD_DRAW_FOUR));
        }
        return cards;
    }

    public static List<UnoCard> shuffled(Random random) {
        List<UnoCard> cards = standard();
        Collections.shuffle(cards, random);
        return cards;
    }

    private static UnoCard card(int serial, UnoCard.Color color, UnoCard.Rank rank) {
        return new UnoCard(color.name().charAt(0) + "-" + rank.name() + "-" + serial, color, rank);
    }
}

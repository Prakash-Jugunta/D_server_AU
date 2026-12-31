package com.discordwebsite.backend.uno;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UnoEngineTest {

    @Test
    void standardDeckHasOfficialComposition() {
        List<UnoCard> deck = UnoDeck.standard();
        assertEquals(108, deck.size());
        Map<UnoCard.Color, Integer> byColor = new EnumMap<>(UnoCard.Color.class);
        int zeros = 0;
        int wild = 0;
        int wildFour = 0;
        int skip = 0;
        int reverse = 0;
        int drawTwo = 0;
        for (UnoCard card : deck) {
            byColor.merge(card.color(), 1, Integer::sum);
            if (card.rank() == UnoCard.Rank.ZERO) {
                zeros++;
            }
            if (card.rank() == UnoCard.Rank.WILD) {
                wild++;
            }
            if (card.rank() == UnoCard.Rank.WILD_DRAW_FOUR) {
                wildFour++;
            }
            if (card.rank() == UnoCard.Rank.SKIP) {
                skip++;
            }
            if (card.rank() == UnoCard.Rank.REVERSE) {
                reverse++;
            }
            if (card.rank() == UnoCard.Rank.DRAW_TWO) {
                drawTwo++;
            }
        }
        assertEquals(4, zeros);
        assertEquals(4, wild);
        assertEquals(4, wildFour);
        assertEquals(8, skip);
        assertEquals(8, reverse);
        assertEquals(8, drawTwo);
        for (UnoCard.Color color : List.of(UnoCard.Color.RED, UnoCard.Color.YELLOW, UnoCard.Color.GREEN, UnoCard.Color.BLUE)) {
            assertEquals(25, byColor.get(color));
        }
    }

    @Test
    void dealsSevenCardsEachAndFlipsAStarter() {
        UnoEngine engine = startedThree();
        int total = engine.hand("a").size() + engine.hand("b").size() + engine.hand("c").size()
                + engine.drawPileCount() + engine.discardPile().size();
        assertEquals(108, total);
        assertTrue(engine.hand("a").size() >= 7);
        assertTrue(engine.hand("b").size() >= 7);
        assertTrue(engine.hand("c").size() >= 7);
        assertTrue(engine.topDiscard() != null);
        assertTrue(engine.topDiscard().rank() != UnoCard.Rank.WILD_DRAW_FOUR);
    }

    @Test
    void startingWildDrawFourIsReturnedAndRedrawn() {
        List<UnoCard> deck = UnoDeck.standard();
        UnoCard wd4 = deck.stream().filter(card -> card.rank() == UnoCard.Rank.WILD_DRAW_FOUR).findFirst().orElseThrow();
        deck.remove(wd4);
        // Deal consumes 14 cards for two players, so index 14 is the first flip.
        deck.add(14, wd4);
        UnoEngine engine = new UnoEngine(twoSeats(), new Random(1), false, deck);
        engine.start();
        assertTrue(engine.topDiscard().rank() != UnoCard.Rank.WILD_DRAW_FOUR);
    }

    @Test
    void matchesByColorNumberOrSymbolAndRejectsOthers() {
        UnoEngine engine = table(
                List.of(card("r5", UnoCard.Color.RED, UnoCard.Rank.FIVE), card("g1", UnoCard.Color.GREEN, UnoCard.Rank.ONE)),
                List.of(card("b9", UnoCard.Color.BLUE, UnoCard.Rank.NINE)),
                card("r2", UnoCard.Color.RED, UnoCard.Rank.TWO),
                UnoCard.Color.RED
        );
        engine.setCurrentPlayer("a");
        assertTrue(engine.isPlayable("a", card("r5", UnoCard.Color.RED, UnoCard.Rank.FIVE)));
        engine.setHand("a", List.of(
                card("g2", UnoCard.Color.GREEN, UnoCard.Rank.TWO),
                card("b9", UnoCard.Color.BLUE, UnoCard.Rank.NINE)
        ));
        assertTrue(engine.isPlayable("a", card("g2", UnoCard.Color.GREEN, UnoCard.Rank.TWO)));
        assertFalse(engine.isPlayable("a", card("b9", UnoCard.Color.BLUE, UnoCard.Rank.NINE)));
        assertThrows(UnoRoomException.class, () -> engine.play("a", "b9", null));
        engine.play("a", "g2", null);
        assertEquals(UnoCard.Rank.TWO, engine.topDiscard().rank());
        assertEquals("b", engine.currentPlayerId());
    }

    @Test
    void skipReverseAndDrawTwoApplyOfficialEffects() {
        UnoEngine skip = table(
                List.of(card("rs", UnoCard.Color.RED, UnoCard.Rank.SKIP), card("r1", UnoCard.Color.RED, UnoCard.Rank.ONE)),
                List.of(card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE)),
                List.of(card("g1", UnoCard.Color.GREEN, UnoCard.Rank.ONE)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        skip.setCurrentPlayer("a");
        skip.play("a", "rs", null);
        assertEquals("c", skip.currentPlayerId());

        UnoEngine reverse = table(
                List.of(card("rr", UnoCard.Color.RED, UnoCard.Rank.REVERSE), card("r1", UnoCard.Color.RED, UnoCard.Rank.ONE)),
                List.of(card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE)),
                List.of(card("g1", UnoCard.Color.GREEN, UnoCard.Rank.ONE)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        reverse.setCurrentPlayer("a");
        reverse.setDirection(1);
        reverse.play("a", "rr", null);
        assertEquals(-1, reverse.direction());
        assertEquals("c", reverse.currentPlayerId());

        UnoEngine drawTwo = table(
                List.of(card("rd", UnoCard.Color.RED, UnoCard.Rank.DRAW_TWO), card("r1", UnoCard.Color.RED, UnoCard.Rank.ONE)),
                List.of(card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE)),
                List.of(card("g1", UnoCard.Color.GREEN, UnoCard.Rank.ONE)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        drawTwo.setDrawPile(List.of(
                card("d1", UnoCard.Color.BLUE, UnoCard.Rank.THREE),
                card("d2", UnoCard.Color.GREEN, UnoCard.Rank.FOUR)
        ));
        drawTwo.setCurrentPlayer("a");
        drawTwo.play("a", "rd", null);
        assertEquals(3, drawTwo.hand("b").size());
        assertEquals("c", drawTwo.currentPlayerId());
    }

    @Test
    void twoPlayerReverseActsAsSkip() {
        UnoEngine engine = new UnoEngine(twoSeats(), new Random(2), false, UnoDeck.standard());
        engine.start();
        engine.setHand("a", List.of(
                card("rr", UnoCard.Color.RED, UnoCard.Rank.REVERSE),
                card("r4", UnoCard.Color.RED, UnoCard.Rank.FOUR)
        ));
        engine.setHand("b", List.of(card("b4", UnoCard.Color.BLUE, UnoCard.Rank.FOUR)));
        engine.setDiscard(card("r8", UnoCard.Color.RED, UnoCard.Rank.EIGHT), UnoCard.Color.RED);
        engine.setCurrentPlayer("a");
        engine.play("a", "rr", null);
        assertEquals("a", engine.currentPlayerId());
    }

    @Test
    void wildChoosesColorAndWildDrawFourCanBeChallenged() {
        UnoEngine wild = table(
                List.of(card("w", UnoCard.Color.WILD, UnoCard.Rank.WILD), card("r1", UnoCard.Color.RED, UnoCard.Rank.ONE)),
                List.of(card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE)),
                card("g3", UnoCard.Color.GREEN, UnoCard.Rank.THREE),
                UnoCard.Color.GREEN
        );
        wild.setCurrentPlayer("a");
        wild.play("a", "w", "BLUE");
        assertEquals(UnoCard.Color.BLUE, wild.currentColor());
        assertEquals("b", wild.currentPlayerId());

        UnoEngine legal = table(
                List.of(card("wd4", UnoCard.Color.WILD, UnoCard.Rank.WILD_DRAW_FOUR), card("y1", UnoCard.Color.YELLOW, UnoCard.Rank.ONE)),
                List.of(card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        legal.setDrawPile(List.of(
                card("p1", UnoCard.Color.BLUE, UnoCard.Rank.ONE),
                card("p2", UnoCard.Color.BLUE, UnoCard.Rank.TWO),
                card("p3", UnoCard.Color.BLUE, UnoCard.Rank.THREE),
                card("p4", UnoCard.Color.BLUE, UnoCard.Rank.FOUR),
                card("p5", UnoCard.Color.BLUE, UnoCard.Rank.FIVE),
                card("p6", UnoCard.Color.BLUE, UnoCard.Rank.SIX)
        ));
        legal.setCurrentPlayer("a");
        legal.play("a", "wd4", "BLUE");
        assertTrue(legal.pendingDrawFour());
        legal.challengeDrawFour("b");
        assertEquals(7, legal.hand("b").size());
        assertEquals("a", legal.currentPlayerId());

        UnoEngine illegal = table(
                List.of(
                        card("wd4", UnoCard.Color.WILD, UnoCard.Rank.WILD_DRAW_FOUR),
                        card("r9", UnoCard.Color.RED, UnoCard.Rank.NINE)
                ),
                List.of(card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        illegal.setDrawPile(List.of(
                card("q1", UnoCard.Color.GREEN, UnoCard.Rank.ONE),
                card("q2", UnoCard.Color.GREEN, UnoCard.Rank.TWO),
                card("q3", UnoCard.Color.GREEN, UnoCard.Rank.THREE),
                card("q4", UnoCard.Color.GREEN, UnoCard.Rank.FOUR)
        ));
        illegal.setCurrentPlayer("a");
        illegal.play("a", "wd4", "GREEN");
        illegal.challengeDrawFour("b");
        assertEquals(5, illegal.hand("a").size());
        assertEquals("b", illegal.currentPlayerId());
    }

    @Test
    void drawWhenUnableAndMayPlayTheDrawnCard() {
        UnoEngine engine = table(
                List.of(card("b9", UnoCard.Color.BLUE, UnoCard.Rank.NINE)),
                List.of(card("g1", UnoCard.Color.GREEN, UnoCard.Rank.ONE)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        engine.setDrawPile(List.of(card("r7", UnoCard.Color.RED, UnoCard.Rank.SEVEN)));
        engine.setCurrentPlayer("a");
        engine.draw("a");
        assertEquals(2, engine.hand("a").size());
        engine.play("a", "r7", null);
        assertEquals(UnoCard.Rank.SEVEN, engine.topDiscard().rank());
        assertEquals("b", engine.currentPlayerId());
    }

    @Test
    void reshufflesDiscardWhenDrawPileIsEmpty() {
        UnoEngine engine = table(
                List.of(card("b9", UnoCard.Color.BLUE, UnoCard.Rank.NINE)),
                List.of(card("g1", UnoCard.Color.GREEN, UnoCard.Rank.ONE)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        engine.setDrawPile(List.of());
        engine.setDiscard(card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE), UnoCard.Color.RED);
        // Force extra discard cards by playing is hard; seed via draw of empty then reshuffle needs discard > 1.
        engine.setDrawPile(List.of());
        // Manually create a discard history by playing a legal card after giving a filler draw.
        engine.setHand("a", List.of(card("r4", UnoCard.Color.RED, UnoCard.Rank.FOUR), card("b9", UnoCard.Color.BLUE, UnoCard.Rank.NINE)));
        engine.setCurrentPlayer("a");
        engine.play("a", "r4", null);
        engine.setDrawPile(List.of());
        engine.setCurrentPlayer("b");
        engine.setHand("b", List.of(card("y9", UnoCard.Color.YELLOW, UnoCard.Rank.NINE)));
        engine.draw("b");
        assertTrue(engine.hand("b").size() >= 1);
        assertEquals(UnoCard.Rank.FOUR, engine.topDiscard().rank());
    }

    @Test
    void unoCallAndCatchPenalty() {
        UnoEngine engine = table(
                List.of(card("r4", UnoCard.Color.RED, UnoCard.Rank.FOUR), card("r5", UnoCard.Color.RED, UnoCard.Rank.FIVE)),
                List.of(card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE), card("g2", UnoCard.Color.GREEN, UnoCard.Rank.TWO)),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        engine.setDrawPile(List.of(
                card("d1", UnoCard.Color.YELLOW, UnoCard.Rank.ONE),
                card("d2", UnoCard.Color.YELLOW, UnoCard.Rank.TWO)
        ));
        engine.setCurrentPlayer("a");
        engine.play("a", "r4", null);
        assertEquals("a", engine.unoVulnerable());
        engine.catchUno("b", "a");
        assertEquals(3, engine.hand("a").size());

        engine.setHand("a", List.of(card("r5", UnoCard.Color.RED, UnoCard.Rank.FIVE), card("r6", UnoCard.Color.RED, UnoCard.Rank.SIX)));
        engine.setDiscard(card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE), UnoCard.Color.RED);
        engine.setCurrentPlayer("a");
        engine.callUno("a");
        engine.play("a", "r5", null);
        assertEquals(null, engine.unoVulnerable());
        assertThrows(UnoRoomException.class, () -> engine.catchUno("b", "a"));
    }

    @Test
    void scoringUsesOfficialCardValues() {
        assertEquals(0, card("z", UnoCard.Color.RED, UnoCard.Rank.ZERO).points());
        assertEquals(7, card("s", UnoCard.Color.BLUE, UnoCard.Rank.SEVEN).points());
        assertEquals(20, card("k", UnoCard.Color.GREEN, UnoCard.Rank.SKIP).points());
        assertEquals(20, card("v", UnoCard.Color.YELLOW, UnoCard.Rank.REVERSE).points());
        assertEquals(20, card("d", UnoCard.Color.RED, UnoCard.Rank.DRAW_TWO).points());
        assertEquals(50, card("w", UnoCard.Color.WILD, UnoCard.Rank.WILD).points());
        assertEquals(50, card("f", UnoCard.Color.WILD, UnoCard.Rank.WILD_DRAW_FOUR).points());

        UnoEngine engine = table(
                List.of(card("r4", UnoCard.Color.RED, UnoCard.Rank.FOUR)),
                List.of(
                        card("b1", UnoCard.Color.BLUE, UnoCard.Rank.ONE),
                        card("sk", UnoCard.Color.GREEN, UnoCard.Rank.SKIP),
                        card("wd", UnoCard.Color.WILD, UnoCard.Rank.WILD)
                ),
                card("r3", UnoCard.Color.RED, UnoCard.Rank.THREE),
                UnoCard.Color.RED
        );
        engine.setCurrentPlayer("a");
        engine.play("a", "r4", null);
        assertTrue(engine.finished());
        assertEquals("a", engine.winnerId());
        assertEquals(1 + 20 + 50, engine.winnerScore());
    }

    @Test
    void publicStateNeverIncludesAnotherPlayersCards() {
        UnoEngine engine = startedThree();
        Map<String, Object> view = engine.publicState("a");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hand = (List<Map<String, Object>>) view.get("hand");
        assertEquals(7, hand.size());
        String json = view.toString();
        for (UnoCard card : engine.hand("b")) {
            assertFalse(json.contains(card.id()));
        }
        for (UnoCard card : engine.hand("c")) {
            assertFalse(json.contains(card.id()));
        }
    }

    private static UnoEngine startedThree() {
        UnoEngine engine = new UnoEngine(List.of(
                new UnoEngine.Seat("a", "A"),
                new UnoEngine.Seat("b", "B"),
                new UnoEngine.Seat("c", "C")
        ), new Random(7), false);
        engine.start();
        return engine;
    }

    private static List<UnoEngine.Seat> twoSeats() {
        return List.of(new UnoEngine.Seat("a", "A"), new UnoEngine.Seat("b", "B"));
    }

    private static UnoEngine table(List<UnoCard> handA, List<UnoCard> handB, UnoCard discard, UnoCard.Color color) {
        UnoEngine engine = new UnoEngine(twoSeats(), new Random(3), false, UnoDeck.standard());
        engine.start();
        engine.setHand("a", handA);
        engine.setHand("b", handB);
        engine.setDiscard(discard, color);
        return engine;
    }

    private static UnoEngine table(
            List<UnoCard> handA,
            List<UnoCard> handB,
            List<UnoCard> handC,
            UnoCard discard,
            UnoCard.Color color
    ) {
        UnoEngine engine = new UnoEngine(List.of(
                new UnoEngine.Seat("a", "A"),
                new UnoEngine.Seat("b", "B"),
                new UnoEngine.Seat("c", "C")
        ), new Random(3), false, UnoDeck.standard());
        engine.start();
        engine.setHand("a", new ArrayList<>(handA));
        engine.setHand("b", new ArrayList<>(handB));
        engine.setHand("c", new ArrayList<>(handC));
        engine.setDiscard(discard, color);
        engine.setDirection(1);
        return engine;
    }

    private static UnoCard card(String id, UnoCard.Color color, UnoCard.Rank rank) {
        return new UnoCard(id, color, rank);
    }
}

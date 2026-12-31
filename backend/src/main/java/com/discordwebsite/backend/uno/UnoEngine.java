package com.discordwebsite.backend.uno;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;

/**
 * Server-authoritative official UNO rules for 2–10 players.
 * House rules (stacking, jump-in, 7-0) stay off unless stacking is enabled.
 */
public class UnoEngine {

    public static final int HAND_SIZE = 7;
    public static final int MIN_PLAYERS = 2;
    public static final int MAX_PLAYERS = 10;

    public record Seat(String id, String name) {
    }

    private final List<String> order = new ArrayList<>();
    private final Map<String, String> names = new LinkedHashMap<>();
    private final Map<String, List<UnoCard>> hands = new LinkedHashMap<>();
    private final Deque<UnoCard> drawPile = new ArrayDeque<>();
    private final List<UnoCard> discardPile = new ArrayList<>();
    private final List<Map<String, Object>> events = new ArrayList<>();
    private final Set<String> saidUno = new LinkedHashSet<>();
    private final Random random;
    private final boolean stacking;

    private UnoCard.Color currentColor = UnoCard.Color.RED;
    private int direction = 1;
    private int currentIndex;
    private boolean started;
    private boolean finished;
    private String winnerId;
    private int winnerScore;
    private boolean drewThisTurn;
    private UnoCard drawnCard;
    private boolean awaitingColor;
    private boolean awaitingStartColor;
    private String pendingWildPlayer;
    private UnoCard pendingWildCard;
    private boolean pendingWildDrawFour;
    private boolean wildDrawFourLegal;
    private UnoCard.Color colorBeforeWild;
    private String unoVulnerable;
    private int pendingDraw;
    private int seq;

    public UnoEngine(List<Seat> seats, Random random, boolean stacking) {
        this(seats, random, stacking, UnoDeck.shuffled(random));
    }

    UnoEngine(List<Seat> seats, Random random, boolean stacking, List<UnoCard> deck) {
        if (seats == null || seats.size() < MIN_PLAYERS || seats.size() > MAX_PLAYERS) {
            throw new UnoRoomException("UNO needs 2 to 10 players.");
        }
        this.random = random == null ? new Random() : random;
        this.stacking = stacking;
        for (Seat seat : seats) {
            if (seat == null || seat.id() == null || seat.id().isBlank()) {
                throw new UnoRoomException("Each player needs an id.");
            }
            if (hands.containsKey(seat.id())) {
                throw new UnoRoomException("Duplicate player.");
            }
            order.add(seat.id());
            names.put(seat.id(), seat.name() == null || seat.name().isBlank() ? "Player" : seat.name());
            hands.put(seat.id(), new ArrayList<>());
        }
        for (UnoCard card : deck) {
            drawPile.addLast(card);
        }
    }

    public void start() {
        if (started) {
            throw new UnoRoomException("The deal already happened.");
        }
        if (drawPile.size() < order.size() * HAND_SIZE + 1) {
            throw new UnoRoomException("Not enough cards to deal.");
        }
        for (int i = 0; i < HAND_SIZE; i++) {
            for (String id : order) {
                hands.get(id).add(drawRequired());
            }
        }
        started = true;
        currentIndex = 1 % order.size();
        direction = 1;
        flipStartingCard();
        event("deal", "Cards dealt. " + names.get(currentPlayerId()) + " starts.");
    }

    public void play(String playerId, String cardId, String chosenColor) {
        ensurePlaying();
        ensureTurn(playerId);
        if (awaitingStartColor) {
            throw new UnoRoomException("Choose a color for the starting Wild.");
        }
        if (awaitingColor) {
            throw new UnoRoomException("Choose a color first.");
        }
        if (pendingWildDrawFour && playerId.equals(currentPlayerId())) {
            throw new UnoRoomException("Accept or challenge the Wild Draw Four first.");
        }
        UnoCard card = findInHand(playerId, cardId);
        if (drewThisTurn && (drawnCard == null || !drawnCard.id().equals(card.id()))) {
            throw new UnoRoomException("After drawing you may only play the drawn card.");
        }
        if (!isPlayable(playerId, card)) {
            throw new UnoRoomException("That card cannot be played now.");
        }

        hands.get(playerId).remove(card);
        discardPile.add(card);
        drewThisTurn = false;
        drawnCard = null;
        event("play", names.get(playerId) + " played " + describe(card) + ".");

        if (hands.get(playerId).size() == 1) {
            if (!saidUno.contains(playerId)) {
                unoVulnerable = playerId;
            }
        } else {
            saidUno.remove(playerId);
            if (playerId.equals(unoVulnerable)) {
                unoVulnerable = null;
            }
        }

        if (card.isWild()) {
            colorBeforeWild = currentColor;
            pendingWildPlayer = playerId;
            pendingWildCard = card;
            pendingWildDrawFour = card.rank() == UnoCard.Rank.WILD_DRAW_FOUR;
            wildDrawFourLegal = pendingWildDrawFour && !hadColorMatch(playerId, colorBeforeWild);
            awaitingColor = true;
            if (chosenColor != null && !chosenColor.isBlank()) {
                chooseColor(playerId, chosenColor);
            }
            maybeFinishAfterPlay(playerId, card);
            return;
        }

        currentColor = card.color();
        applyAction(playerId, card);
        maybeFinishAfterPlay(playerId, card);
    }

    public void chooseColor(String playerId, String rawColor) {
        ensurePlaying();
        UnoCard.Color color = UnoCard.Color.parsePlayable(rawColor);
        if (awaitingStartColor) {
            if (!playerId.equals(currentPlayerId())) {
                throw new UnoRoomException("Only the starting player chooses the color.");
            }
            currentColor = color;
            awaitingStartColor = false;
            event("wild", names.get(playerId) + " chose " + color.name().toLowerCase() + ".");
            return;
        }
        if (!awaitingColor || !playerId.equals(pendingWildPlayer)) {
            throw new UnoRoomException("No color choice is waiting.");
        }
        currentColor = color;
        awaitingColor = false;
        event("wild", names.get(playerId) + " chose " + color.name().toLowerCase() + ".");
        UnoCard card = pendingWildCard;
        String actor = pendingWildPlayer;
        pendingWildPlayer = null;
        pendingWildCard = null;
        if (pendingWildDrawFour) {
            pendingDraw = stacking ? pendingDraw + 4 : 4;
            event("plus4", names.get(actor) + " played Wild Draw Four.");
            if (hands.get(actor).isEmpty()) {
                resolveDrawPenalty(nextPlayerId(), pendingDraw);
                pendingDraw = 0;
                pendingWildDrawFour = false;
                finish(actor);
                return;
            }
            advance();
            return;
        }
        pendingWildDrawFour = false;
        if (hands.get(actor).isEmpty()) {
            finish(actor);
            return;
        }
        advance();
    }

    public void draw(String playerId) {
        ensurePlaying();
        ensureTurn(playerId);
        if (awaitingColor || awaitingStartColor) {
            throw new UnoRoomException("Choose a color first.");
        }
        if (pendingWildDrawFour) {
            acceptDrawFour(playerId);
            return;
        }
        if (drewThisTurn) {
            throw new UnoRoomException("You already drew this turn.");
        }
        if (pendingDraw > 0 && stacking) {
            takeCards(playerId, pendingDraw);
            event("draw", names.get(playerId) + " drew " + pendingDraw + " cards.");
            pendingDraw = 0;
            clearTurnFlags();
            advance();
            return;
        }
        UnoCard card = drawOne();
        if (card == null) {
            event("draw", names.get(playerId) + " could not draw. Turn skipped.");
            clearTurnFlags();
            advance();
            return;
        }
        hands.get(playerId).add(card);
        drewThisTurn = true;
        drawnCard = card;
        saidUno.remove(playerId);
        event("draw", names.get(playerId) + " drew a card.");
        if (!isPlayable(playerId, card)) {
            clearTurnFlags();
            advance();
        }
    }

    public void pass(String playerId) {
        ensurePlaying();
        ensureTurn(playerId);
        if (!drewThisTurn) {
            throw new UnoRoomException("Draw a card before passing.");
        }
        event("pass", names.get(playerId) + " kept the drawn card.");
        clearTurnFlags();
        advance();
    }

    public void callUno(String playerId) {
        ensurePlaying();
        List<UnoCard> hand = hands.get(playerId);
        if (hand == null) {
            throw new UnoRoomException("You are not in this game.");
        }
        if (hand.size() > 2) {
            throw new UnoRoomException("Call UNO when you have one or two cards.");
        }
        saidUno.add(playerId);
        if (playerId.equals(unoVulnerable)) {
            unoVulnerable = null;
        }
        event("uno", names.get(playerId) + " called UNO!");
    }

    public void catchUno(String catcherId, String targetId) {
        ensurePlaying();
        if (catcherId.equals(targetId)) {
            throw new UnoRoomException("You cannot catch yourself.");
        }
        if (!hands.containsKey(catcherId) || !hands.containsKey(targetId)) {
            throw new UnoRoomException("That player is not in this game.");
        }
        if (!targetId.equals(unoVulnerable) || saidUno.contains(targetId) || hands.get(targetId).size() != 1) {
            throw new UnoRoomException("That player is not vulnerable.");
        }
        takeCards(targetId, 2);
        unoVulnerable = null;
        saidUno.remove(targetId);
        event("caught", names.get(catcherId) + " caught " + names.get(targetId) + " without UNO. Draw 2.");
    }

    public void acceptDrawFour(String playerId) {
        ensurePlaying();
        if (!pendingWildDrawFour || !playerId.equals(currentPlayerId())) {
            throw new UnoRoomException("No Wild Draw Four to accept.");
        }
        int amount = pendingDraw > 0 ? pendingDraw : 4;
        takeCards(playerId, amount);
        event("plus4", names.get(playerId) + " drew " + amount + " and was skipped.");
        pendingWildDrawFour = false;
        pendingDraw = 0;
        clearTurnFlags();
        advance();
    }

    public void challengeDrawFour(String playerId) {
        ensurePlaying();
        if (!pendingWildDrawFour || !playerId.equals(currentPlayerId())) {
            throw new UnoRoomException("No Wild Draw Four to challenge.");
        }
        String accused = previousPlayerId();
        pendingWildDrawFour = false;
        int stacked = pendingDraw > 0 ? pendingDraw : 4;
        pendingDraw = 0;
        if (!wildDrawFourLegal) {
            takeCards(accused, stacked);
            event("challenge", names.get(playerId) + " challenged successfully. " + names.get(accused) + " draws " + stacked + ".");
            clearTurnFlags();
            return;
        }
        takeCards(playerId, stacked + 2);
        event("challenge", names.get(playerId) + " challenged and lost. Draw " + (stacked + 2) + ".");
        clearTurnFlags();
        advance();
    }

    public void timeout() {
        if (!started || finished) {
            return;
        }
        String playerId = currentPlayerId();
        if (awaitingStartColor) {
            chooseColor(playerId, autoColor(playerId).name());
            return;
        }
        if (awaitingColor && pendingWildPlayer != null) {
            chooseColor(pendingWildPlayer, autoColor(pendingWildPlayer).name());
            return;
        }
        if (pendingWildDrawFour) {
            acceptDrawFour(playerId);
            return;
        }
        if (!drewThisTurn) {
            try {
                draw(playerId);
            } catch (UnoRoomException ignored) {
                clearTurnFlags();
                advance();
                return;
            }
        }
        if (drewThisTurn && playerId.equals(currentPlayerId()) && !finished) {
            pass(playerId);
        }
    }

    public void removePlayer(String playerId) {
        if (!hands.containsKey(playerId)) {
            return;
        }
        List<UnoCard> leftover = hands.remove(playerId);
        names.remove(playerId);
        saidUno.remove(playerId);
        if (playerId.equals(unoVulnerable)) {
            unoVulnerable = null;
        }
        int removedIndex = order.indexOf(playerId);
        order.remove(playerId);
        if (leftover != null) {
            drawPile.addAll(leftover);
            shuffleDrawPile();
        }
        event("leave", "A player left. Their cards were shuffled into the draw pile.");
        if (order.size() < 2) {
            if (order.size() == 1) {
                finish(order.get(0));
            } else {
                finished = true;
            }
            return;
        }
        if (removedIndex < currentIndex) {
            currentIndex--;
        }
        if (currentIndex >= order.size()) {
            currentIndex = 0;
        }
        if (playerId.equals(pendingWildPlayer) || awaitingStartColor && removedIndex == currentIndex) {
            awaitingColor = false;
            awaitingStartColor = false;
            pendingWildPlayer = null;
            pendingWildDrawFour = false;
        }
        pendingWildDrawFour = pendingWildDrawFour && currentPlayerId() != null;
        clearTurnFlags();
    }

    public boolean isPlayable(String playerId, UnoCard card) {
        if (card == null) {
            return false;
        }
        if (stacking && pendingDraw > 0) {
            UnoCard top = topDiscard();
            if (top != null && top.rank() == UnoCard.Rank.DRAW_TWO) {
                return card.rank() == UnoCard.Rank.DRAW_TWO;
            }
            if (top != null && top.rank() == UnoCard.Rank.WILD_DRAW_FOUR) {
                return card.rank() == UnoCard.Rank.WILD_DRAW_FOUR;
            }
        }
        if (card.rank() == UnoCard.Rank.WILD) {
            return true;
        }
        if (card.rank() == UnoCard.Rank.WILD_DRAW_FOUR) {
            return true;
        }
        UnoCard top = topDiscard();
        if (top == null) {
            return true;
        }
        if (card.color() == currentColor) {
            return true;
        }
        if (!top.isWild() && card.rank() == top.rank()) {
            return true;
        }
        return top.isWild() && card.color() == currentColor;
    }

    public Map<String, Object> publicState(String viewerId) {
        Map<String, Object> state = new LinkedHashMap<>();
        state.put("currentColor", currentColor.name());
        state.put("direction", direction);
        state.put("currentPlayerId", started && !finished ? currentPlayerId() : "");
        state.put("drawPileCount", drawPile.size());
        state.put("discardCount", discardPile.size());
        state.put("topDiscard", topDiscard() == null ? null : topDiscard().toMap());
        state.put("awaitingColor", awaitingColor || awaitingStartColor);
        state.put("awaitingStartColor", awaitingStartColor);
        state.put("pendingDrawFour", pendingWildDrawFour);
        state.put("pendingDraw", pendingDraw);
        state.put("stacking", stacking);
        state.put("drewThisTurn", drewThisTurn);
        state.put("unoVulnerable", unoVulnerable == null ? "" : unoVulnerable);
        state.put("seq", seq);
        List<Map<String, Object>> players = new ArrayList<>();
        for (String id : order) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", id);
            row.put("name", names.get(id));
            row.put("cardCount", hands.get(id).size());
            row.put("saidUno", saidUno.contains(id) && hands.get(id).size() == 1);
            row.put("vulnerable", id.equals(unoVulnerable));
            players.add(row);
        }
        state.put("players", players);
        List<Map<String, Object>> hand = new ArrayList<>();
        List<String> playable = new ArrayList<>();
        if (viewerId != null && hands.containsKey(viewerId)) {
            for (UnoCard card : hands.get(viewerId)) {
                hand.add(card.toMap());
                if (started && !finished && viewerId.equals(currentPlayerId()) && isPlayable(viewerId, card)
                        && (!drewThisTurn || (drawnCard != null && drawnCard.id().equals(card.id())))) {
                    playable.add(card.id());
                }
            }
        }
        state.put("hand", hand);
        state.put("playableIds", playable);
        state.put("events", List.copyOf(events));
        state.put("finished", finished);
        state.put("winnerId", winnerId == null ? "" : winnerId);
        state.put("winnerScore", winnerScore);
        return state;
    }

    public Map<String, Object> results() {
        Map<String, Object> results = new LinkedHashMap<>();
        results.put("winnerId", winnerId == null ? "" : winnerId);
        results.put("winnerScore", winnerScore);
        List<Map<String, Object>> rankings = new ArrayList<>();
        List<String> ranked = new ArrayList<>(order);
        ranked.sort((a, b) -> {
            if (a.equals(winnerId)) {
                return -1;
            }
            if (b.equals(winnerId)) {
                return 1;
            }
            return Integer.compare(handPoints(a), handPoints(b));
        });
        int place = 1;
        for (String id : ranked) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("discordId", id);
            row.put("displayName", names.getOrDefault(id, "Player"));
            row.put("cardCount", hands.getOrDefault(id, List.of()).size());
            row.put("handPoints", handPoints(id));
            row.put("score", id.equals(winnerId) ? winnerScore : 0);
            row.put("placement", place++);
            rankings.add(row);
        }
        results.put("rankings", rankings);
        return results;
    }

    public boolean finished() {
        return finished;
    }

    public String winnerId() {
        return winnerId;
    }

    public int winnerScore() {
        return winnerScore;
    }

    public String currentPlayerId() {
        if (order.isEmpty()) {
            return "";
        }
        return order.get(Math.floorMod(currentIndex, order.size()));
    }

    public UnoCard.Color currentColor() {
        return currentColor;
    }

    public int direction() {
        return direction;
    }

    public int drawPileCount() {
        return drawPile.size();
    }

    public UnoCard topDiscard() {
        return discardPile.isEmpty() ? null : discardPile.get(discardPile.size() - 1);
    }

    public List<UnoCard> hand(String playerId) {
        return List.copyOf(hands.getOrDefault(playerId, List.of()));
    }

    public List<String> order() {
        return List.copyOf(order);
    }

    public boolean stacking() {
        return stacking;
    }

    public boolean awaitingColor() {
        return awaitingColor || awaitingStartColor;
    }

    public boolean pendingDrawFour() {
        return pendingWildDrawFour;
    }

    public String unoVulnerable() {
        return unoVulnerable;
    }

    /** Test helper: replace a hand after the deal. */
    public void setHand(String playerId, List<UnoCard> cards) {
        hands.put(playerId, new ArrayList<>(cards));
    }

    /** Test helper: set discard top and current color. */
    public void setDiscard(UnoCard card, UnoCard.Color color) {
        discardPile.clear();
        discardPile.add(card);
        currentColor = color == null ? (card.isWild() ? UnoCard.Color.RED : card.color()) : color;
        awaitingStartColor = false;
        awaitingColor = false;
    }

    public void setDrawPile(List<UnoCard> cards) {
        drawPile.clear();
        drawPile.addAll(cards);
    }

    public void setCurrentPlayer(String playerId) {
        int index = order.indexOf(playerId);
        if (index < 0) {
            throw new UnoRoomException("Unknown player.");
        }
        currentIndex = index;
        clearTurnFlags();
    }

    public void setDirection(int direction) {
        this.direction = direction >= 0 ? 1 : -1;
    }

    List<UnoCard> discardPile() {
        return List.copyOf(discardPile);
    }

    List<UnoCard> drawPileSnapshot() {
        return List.copyOf(drawPile);
    }

    private void flipStartingCard() {
        UnoCard start;
        int guard = 0;
        do {
            start = drawRequired();
            if (start.rank() == UnoCard.Rank.WILD_DRAW_FOUR) {
                drawPile.addLast(start);
                shuffleDrawPile();
            }
            guard++;
        } while (start.rank() == UnoCard.Rank.WILD_DRAW_FOUR && guard < 40);
        discardPile.add(start);
        if (start.isWild()) {
            currentColor = UnoCard.Color.RED;
            awaitingStartColor = true;
            event("start", "Starting card is Wild. " + names.get(currentPlayerId()) + " chooses the color.");
            return;
        }
        currentColor = start.color();
        event("start", "Starting card is " + describe(start) + ".");
        applyStartingAction(start);
    }

    private void applyStartingAction(UnoCard start) {
        String first = currentPlayerId();
        switch (start.rank()) {
            case DRAW_TWO -> {
                takeCards(first, 2);
                event("plus2", names.get(first) + " drew 2 from the starting Draw Two and was skipped.");
                advance();
            }
            case SKIP -> {
                event("skip", names.get(first) + " was skipped by the starting card.");
                advance();
            }
            case REVERSE -> {
                direction = -1;
                currentIndex = 0;
                event("reverse", "Starting Reverse: the dealer goes first and play moves the other way.");
            }
            default -> {
            }
        }
    }

    private void applyAction(String playerId, UnoCard card) {
        switch (card.rank()) {
            case SKIP -> {
                String skipped = nextPlayerId();
                event("skip", names.get(skipped) + " was skipped.");
                advance();
                advance();
            }
            case REVERSE -> {
                if (order.size() == 2) {
                    event("reverse", "Reverse acts as Skip with two players.");
                    advance();
                    advance();
                } else {
                    direction = -direction;
                    event("reverse", "Direction reversed.");
                    advance();
                }
            }
            case DRAW_TWO -> {
                if (stacking) {
                    pendingDraw += 2;
                    event("plus2", names.get(playerId) + " played Draw Two. Pending draw is " + pendingDraw + ".");
                    advance();
                } else {
                    String victim = nextPlayerId();
                    takeCards(victim, 2);
                    event("plus2", names.get(victim) + " drew 2 and was skipped.");
                    advance();
                    advance();
                }
            }
            default -> advance();
        }
    }

    private void maybeFinishAfterPlay(String playerId, UnoCard card) {
        if (!hands.get(playerId).isEmpty()) {
            return;
        }
        if (awaitingColor) {
            return;
        }
        finish(playerId);
    }

    private void finish(String playerId) {
        finished = true;
        winnerId = playerId;
        winnerScore = 0;
        for (String id : order) {
            if (!id.equals(playerId)) {
                winnerScore += handPoints(id);
            }
        }
        event("win", names.getOrDefault(playerId, "Player") + " wins with " + winnerScore + " points.");
    }

    private void advance() {
        if (finished || order.isEmpty()) {
            return;
        }
        currentIndex = Math.floorMod(currentIndex + direction, order.size());
        clearTurnFlags();
        seq++;
    }

    private void clearTurnFlags() {
        drewThisTurn = false;
        drawnCard = null;
    }

    private String nextPlayerId() {
        int next = Math.floorMod(currentIndex + direction, order.size());
        return order.get(next);
    }

    private String previousPlayerId() {
        int prev = Math.floorMod(currentIndex - direction, order.size());
        return order.get(prev);
    }

    private boolean canPlayWildDrawFour(String playerId, UnoCard card) {
        if (card.rank() != UnoCard.Rank.WILD_DRAW_FOUR) {
            return false;
        }
        if (stacking && pendingDraw > 0 && topDiscard() != null
                && topDiscard().rank() == UnoCard.Rank.WILD_DRAW_FOUR) {
            return true;
        }
        return !hadColorMatch(playerId, currentColor);
    }

    private boolean hadColorMatch(String playerId, UnoCard.Color color) {
        for (UnoCard card : hands.getOrDefault(playerId, List.of())) {
            if (!card.isWild() && card.color() == color) {
                return true;
            }
        }
        return false;
    }

    private UnoCard findInHand(String playerId, String cardId) {
        for (UnoCard card : hands.getOrDefault(playerId, List.of())) {
            if (card.id().equals(cardId)) {
                return card;
            }
        }
        throw new UnoRoomException("That card is not in your hand.");
    }

    private void takeCards(String playerId, int count) {
        List<UnoCard> hand = hands.get(playerId);
        if (hand == null) {
            return;
        }
        for (int i = 0; i < count; i++) {
            UnoCard card = drawOne();
            if (card == null) {
                break;
            }
            hand.add(card);
        }
        if (hand.size() != 1) {
            saidUno.remove(playerId);
            if (playerId.equals(unoVulnerable)) {
                unoVulnerable = null;
            }
        }
    }

    private void resolveDrawPenalty(String playerId, int count) {
        takeCards(playerId, count);
    }

    private UnoCard drawOne() {
        if (drawPile.isEmpty()) {
            reshuffleDiscard();
        }
        return drawPile.pollFirst();
    }

    private UnoCard drawRequired() {
        UnoCard card = drawOne();
        if (card == null) {
            throw new UnoRoomException("The deck ran out of cards.");
        }
        return card;
    }

    private void reshuffleDiscard() {
        if (discardPile.size() <= 1) {
            return;
        }
        UnoCard top = discardPile.remove(discardPile.size() - 1);
        List<UnoCard> recycled = new ArrayList<>(discardPile);
        discardPile.clear();
        discardPile.add(top);
        Collections.shuffle(recycled, random);
        drawPile.addAll(recycled);
        event("reshuffle", "Discard pile shuffled into the draw pile.");
    }

    private void shuffleDrawPile() {
        List<UnoCard> cards = new ArrayList<>(drawPile);
        Collections.shuffle(cards, random);
        drawPile.clear();
        drawPile.addAll(cards);
    }

    private int handPoints(String playerId) {
        int total = 0;
        for (UnoCard card : hands.getOrDefault(playerId, List.of())) {
            total += card.points();
        }
        return total;
    }

    private UnoCard.Color autoColor(String playerId) {
        int[] counts = new int[4];
        UnoCard.Color[] colors = {
                UnoCard.Color.RED, UnoCard.Color.YELLOW, UnoCard.Color.GREEN, UnoCard.Color.BLUE
        };
        for (UnoCard card : hands.getOrDefault(playerId, List.of())) {
            if (card.color().isPlayColor()) {
                counts[card.color().ordinal()]++;
            }
        }
        int best = 0;
        for (int i = 1; i < counts.length; i++) {
            if (counts[i] > counts[best]) {
                best = i;
            }
        }
        return colors[best];
    }

    private void event(String kind, String text) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("kind", kind);
        row.put("text", text);
        events.add(row);
        if (events.size() > 16) {
            events.remove(0);
        }
        seq++;
    }

    private static String describe(UnoCard card) {
        if (card.isWild()) {
            return card.rank().label();
        }
        return card.color().name().charAt(0) + card.color().name().substring(1).toLowerCase() + " " + card.rank().label();
    }

    private void ensurePlaying() {
        if (!started) {
            throw new UnoRoomException("The game has not started.");
        }
        if (finished) {
            throw new UnoRoomException("The game is over.");
        }
    }

    private void ensureTurn(String playerId) {
        if (!Objects.equals(playerId, currentPlayerId())) {
            throw new UnoRoomException("It is not your turn.");
        }
        if (unoVulnerable != null && !unoVulnerable.equals(playerId)) {
            // Next player has begun their turn; catch window closes.
            unoVulnerable = null;
        }
    }
}

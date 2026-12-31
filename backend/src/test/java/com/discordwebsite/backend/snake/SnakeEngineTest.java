package com.discordwebsite.backend.snake;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SnakeEngineTest {

    @Test
    void movesForwardEachTick() {
        SnakeEngine engine = startedSolo();
        engine.placeSnake("a", List.of(cell(5, 5), cell(4, 5), cell(3, 5)), SnakeDirection.RIGHT);
        engine.clearFood();
        engine.tickOnce();
        SnakeEngine.Snake snake = engine.snake("a");
        assertEquals(cell(6, 5), snake.head());
        assertEquals(3, snake.length());
        assertEquals(cell(4, 5), snake.body.peekLast());
    }

    @Test
    void inputQueueKeepsTwoTurnsAndAppliesOnePerTick() {
        SnakeEngine engine = startedSolo();
        engine.placeSnake("a", List.of(cell(8, 8), cell(7, 8), cell(6, 8)), SnakeDirection.RIGHT);
        engine.clearFood();
        assertTrue(engine.queueDirection("a", SnakeDirection.UP, 1));
        assertTrue(engine.queueDirection("a", SnakeDirection.LEFT, 2));
        assertFalse(engine.queueDirection("a", SnakeDirection.DOWN, 3));
        engine.tickOnce();
        assertEquals(SnakeDirection.UP, engine.snake("a").direction);
        assertEquals(cell(8, 7), engine.snake("a").head());
        engine.tickOnce();
        assertEquals(SnakeDirection.LEFT, engine.snake("a").direction);
        assertEquals(cell(7, 7), engine.snake("a").head());
    }

    @Test
    void blocksReverseTurns() {
        SnakeEngine engine = startedSolo();
        engine.placeSnake("a", List.of(cell(5, 5), cell(4, 5), cell(3, 5)), SnakeDirection.RIGHT);
        assertFalse(engine.queueDirection("a", SnakeDirection.LEFT, 1));
        engine.tickOnce();
        assertEquals(SnakeDirection.RIGHT, engine.snake("a").direction);
        assertEquals(cell(6, 5), engine.snake("a").head());
    }

    @Test
    void wallCollisionKills() {
        SnakeEngine engine = startedSolo();
        engine.placeSnake("a", List.of(cell(23, 5), cell(22, 5), cell(21, 5)), SnakeDirection.RIGHT);
        engine.clearFood();
        SnakeEngine.TickReport report = engine.tickOnce();
        assertFalse(engine.snake("a").alive);
        assertEquals(SnakeEngine.DeathReason.WALL, engine.snake("a").deathReason);
        assertEquals(1, report.deaths.size());
        assertTrue(engine.finished());
    }

    @Test
    void selfCollisionKills() {
        SnakeEngine engine = startedSolo();
        engine.placeSnake(
                "a",
                List.of(cell(5, 5), cell(5, 6), cell(4, 6), cell(4, 5), cell(4, 4)),
                SnakeDirection.LEFT
        );
        engine.clearFood();
        engine.tickOnce();
        assertFalse(engine.snake("a").alive);
        assertEquals(SnakeEngine.DeathReason.SELF, engine.snake("a").deathReason);
    }

    @Test
    void hittingAnotherBodyKillsAndCreditsTheOwner() {
        SnakeEngine engine = startedPair();
        engine.placeSnake("a", List.of(cell(5, 5), cell(4, 5), cell(3, 5)), SnakeDirection.RIGHT);
        engine.placeSnake("b", List.of(cell(6, 4), cell(6, 5), cell(6, 6)), SnakeDirection.UP);
        engine.clearFood();
        engine.tickOnce();
        assertFalse(engine.snake("a").alive);
        assertTrue(engine.snake("b").alive);
        assertEquals(SnakeEngine.DeathReason.BODY, engine.snake("a").deathReason);
        assertEquals("b", engine.snake("a").killedBy);
        assertEquals(1, engine.snake("b").kills);
        assertTrue(engine.finished());
        assertEquals("b", engine.winnerId());
    }

    @Test
    void headOnCollisionKillsBoth() {
        SnakeEngine engine = startedPair();
        engine.placeSnake("a", List.of(cell(5, 5), cell(4, 5), cell(3, 5)), SnakeDirection.RIGHT);
        engine.placeSnake("b", List.of(cell(7, 5), cell(8, 5), cell(9, 5)), SnakeDirection.LEFT);
        engine.clearFood();
        engine.tickOnce();
        assertFalse(engine.snake("a").alive);
        assertFalse(engine.snake("b").alive);
        assertEquals(SnakeEngine.DeathReason.HEAD_ON, engine.snake("a").deathReason);
        assertEquals(SnakeEngine.DeathReason.HEAD_ON, engine.snake("b").deathReason);
        assertTrue(engine.finished());
        assertTrue(engine.draw());
        assertNull(engine.winnerId());
    }

    @Test
    void eatingFoodGrowsAndScores() {
        SnakeEngine engine = startedSolo();
        engine.setNaturalSpawns(false);
        engine.placeSnake("a", List.of(cell(5, 5), cell(4, 5), cell(3, 5)), SnakeDirection.RIGHT);
        engine.clearFood();
        engine.addFood(6, 5, false);
        engine.tickOnce();
        assertEquals(4, engine.snake("a").length());
        assertEquals(SnakeEngine.FOOD_SCORE, engine.snake("a").score);
        engine.clearFood();
        engine.addFood(7, 5, true);
        engine.tickOnce();
        assertEquals(5, engine.snake("a").length());
        engine.tickOnce();
        engine.tickOnce();
        assertEquals(7, engine.snake("a").length());
        assertEquals(SnakeEngine.FOOD_SCORE + SnakeEngine.BONUS_SCORE, engine.snake("a").score);
    }

    @Test
    void deathTurnsBodyIntoFood() {
        SnakeEngine engine = startedSolo();
        engine.placeSnake("a", List.of(cell(23, 8), cell(22, 8), cell(21, 8)), SnakeDirection.RIGHT);
        engine.clearFood();
        engine.tickOnce();
        assertFalse(engine.snake("a").alive);
        assertTrue(engine.snake("a").body.isEmpty());
        assertFalse(engine.foods().isEmpty());
        assertTrue(engine.foods().stream().anyMatch(food -> food.x == 23 && food.y == 8));
    }

    @Test
    void spawnsAreSafeAndSeparated() {
        SnakeEngine engine = new SnakeEngine(32, 24, SnakeEngine.Mode.LAST_STANDING, new Random(7));
        engine.addPlayer("a", "A");
        engine.addPlayer("b", "B");
        engine.addPlayer("c", "C");
        engine.addPlayer("d", "D");
        engine.start();
        for (SnakeEngine.Snake snake : engine.snakes()) {
            assertTrue(engine.spawnIsSafe(snake.id), snake.id + " spawned unsafely");
            assertEquals(SnakeEngine.START_LENGTH, snake.length());
            assertEquals(SnakeEngine.SPAWN_PROTECT_TICKS, snake.spawnProtect);
        }
    }

    @Test
    void spawnProtectionIgnoresBodyHits() {
        SnakeEngine engine = startedPair();
        engine.placeSnake("a", List.of(cell(5, 5), cell(4, 5), cell(3, 5)), SnakeDirection.RIGHT);
        engine.placeSnake("b", List.of(cell(6, 4), cell(6, 5), cell(6, 6)), SnakeDirection.UP);
        engine.setSpawnProtect("a", 4);
        engine.clearFood();
        engine.tickOnce();
        assertTrue(engine.snake("a").alive);
        assertEquals(cell(6, 5), engine.snake("a").head());
    }

    @Test
    void lastStandingEndsWhenOneSnakeRemains() {
        SnakeEngine engine = startedPair();
        engine.placeSnake("a", List.of(cell(23, 5), cell(22, 5), cell(21, 5)), SnakeDirection.RIGHT);
        engine.placeSnake("b", List.of(cell(5, 10), cell(4, 10), cell(3, 10)), SnakeDirection.RIGHT);
        engine.clearFood();
        engine.tickOnce();
        assertTrue(engine.finished());
        assertEquals("b", engine.winnerId());
        assertFalse(engine.draw());
    }

    @Test
    void timedModeFinishesOnTickLimitByScore() {
        SnakeEngine engine = new SnakeEngine(24, 18, SnakeEngine.Mode.TIMED, new Random(1), 3);
        engine.addPlayer("a", "A");
        engine.addPlayer("b", "B");
        engine.start();
        engine.setNaturalSpawns(false);
        engine.placeSnake("a", List.of(cell(5, 5), cell(4, 5), cell(3, 5)), SnakeDirection.RIGHT);
        engine.placeSnake("b", List.of(cell(10, 10), cell(9, 10), cell(8, 10)), SnakeDirection.RIGHT);
        engine.clearFood();
        engine.addFood(6, 5, false);
        engine.tickOnce();
        engine.tickOnce();
        assertFalse(engine.finished());
        engine.tickOnce();
        assertTrue(engine.finished());
        assertEquals("a", engine.winnerId());
        assertEquals(SnakeEngine.FOOD_SCORE, engine.snake("a").score);
    }

    @Test
    void movingIntoVacatedTailIsSafe() {
        SnakeEngine engine = startedSolo();
        engine.placeSnake(
                "a",
                List.of(cell(5, 5), cell(5, 6), cell(4, 6), cell(4, 5)),
                SnakeDirection.LEFT
        );
        engine.clearFood();
        engine.tickOnce();
        assertTrue(engine.snake("a").alive);
        assertEquals(cell(4, 5), engine.snake("a").head());
    }

    private static SnakeEngine startedSolo() {
        SnakeEngine engine = new SnakeEngine(24, 18, SnakeEngine.Mode.LAST_STANDING, new Random(3));
        engine.addPlayer("a", "A");
        engine.start();
        return engine;
    }

    private static SnakeEngine startedPair() {
        SnakeEngine engine = new SnakeEngine(24, 18, SnakeEngine.Mode.LAST_STANDING, new Random(3));
        engine.addPlayer("a", "A");
        engine.addPlayer("b", "B");
        engine.start();
        return engine;
    }

    private static SnakeCell cell(int x, int y) {
        return new SnakeCell(x, y);
    }
}

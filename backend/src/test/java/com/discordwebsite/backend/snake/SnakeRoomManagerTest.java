package com.discordwebsite.backend.snake;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SnakeRoomManagerTest {

    private final List<String> closed = new ArrayList<>();
    private final List<String> finished = new ArrayList<>();
    private SnakeRoomManager manager;

    @BeforeEach
    void setUp() {
        closed.clear();
        finished.clear();
        manager = new SnakeRoomManager(new SnakeRoomManager.Listener() {
            @Override
            public void roomChanged(String code) {
            }

            @Override
            public void roomClosed(String code, String reason) {
                closed.add(code);
            }

            @Override
            public void matchFinished(SnakeRoomManager.SnakeRoomView view) {
                finished.add(view.code());
            }
        }, new Random(1), 50, 40);
    }

    @Test
    void createJoinAndStartCountdown() {
        SnakeRoomManager.SnakeRoomView created = manager.create(user("a", "A"), false, "LAST_STANDING", "normal", 1_000);
        assertEquals(6, created.code().length());
        assertEquals("waiting", created.status());
        manager.join(created.code(), user("b", "B"), 1_100);
        SnakeRoomManager.SnakeRoomView started = manager.start("a", 1_200);
        assertEquals("countdown", started.status());
        assertEquals(3, started.countdown());
        manager.tick(2_200);
        manager.tick(3_200);
        manager.tick(4_200);
        SnakeRoomManager.SnakeRoomView playing = manager.requireView(created.code());
        assertEquals("playing", playing.status());
        assertEquals(2, playing.players().stream().filter(player -> !Boolean.TRUE.equals(player.get("spectator"))).count());
        assertNotNull(playing.state());
        assertTrue(playing.state().get("snakes") instanceof java.util.List<?> snakes && snakes.size() == 2);
        assertTrue(playing.state().get("feed") instanceof java.util.List<?>);
        assertTrue(playing.state().get("foods") instanceof java.util.List<?>);
    }

    @Test
    void rejectsStartWithOnePlayer() {
        manager.create(user("a", "A"), true, "TIMED", "fast", 1_000);
        SnakeRoomException error = assertThrows(SnakeRoomException.class, () -> manager.start("a", 1_100));
        assertTrue(error.getMessage().contains("two players"));
    }

    @Test
    void lateJoinerSpectatesUntilRematch() {
        SnakeRoomManager.SnakeRoomView created = manager.create(user("a", "A"), false, "LAST_STANDING", "normal", 1_000);
        manager.join(created.code(), user("b", "B"), 1_010);
        manager.start("a", 1_020);
        manager.tick(2_020);
        manager.tick(3_020);
        manager.tick(4_020);
        SnakeRoomManager.SnakeRoomView late = manager.join(created.code(), user("c", "C"), 4_100);
        assertTrue(late.players().stream().anyMatch(player ->
                "c".equals(player.get("discordId")) && Boolean.TRUE.equals(player.get("spectator"))
        ));
    }

    @Test
    void oneRoomPerUser() {
        SnakeRoomManager.SnakeRoomView first = manager.create(user("a", "A"), false, "LAST_STANDING", "normal", 1_000);
        SnakeRoomManager.SnakeRoomView second = manager.create(user("a", "A"), false, "TIMED", "normal", 1_100);
        assertEquals(second.code(), manager.roomOf("a"));
        assertTrue(manager.requireView(first.code()).players().isEmpty());
    }

    @Test
    void emptyRoomsExpire() {
        SnakeRoomManager.SnakeRoomView created = manager.create(user("a", "A"), true, "LAST_STANDING", "normal", 1_000);
        manager.leave("a", 1_100);
        manager.tick(1_120);
        assertEquals(created.code(), manager.requireView(created.code()).code());
        manager.tick(1_150);
        assertTrue(closed.contains(created.code()));
        assertThrows(SnakeRoomException.class, () -> manager.requireView(created.code()));
    }

    @Test
    void quickJoinUsesPublicWaitingRoom() {
        SnakeRoomManager.SnakeRoomView created = manager.create(user("a", "A"), true, "LAST_STANDING", "normal", 1_000);
        SnakeRoomManager.SnakeRoomView joined = manager.quickJoin(user("b", "B"), 1_050);
        assertEquals(created.code(), joined.code());
        assertEquals(2, joined.players().size());
    }

    @Test
    void hostCanRematchAfterFinish() {
        SnakeRoomManager.SnakeRoomView created = manager.create(user("a", "A"), false, "LAST_STANDING", "normal", 1_000);
        manager.join(created.code(), user("b", "B"), 1_010);
        manager.start("a", 1_020);
        manager.tick(2_020);
        manager.tick(3_020);
        manager.tick(4_020);
        manager.leave("b", 4_100);
        manager.tick(4_220);
        assertEquals("finished", manager.requireView(created.code()).status());
        SnakeRoomManager.SnakeRoomView rematch = manager.rematch("a", 4_300);
        assertEquals("waiting", rematch.status());
        assertFalse(finished.isEmpty());
    }

    private static SnakeIdentity user(String id, String name) {
        return new SnakeIdentity(id, name, "");
    }
}

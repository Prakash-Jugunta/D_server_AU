package com.discordwebsite.backend.play;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ConnectFourEngineTest {

    @Test
    void detectsHorizontalWin() {
        ConnectFourEngine engine = new ConnectFourEngine();
        assertTrue(engine.drop(0));
        assertTrue(engine.drop(0));
        assertTrue(engine.drop(1));
        assertTrue(engine.drop(1));
        assertTrue(engine.drop(2));
        assertTrue(engine.drop(2));
        assertTrue(engine.drop(3));

        assertEquals(ConnectFourEngine.RED, engine.getWinner());
        assertTrue(engine.isFinished());
        assertFalse(engine.drop(4));
    }

    @Test
    void rejectsFullColumn() {
        ConnectFourEngine engine = new ConnectFourEngine();
        for (int i = 0; i < 6; i++) {
            assertTrue(engine.drop(0));
        }
        assertFalse(engine.drop(0));
    }
}

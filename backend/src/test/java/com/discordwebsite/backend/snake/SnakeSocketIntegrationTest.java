package com.discordwebsite.backend.snake;

import com.discordwebsite.backend.play.RealtimeTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class SnakeSocketIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private RealtimeTokenService tokens;

    @Test
    void threeClientsCanCreateJoinAndReceiveState() throws Exception {
        Client a = connect("snake-a");
        Client b = connect("snake-b");
        Client c = connect("snake-c");

        a.send("{\"type\":\"create\",\"visibility\":\"private\",\"mode\":\"LAST_STANDING\",\"speed\":\"normal\"}");
        String created = a.awaitContaining("\"code\"", 3);
        String code = extractCode(created);

        b.send("{\"type\":\"join\",\"code\":\"" + code + "\"}");
        c.send("{\"type\":\"join\",\"code\":\"" + code + "\"}");
        b.awaitContaining(code, 3);
        c.awaitContaining(code, 3);

        a.send("{\"type\":\"start\"}");
        a.awaitContaining("countdown", 3);

        boolean playing = a.awaitStatus("playing", 6);
        assertTrue(playing, "match should enter playing after countdown");

        a.send("{not-json");
        assertTrue(a.awaitContaining("Could not read that message.", 3) != null);

        a.close();
        b.close();
        c.close();
    }

    private Client connect(String discordId) throws Exception {
        String token = tokens.encodeForQuery(tokens.issue(discordId));
        Client client = new Client();
        StandardWebSocketClient ws = new StandardWebSocketClient();
        WebSocketSession session = ws.execute(client, null, URI.create("ws://localhost:" + port + "/ws/snake?token=" + token))
                .get(5, TimeUnit.SECONDS);
        client.session = session;
        client.awaitContaining("hello", 3);
        return client;
    }

    private static String extractCode(String payload) {
        int index = payload.indexOf("\"code\":\"");
        if (index < 0) {
            throw new IllegalStateException("No room code in " + payload);
        }
        return payload.substring(index + 8, index + 14);
    }

    private static final class Client extends TextWebSocketHandler {
        private final List<String> messages = new CopyOnWriteArrayList<>();
        private WebSocketSession session;

        @Override
        protected void handleTextMessage(WebSocketSession session, TextMessage message) {
            messages.add(message.getPayload());
        }

        void send(String payload) throws Exception {
            session.sendMessage(new TextMessage(payload));
        }

        String awaitContaining(String needle, int seconds) throws InterruptedException {
            long deadline = System.currentTimeMillis() + seconds * 1000L;
            while (System.currentTimeMillis() < deadline) {
                for (String message : messages) {
                    if (message.contains(needle)) {
                        return message;
                    }
                }
                Thread.sleep(40);
            }
            throw new AssertionError("Did not receive " + needle + " in " + new ArrayList<>(messages));
        }

        boolean awaitStatus(String status, int seconds) throws InterruptedException {
            try {
                awaitContaining("\"status\":\"" + status + "\"", seconds);
                return true;
            } catch (AssertionError error) {
                return false;
            }
        }

        void close() throws Exception {
            if (session != null && session.isOpen()) {
                session.close();
            }
        }
    }
}

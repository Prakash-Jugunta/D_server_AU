package com.discordwebsite.backend.uno;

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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class UnoSocketIntegrationTest {

    private static final Pattern CARD_ID = Pattern.compile("\"id\":\"([RYGBW]-[A-Z0-9_]+-\\d+)\"");

    @LocalServerPort
    private int port;

    @Autowired
    private RealtimeTokenService tokens;

    @Test
    void threeClientsDealPrivateHandsAndRejectBadJson() throws Exception {
        Client a = connect("uno-a");
        Client b = connect("uno-b");
        Client c = connect("uno-c");

        a.send("{\"type\":\"create\",\"visibility\":\"private\",\"stacking\":false}");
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
        String stateA = a.awaitContaining("\"hand\"", 3);
        String stateB = b.awaitContaining("\"hand\"", 3);
        List<String> handA = handIds(stateA);
        List<String> handB = handIds(stateB);
        assertTrue(handA.size() >= 7);
        assertTrue(handB.size() >= 7);
        String handBJson = handJson(stateB);
        for (String id : handA) {
            assertFalse(handBJson.contains(id), "player B must not see A's cards");
        }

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
        WebSocketSession session = ws.execute(client, null, URI.create("ws://localhost:" + port + "/ws/uno?token=" + token))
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

    private static String handJson(String payload) {
        int start = payload.indexOf("\"hand\":");
        if (start < 0) {
            return "";
        }
        int from = payload.indexOf('[', start);
        int to = payload.indexOf(']', from);
        if (from < 0 || to < 0) {
            return "";
        }
        return payload.substring(from, to + 1);
    }

    private static List<String> handIds(String payload) {
        List<String> ids = new ArrayList<>();
        Matcher matcher = CARD_ID.matcher(handJson(payload));
        while (matcher.find()) {
            ids.add(matcher.group(1));
        }
        return ids;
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

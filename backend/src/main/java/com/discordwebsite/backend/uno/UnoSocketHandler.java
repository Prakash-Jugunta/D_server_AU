package com.discordwebsite.backend.uno;

import com.discordwebsite.backend.play.RealtimeTokenService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class UnoSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(UnoSocketHandler.class);
    private static final int MAX_MESSAGE_BYTES = 2048;
    private static final int MAX_MESSAGES_PER_SECOND = 20;

    private final UnoRoomService rooms;
    private final RealtimeTokenService tokens;
    private final ObjectMapper objectMapper;
    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();
    private final Map<String, String> sessionUsers = new ConcurrentHashMap<>();
    private final Map<String, String> userSessions = new ConcurrentHashMap<>();
    private final Map<String, Set<String>> roomSessions = new ConcurrentHashMap<>();
    private final Map<String, String> sessionRooms = new ConcurrentHashMap<>();
    private final Map<String, RateWindow> rates = new ConcurrentHashMap<>();

    public UnoSocketHandler(
            UnoRoomService rooms,
            RealtimeTokenService tokens,
            ObjectMapper objectMapper
    ) {
        this.rooms = rooms;
        this.tokens = tokens;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        session.setTextMessageSizeLimit(MAX_MESSAGE_BYTES);
        WebSocketSession safe = new ConcurrentWebSocketSessionDecorator(session, 4000, 256 * 1024);
        sessions.put(session.getId(), safe);
        String discordId = authenticate(session);
        if (discordId == null) {
            send(safe, Map.of("type", "error", "message", "Invalid realtime token."));
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Invalid realtime token"));
            return;
        }
        String previous = userSessions.put(discordId, session.getId());
        if (previous != null && !previous.equals(session.getId())) {
            WebSocketSession old = sessions.get(previous);
            if (old != null && old.isOpen()) {
                try {
                    old.close(CloseStatus.NORMAL.withReason("Replaced by a new connection"));
                } catch (IOException ignored) {
                    // The new socket still proceeds.
                }
            }
        }
        sessionUsers.put(session.getId(), discordId);
        send(safe, Map.of("type", "hello", "discordId", discordId));
        String existing = rooms.roomOf(discordId);
        if (existing != null) {
            bind(session.getId(), existing);
            rooms.join(existing, discordId);
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        WebSocketSession safe = sessions.getOrDefault(session.getId(), session);
        String discordId = sessionUsers.get(session.getId());
        if (discordId == null) {
            sendQuiet(safe, Map.of("type", "error", "message", "Not authenticated."));
            return;
        }
        if (message.getPayloadLength() > MAX_MESSAGE_BYTES) {
            sendQuiet(safe, Map.of("type", "error", "message", "Message is too large."));
            return;
        }
        if (!allow(session.getId())) {
            sendQuiet(safe, Map.of("type", "error", "message", "Slow down."));
            return;
        }

        JsonNode body;
        try {
            body = objectMapper.readTree(message.getPayload());
        } catch (Exception error) {
            sendQuiet(safe, Map.of("type", "error", "message", "Could not read that message."));
            return;
        }

        String type = body.path("type").asText("");
        try {
            rooms.heard(discordId);
            switch (type) {
                case "create" -> {
                    UnoRoomManager.UnoRoomView view = rooms.create(
                            discordId,
                            !"private".equalsIgnoreCase(body.path("visibility").asText("public")),
                            body.path("stacking").asBoolean(false)
                    );
                    bind(session.getId(), view.code());
                    send(safe, roomPayload(view));
                }
                case "join" -> {
                    UnoRoomManager.UnoRoomView view = rooms.join(body.path("code").asText(""), discordId);
                    bind(session.getId(), view.code());
                    send(safe, roomPayload(view));
                }
                case "quick_join" -> {
                    UnoRoomManager.UnoRoomView view = rooms.quickJoin(discordId);
                    bind(session.getId(), view.code());
                    send(safe, roomPayload(view));
                }
                case "list" -> send(safe, Map.of("type", "rooms", "rooms", rooms.listPublic()));
                case "ready" -> rooms.setReady(discordId, body.path("ready").asBoolean(true));
                case "settings" -> rooms.settings(discordId, body.path("stacking").asBoolean(false));
                case "start" -> rooms.start(discordId);
                case "play" -> rooms.play(
                        discordId,
                        body.path("cardId").asText(""),
                        body.path("color").isMissingNode() || body.path("color").isNull() ? null : body.path("color").asText()
                );
                case "color" -> rooms.chooseColor(discordId, body.path("color").asText(""));
                case "draw" -> rooms.draw(discordId);
                case "pass" -> rooms.pass(discordId);
                case "uno" -> rooms.callUno(discordId);
                case "catch" -> rooms.catchUno(discordId, body.path("targetId").asText(""));
                case "accept_wd4" -> rooms.acceptDrawFour(discordId);
                case "challenge_wd4" -> rooms.challengeDrawFour(discordId);
                case "rematch" -> rooms.rematch(discordId);
                case "leave" -> {
                    unbind(session.getId());
                    rooms.leave(discordId);
                }
                case "ping" -> send(safe, Map.of("type", "pong"));
                default -> send(safe, Map.of("type", "error", "message", "Unknown message type."));
            }
        } catch (UnoRoomException error) {
            sendQuiet(safe, Map.of("type", "error", "message", error.getMessage()));
        } catch (RuntimeException error) {
            log.debug("UNO socket action failed", error);
            sendQuiet(safe, Map.of("type", "error", "message", "Unable to process that action."));
        } catch (IOException error) {
            log.debug("Failed to reply on UNO socket", error);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String discordId = sessionUsers.remove(session.getId());
        sessions.remove(session.getId());
        rates.remove(session.getId());
        unbind(session.getId());
        if (discordId != null) {
            userSessions.remove(discordId, session.getId());
            if (!userSessions.containsKey(discordId)) {
                rooms.disconnect(discordId);
            }
        }
    }

    public void broadcastRoom(String code) {
        Set<String> ids = roomSessions.getOrDefault(code, Set.of());
        for (String sessionId : ids) {
            WebSocketSession session = sessions.get(sessionId);
            String discordId = sessionUsers.get(sessionId);
            if (session == null || discordId == null) {
                continue;
            }
            try {
                UnoRoomManager.UnoRoomView view = rooms.view(code, discordId);
                sendQuiet(session, roomPayload(view));
                if ("finished".equals(view.status()) && view.results() != null) {
                    sendQuiet(session, Map.of(
                            "type", "results",
                            "room", view.code(),
                            "results", view.results()
                    ));
                }
            } catch (RuntimeException ignored) {
                // Room may have expired between tick and broadcast.
            }
        }
    }

    public void roomClosed(String code, String reason) {
        Set<String> ids = roomSessions.remove(code);
        if (ids == null) {
            return;
        }
        Map<String, Object> payload = Map.of("type", "room_closed", "message", reason == null ? "Room closed." : reason);
        for (String sessionId : ids) {
            WebSocketSession session = sessions.get(sessionId);
            if (session != null) {
                sendQuiet(session, payload);
            }
        }
    }

    private Map<String, Object> roomPayload(UnoRoomManager.UnoRoomView view) {
        Map<String, Object> room = new LinkedHashMap<>();
        room.put("code", view.code());
        room.put("status", view.status());
        room.put("hostId", view.hostId());
        room.put("publicRoom", view.publicRoom());
        room.put("stacking", view.stacking());
        room.put("countdown", view.countdown());
        room.put("turnEndsAt", view.turnEndsAt());
        room.put("players", view.players());
        if (view.state() != null) {
            room.put("state", view.state());
        }
        if (view.results() != null) {
            room.put("results", view.results());
        }
        String type = "playing".equals(view.status()) || "countdown".equals(view.status()) ? "state" : "room";
        return Map.of("type", type, "room", room);
    }

    private void bind(String sessionId, String code) {
        unbind(sessionId);
        roomSessions.computeIfAbsent(code, key -> ConcurrentHashMap.newKeySet()).add(sessionId);
        sessionRooms.put(sessionId, code);
    }

    private void unbind(String sessionId) {
        String previous = sessionRooms.remove(sessionId);
        if (previous != null) {
            Set<String> set = roomSessions.get(previous);
            if (set != null) {
                set.remove(sessionId);
            }
        }
    }

    private boolean allow(String sessionId) {
        long now = System.currentTimeMillis();
        RateWindow window = rates.computeIfAbsent(sessionId, key -> new RateWindow(now));
        synchronized (window) {
            if (now - window.startedAt >= 1000) {
                window.startedAt = now;
                window.count.set(0);
            }
            return window.count.incrementAndGet() <= MAX_MESSAGES_PER_SECOND;
        }
    }

    private String authenticate(WebSocketSession session) {
        URI uri = session.getUri();
        if (uri == null || uri.getQuery() == null) {
            return null;
        }
        for (String pair : uri.getQuery().split("&")) {
            String[] parts = pair.split("=", 2);
            if (parts.length == 2 && "token".equals(parts[0])) {
                String raw = tokens.decodeFromQuery(URLDecoder.decode(parts[1], StandardCharsets.UTF_8));
                return tokens.verify(raw);
            }
        }
        return null;
    }

    private void send(WebSocketSession session, Object payload) throws IOException {
        if (session.isOpen()) {
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(payload)));
        }
    }

    private void sendQuiet(WebSocketSession session, Object payload) {
        try {
            send(session, payload);
        } catch (Exception error) {
            log.debug("Failed to send UNO payload", error);
        }
    }

    private static final class RateWindow {
        long startedAt;
        final AtomicInteger count = new AtomicInteger();

        RateWindow(long startedAt) {
            this.startedAt = startedAt;
        }
    }
}

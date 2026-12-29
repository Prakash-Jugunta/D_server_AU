package com.discordwebsite.backend.play;

import com.discordwebsite.backend.user.LobbyUser;
import com.discordwebsite.backend.user.UserDirectoryService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.net.URI;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ConnectFourSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(ConnectFourSocketHandler.class);

    private final GameRoomService rooms;
    private final RealtimeTokenService tokens;
    private final UserDirectoryService users;
    private final ObjectMapper objectMapper;
    private final Map<String, Set<WebSocketSession>> roomSessions = new ConcurrentHashMap<>();
    private final Map<String, String> sessionRooms = new ConcurrentHashMap<>();
    private final Map<String, String> sessionUsers = new ConcurrentHashMap<>();

    public ConnectFourSocketHandler(
            GameRoomService rooms,
            RealtimeTokenService tokens,
            UserDirectoryService users,
            ObjectMapper objectMapper
    ) {
        this.rooms = rooms;
        this.tokens = tokens;
        this.users = users;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String discordId = authenticate(session);
        if (discordId == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Invalid realtime token"));
            return;
        }
        sessionUsers.put(session.getId(), discordId);
        send(session, Map.of("type", "hello", "discordId", discordId));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String discordId = sessionUsers.get(session.getId());
        if (discordId == null) {
            send(session, Map.of("type", "error", "message", "Not authenticated."));
            return;
        }

        JsonNode body = objectMapper.readTree(message.getPayload());
        String type = body.path("type").asText("");

        try {
            switch (type) {
                case "join" -> handleJoin(session, discordId, body.path("code").asText(""));
                case "move" -> handleMove(session, discordId, body.path("column").asInt(-1));
                case "rematch" -> handleRematch(session, discordId);
                default -> send(session, Map.of("type", "error", "message", "Unknown message type."));
            }
        } catch (RuntimeException error) {
            send(session, Map.of(
                    "type", "error",
                    "message", error.getMessage() == null ? "Unable to process that action." : error.getMessage()
            ));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String roomCode = sessionRooms.remove(session.getId());
        sessionUsers.remove(session.getId());
        if (roomCode != null) {
            Set<WebSocketSession> sessions = roomSessions.get(roomCode);
            if (sessions != null) {
                sessions.remove(session);
            }
        }
    }

    public void broadcast(String roomCode) {
        GameRoom room;
        try {
            room = rooms.require(roomCode);
        } catch (RuntimeException error) {
            return;
        }
        Map<String, Object> payload = Map.of(
                "type", "state",
                "room", rooms.snapshot(room)
        );
        Set<WebSocketSession> sessions = roomSessions.getOrDefault(roomCode, Set.of());
        for (WebSocketSession session : sessions) {
            try {
                send(session, payload);
            } catch (IOException error) {
                log.debug("Failed to broadcast game state", error);
            }
        }
    }

    private void handleJoin(WebSocketSession session, String discordId, String code) throws IOException {
        LobbyUser user = users.find(discordId).orElse(null);
        String displayName = user == null ? "Player" : user.displayName();
        String avatarUrl = user == null ? null : user.getAvatarUrl();
        var identity = new com.discordwebsite.backend.auth.DiscordIdentity(
                discordId, displayName, displayName, avatarUrl, null
        );
        GameRoom room = rooms.join(code, identity);
        bind(session, room.getCode());
        broadcast(room.getCode());
    }

    private void handleMove(WebSocketSession session, String discordId, int column) throws IOException {
        String code = sessionRooms.get(session.getId());
        if (code == null) {
            send(session, Map.of("type", "error", "message", "Join a room first."));
            return;
        }
        boolean moved = rooms.move(code, discordId, column);
        if (!moved) {
            send(session, Map.of("type", "error", "message", "That move is not allowed."));
            return;
        }
        broadcast(code);
    }

    private void handleRematch(WebSocketSession session, String discordId) {
        String code = sessionRooms.get(session.getId());
        if (code == null) {
            return;
        }
        rooms.rematch(code, discordId);
        broadcast(code);
    }

    private void bind(WebSocketSession session, String roomCode) {
        String previous = sessionRooms.put(session.getId(), roomCode);
        if (previous != null && !previous.equals(roomCode)) {
            Set<WebSocketSession> old = roomSessions.get(previous);
            if (old != null) {
                old.remove(session);
            }
        }
        roomSessions.computeIfAbsent(roomCode, key -> ConcurrentHashMap.newKeySet()).add(session);
    }

    private String authenticate(WebSocketSession session) {
        URI uri = session.getUri();
        if (uri == null || uri.getQuery() == null) {
            return null;
        }
        for (String pair : uri.getQuery().split("&")) {
            String[] parts = pair.split("=", 2);
            if (parts.length == 2 && "token".equals(parts[0])) {
                String raw = tokens.decodeFromQuery(java.net.URLDecoder.decode(parts[1], java.nio.charset.StandardCharsets.UTF_8));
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
}

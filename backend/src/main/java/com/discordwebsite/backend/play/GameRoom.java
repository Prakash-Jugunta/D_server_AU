package com.discordwebsite.backend.play;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class GameRoom {

    private final String code;
    private final Instant createdAt;
    private final ConnectFourEngine engine = new ConnectFourEngine();
    private GamePlayer host;
    private GamePlayer guest;
    private String status = "waiting";
    private boolean resultRecorded;

    public GameRoom(String code, GamePlayer host) {
        this.code = code;
        this.host = host;
        this.createdAt = Instant.now();
    }

    public synchronized boolean join(GamePlayer player) {
        if (host.discordId().equals(player.discordId())) {
            return true;
        }
        if (guest != null) {
            return guest.discordId().equals(player.discordId());
        }
        guest = player;
        status = "playing";
        return true;
    }

    public synchronized boolean drop(String discordId, int column) {
        if (!"playing".equals(status) || engine.isFinished()) {
            return false;
        }
        GamePlayer current = engine.getCurrentPlayer() == ConnectFourEngine.RED ? host : guest;
        if (current == null || !current.discordId().equals(discordId)) {
            return false;
        }
        boolean moved = engine.drop(column);
        if (moved && engine.isFinished()) {
            status = "finished";
        }
        return moved;
    }

    public synchronized void rematch() {
        if (guest == null) {
            return;
        }
        engine.reset();
        status = "playing";
        resultRecorded = false;
    }

    public synchronized boolean markResultRecorded() {
        if (resultRecorded || !engine.isFinished()) {
            return false;
        }
        resultRecorded = true;
        return true;
    }

    public String getCode() {
        return code;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public synchronized GamePlayer getHost() {
        return host;
    }

    public synchronized GamePlayer getGuest() {
        return guest;
    }

    public synchronized String getStatus() {
        return status;
    }

    public synchronized ConnectFourEngine getEngine() {
        return engine;
    }

    public synchronized List<GamePlayer> players() {
        List<GamePlayer> players = new ArrayList<>();
        players.add(host);
        if (guest != null) {
            players.add(guest);
        }
        return players;
    }

    public synchronized boolean contains(String discordId) {
        return host.discordId().equals(discordId)
                || (guest != null && guest.discordId().equals(discordId));
    }
}

package com.discordwebsite.backend.uno;

import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class UnoRoomService implements UnoRoomManager.Listener {

    private final UnoRoomManager manager;
    private final UnoResultRecorder recorder;
    private final UnoSocketHandler sockets;

    public UnoRoomService(
            UnoResultRecorder recorder,
            @Lazy UnoSocketHandler sockets
    ) {
        this.recorder = recorder;
        this.sockets = sockets;
        this.manager = new UnoRoomManager(this);
    }

    public UnoIdentity identity(String discordId) {
        return recorder.identityFor(discordId);
    }

    public UnoRoomManager.UnoRoomView create(String discordId, boolean publicRoom, boolean stacking) {
        return manager.create(identity(discordId), publicRoom, stacking, System.currentTimeMillis());
    }

    public UnoRoomManager.UnoRoomView join(String code, String discordId) {
        return manager.join(code, identity(discordId), System.currentTimeMillis());
    }

    public UnoRoomManager.UnoRoomView quickJoin(String discordId) {
        return manager.quickJoin(identity(discordId), System.currentTimeMillis());
    }

    public void leave(String discordId) {
        manager.leave(discordId, System.currentTimeMillis());
    }

    public void disconnect(String discordId) {
        manager.disconnect(discordId, System.currentTimeMillis());
    }

    public UnoRoomManager.UnoRoomView setReady(String discordId, boolean ready) {
        return manager.setReady(discordId, ready, System.currentTimeMillis());
    }

    public UnoRoomManager.UnoRoomView settings(String discordId, boolean stacking) {
        return manager.settings(discordId, stacking, System.currentTimeMillis());
    }

    public UnoRoomManager.UnoRoomView start(String discordId) {
        return manager.start(discordId, System.currentTimeMillis());
    }

    public void play(String discordId, String cardId, String color) {
        manager.play(discordId, cardId, color, System.currentTimeMillis());
    }

    public void chooseColor(String discordId, String color) {
        manager.chooseColor(discordId, color, System.currentTimeMillis());
    }

    public void draw(String discordId) {
        manager.draw(discordId, System.currentTimeMillis());
    }

    public void pass(String discordId) {
        manager.pass(discordId, System.currentTimeMillis());
    }

    public void callUno(String discordId) {
        manager.callUno(discordId, System.currentTimeMillis());
    }

    public void catchUno(String discordId, String targetId) {
        manager.catchUno(discordId, targetId, System.currentTimeMillis());
    }

    public void acceptDrawFour(String discordId) {
        manager.acceptDrawFour(discordId, System.currentTimeMillis());
    }

    public void challengeDrawFour(String discordId) {
        manager.challengeDrawFour(discordId, System.currentTimeMillis());
    }

    public void heard(String discordId) {
        manager.heard(discordId, System.currentTimeMillis());
    }

    public UnoRoomManager.UnoRoomView rematch(String discordId) {
        return manager.rematch(discordId, System.currentTimeMillis());
    }

    public UnoRoomManager.UnoRoomView view(String code, String viewerId) {
        return manager.viewFor(code, viewerId);
    }

    public String roomOf(String discordId) {
        return manager.roomOf(discordId);
    }

    public List<Map<String, Object>> listPublic() {
        return manager.listPublic();
    }

    public List<Map<String, Object>> listAll() {
        return manager.listAll();
    }

    public int roomCount() {
        return manager.roomCount();
    }

    public void close(String code) {
        manager.close(code, "An admin closed this room.");
    }

    @Scheduled(fixedDelay = 200)
    public void tick() {
        manager.tick(System.currentTimeMillis());
    }

    @Override
    public void roomChanged(String code) {
        sockets.broadcastRoom(code);
    }

    @Override
    public void roomClosed(String code, String reason) {
        sockets.roomClosed(code, reason);
    }

    @Override
    public void matchFinished(String code) {
        try {
            recorder.record(manager.viewFor(code, ""));
        } catch (RuntimeException ignored) {
            // Persistence is best-effort if the room vanished.
        }
        sockets.broadcastRoom(code);
    }
}

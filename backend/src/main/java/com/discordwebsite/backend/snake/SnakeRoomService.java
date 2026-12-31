package com.discordwebsite.backend.snake;

import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class SnakeRoomService implements SnakeRoomManager.Listener {

    private final SnakeRoomManager manager;
    private final SnakeResultRecorder recorder;
    private final SnakeSocketHandler sockets;

    public SnakeRoomService(
            SnakeResultRecorder recorder,
            @Lazy SnakeSocketHandler sockets
    ) {
        this.recorder = recorder;
        this.sockets = sockets;
        this.manager = new SnakeRoomManager(this);
    }

    public SnakeIdentity identity(String discordId) {
        return recorder.identityFor(discordId);
    }

    public SnakeRoomManager.SnakeRoomView create(String discordId, boolean publicRoom, String mode, String speed) {
        return manager.create(identity(discordId), publicRoom, mode, speed, System.currentTimeMillis());
    }

    public SnakeRoomManager.SnakeRoomView join(String code, String discordId) {
        return manager.join(code, identity(discordId), System.currentTimeMillis());
    }

    public SnakeRoomManager.SnakeRoomView quickJoin(String discordId) {
        return manager.quickJoin(identity(discordId), System.currentTimeMillis());
    }

    public void leave(String discordId) {
        manager.leave(discordId, System.currentTimeMillis());
    }

    public void disconnect(String discordId) {
        manager.disconnect(discordId, System.currentTimeMillis());
    }

    public SnakeRoomManager.SnakeRoomView setReady(String discordId, boolean ready) {
        return manager.setReady(discordId, ready, System.currentTimeMillis());
    }

    public SnakeRoomManager.SnakeRoomView settings(String discordId, String mode, String speed) {
        return manager.settings(discordId, mode, speed, System.currentTimeMillis());
    }

    public SnakeRoomManager.SnakeRoomView start(String discordId) {
        return manager.start(discordId, System.currentTimeMillis());
    }

    public void direction(String discordId, String dir, int seq) {
        manager.direction(discordId, dir, seq, System.currentTimeMillis());
    }

    public void heard(String discordId) {
        manager.heard(discordId, System.currentTimeMillis());
    }

    public SnakeRoomManager.SnakeRoomView rematch(String discordId) {
        return manager.rematch(discordId, System.currentTimeMillis());
    }

    public SnakeRoomManager.SnakeRoomView view(String code) {
        return manager.requireView(code);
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

    @Scheduled(fixedDelay = 40)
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
    public void matchFinished(SnakeRoomManager.SnakeRoomView finished) {
        recorder.record(finished);
        sockets.broadcastRoom(finished.code());
    }
}

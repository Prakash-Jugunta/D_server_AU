package com.discordwebsite.backend.user;

import com.discordwebsite.backend.auth.DiscordIdentity;
import com.discordwebsite.backend.config.DatabaseAvailability;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Service
public class UserDirectoryService {

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<LobbyUserRepository> users;

    public UserDirectoryService(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<LobbyUserRepository> users
    ) {
        this.databaseAvailability = databaseAvailability;
        this.users = users;
    }

    @Transactional
    public void remember(DiscordIdentity identity) {
        if (!databaseAvailability.isEnabled() || identity.id() == null) {
            return;
        }
        LobbyUserRepository repository = users.getIfAvailable();
        if (repository == null) {
            return;
        }

        Instant now = Instant.now();
        LobbyUser user = repository.findById(identity.id()).orElseGet(() ->
                new LobbyUser(
                        identity.id(),
                        safe(identity.username(), "player"),
                        identity.globalName(),
                        identity.avatarUrl(),
                        now
                )
        );
        user.touch(
                safe(identity.username(), user.getUsername()),
                identity.globalName(),
                identity.avatarUrl(),
                now
        );
        repository.save(user);
    }

    public Optional<LobbyUser> find(String discordId) {
        LobbyUserRepository repository = users.getIfAvailable();
        if (!databaseAvailability.isEnabled() || repository == null || discordId == null) {
            return Optional.empty();
        }
        return repository.findById(discordId);
    }

    private static String safe(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}

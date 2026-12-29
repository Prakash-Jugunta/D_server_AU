package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.config.DatabaseAvailability;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.Map;

@RestController
public class HealthController {

    private final DatabaseAvailability databaseAvailability;
    private final ObjectProvider<DataSource> dataSource;
    private final boolean idLoginEnabled;

    public HealthController(
            DatabaseAvailability databaseAvailability,
            ObjectProvider<DataSource> dataSource,
            @Value("${app.id-login-enabled:false}") boolean idLoginEnabled
    ) {
        this.databaseAvailability = databaseAvailability;
        this.dataSource = dataSource;
        this.idLoginEnabled = idLoginEnabled;
    }

    @GetMapping("/api/health")
    public Map<String, Object> health() {
        boolean configured = databaseAvailability.isEnabled();
        boolean reachable = false;
        String databaseMessage = configured
                ? "Database is configured."
                : "DATABASE_URL is not set. Discord login and server stats still work; community features stay paused.";

        DataSource source = dataSource.getIfAvailable();
        if (configured && source != null) {
            try (Connection connection = source.getConnection()) {
                reachable = connection.isValid(2);
                databaseMessage = reachable
                        ? "Database is reachable."
                        : "Database is configured but did not respond.";
            } catch (Exception error) {
                databaseMessage = "Database is configured but unreachable.";
            }
        }

        return Map.of(
                "status", "ok",
                "databaseConfigured", configured,
                "databaseReachable", reachable,
                "idLoginEnabled", idLoginEnabled,
                "message", databaseMessage
        );
    }

    @GetMapping("/api/csrf")
    public Map<String, String> csrf() {
        return Map.of("status", "ok");
    }
}

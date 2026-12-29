package com.discordwebsite.backend.config;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import javax.sql.DataSource;

@Component
public class DatabaseAvailability {

    private final boolean enabled;

    public DatabaseAvailability(
            @Value("${app.database.enabled:false}") boolean enabled,
            ObjectProvider<DataSource> dataSource
    ) {
        this.enabled = enabled || dataSource.getIfAvailable() != null;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void require() {
        if (!enabled) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "The community database is not configured yet. Set DATABASE_URL on the backend and restart."
            );
        }
    }
}

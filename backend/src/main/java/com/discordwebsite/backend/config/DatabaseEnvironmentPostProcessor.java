package com.discordwebsite.backend.config;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Boots the app even when DATABASE_URL is missing, and converts Render-style
 * postgres:// URLs into JDBC properties when it is present.
 */
public class DatabaseEnvironmentPostProcessor implements EnvironmentPostProcessor {

    static final String PROPERTY_SOURCE = "lobbyDatabase";

    @Override
    public void postProcessEnvironment(
            ConfigurableEnvironment environment,
            SpringApplication application
    ) {
        if (environment.getPropertySources().contains(PROPERTY_SOURCE)) {
            return;
        }

        Map<String, Object> props = new HashMap<>();

        String activeProfiles = String.join(",",
                environment.getProperty("spring.profiles.active", ""),
                environment.getProperty("SPRING_PROFILES_ACTIVE", "")
        );
        boolean localOrTest = activeProfiles.contains("local")
                || activeProfiles.contains("test")
                || activeProfiles.contains("dev");
        String configuredUrl = firstNonBlank(
                environment.getProperty("SPRING_DATASOURCE_URL"),
                environment.getProperty("spring.datasource.url")
        );
        String databaseUrl = firstNonBlank(
                environment.getProperty("DATABASE_URL"),
                environment.getProperty("database.url")
        );

        if (localOrTest && isBlank(databaseUrl) && isH2(configuredUrl)) {
            props.put("app.database.enabled", "true");
            environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE, props));
            return;
        }

        if (!isBlank(databaseUrl)) {
            applyDatabaseUrl(databaseUrl, props);
            props.put("app.database.enabled", "true");
            environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE, props));
            return;
        }

        if (!isBlank(configuredUrl) && !configuredUrl.contains("${")) {
            props.put("app.database.enabled", "true");
            environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE, props));
            return;
        }

        props.put("app.database.enabled", "false");
        props.put(
                "spring.autoconfigure.exclude",
                String.join(",",
                        "org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration",
                        "org.springframework.boot.jdbc.autoconfigure.DataSourceTransactionManagerAutoConfiguration",
                        "org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration",
                        "org.springframework.boot.data.jpa.autoconfigure.JpaRepositoriesAutoConfiguration",
                        "org.springframework.boot.flyway.autoconfigure.FlywayAutoConfiguration",
                        "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration",
                        "org.springframework.boot.autoconfigure.jdbc.DataSourceTransactionManagerAutoConfiguration",
                        "org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration",
                        "org.springframework.boot.autoconfigure.data.jpa.JpaRepositoriesAutoConfiguration",
                        "org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration"
                )
        );
        environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE, props));
    }

    private static void applyDatabaseUrl(String databaseUrl, Map<String, Object> props) {
        String trimmed = databaseUrl.trim();

        if (trimmed.startsWith("jdbc:")) {
            props.put("spring.datasource.url", trimmed);
            return;
        }

        String normalized = trimmed
                .replaceFirst("^postgres://", "postgresql://")
                .replaceFirst("^postgresql://", "postgresql://");

        URI uri = URI.create(normalized);
        String userInfo = uri.getUserInfo();
        String username = "";
        String password = "";

        if (userInfo != null) {
            String[] parts = userInfo.split(":", 2);
            username = urlDecode(parts[0]);
            if (parts.length > 1) {
                password = urlDecode(parts[1]);
            }
        }

        String host = uri.getHost();
        int port = uri.getPort() > 0 ? uri.getPort() : 5432;
        String database = uri.getPath() == null ? "" : uri.getPath().replaceFirst("^/", "");
        String query = uri.getQuery();

        StringBuilder jdbc = new StringBuilder("jdbc:postgresql://")
                .append(host)
                .append(":")
                .append(port)
                .append("/")
                .append(database);

        boolean localHost = "localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host);
        if (query != null && !query.isBlank()) {
            jdbc.append("?").append(query);
        } else if (!localHost) {
            jdbc.append("?sslmode=require");
        }

        props.put("spring.datasource.url", jdbc.toString());
        props.put("spring.datasource.username", username);
        props.put("spring.datasource.password", password);
        props.put("spring.datasource.driver-class-name", "org.postgresql.Driver");
    }

    private static boolean isH2(String url) {
        return url != null && url.startsWith("jdbc:h2:");
    }

    private static String firstNonBlank(String... values) {
        if (values == null) {
            return null;
        }
        for (String value : values) {
            if (!isBlank(value) && !value.contains("${")) {
                return value;
            }
        }
        return null;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static String urlDecode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }
}

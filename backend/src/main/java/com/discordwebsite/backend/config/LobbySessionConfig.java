package com.discordwebsite.backend.config;

import java.util.List;
import java.util.regex.Pattern;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.session.jdbc.config.annotation.web.http.EnableJdbcHttpSession;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

@Configuration(proxyBeanMethods = false)
@Profile("!dev & !local & !test")
@ConditionalOnProperty(name = "app.database.enabled", havingValue = "true")
@EnableJdbcHttpSession
public class LobbySessionConfig {
    // Spring Session uses UUID session ids: letters, digits and hyphens.
    private static final Pattern VALID_SESSION_ID = Pattern.compile("[A-Za-z0-9-]{1,64}");

    @Bean
    CookieSerializer sessionCookieSerializer() {
        DefaultCookieSerializer cookie = new DefaultCookieSerializer() {
            @Override
            public List<String> readCookieValues(HttpServletRequest request) {
                // Ignore decoded cookies that are not valid session ids.
                // Postgres rejects null characters, which would otherwise crash login.
                // With no valid id, Spring creates a fresh session when one is needed.
                return super.readCookieValues(request).stream()
                        .filter(value -> VALID_SESSION_ID.matcher(value).matches())
                        .toList();
            }
        };
        cookie.setCookieName("JSESSIONID");
        cookie.setCookiePath("/");
        cookie.setUseSecureCookie(true);
        cookie.setUseHttpOnlyCookie(true);
        cookie.setSameSite("Lax");
        return cookie;
    }
}

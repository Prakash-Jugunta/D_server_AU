package com.discordwebsite.backend.play;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RealtimeTokenService {

    private final byte[] secret;

    public RealtimeTokenService(
            @Value("${app.realtime-token-secret:}") String configuredSecret,
            @Value("${spring.security.oauth2.client.registration.discord.client-secret}") String clientSecret
    ) {
        String secretValue = configuredSecret == null || configuredSecret.isBlank()
                ? clientSecret
                : configuredSecret;
        this.secret = secretValue.getBytes(StandardCharsets.UTF_8);
    }

    public String issue(String discordId) {
        long expiresAt = Instant.now().plusSeconds(60 * 30).getEpochSecond();
        String payload = discordId + "." + expiresAt;
        return payload + "." + sign(payload);
    }

    public String verify(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return null;
        }
        String payload = parts[0] + "." + parts[1];
        if (!sign(payload).equals(parts[2])) {
            return null;
        }
        try {
            long expiresAt = Long.parseLong(parts[1]);
            if (Instant.now().getEpochSecond() > expiresAt) {
                return null;
            }
        } catch (NumberFormatException error) {
            return null;
        }
        return parts[0];
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception error) {
            throw new IllegalStateException("Unable to sign realtime token", error);
        }
    }

    public String encodeForQuery(String token) {
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(token.getBytes(StandardCharsets.UTF_8));
    }

    public String decodeFromQuery(String encoded) {
        try {
            return new String(Base64.getUrlDecoder().decode(encoded), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException error) {
            return encoded;
        }
    }
}

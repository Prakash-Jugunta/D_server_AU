package com.discordwebsite.backend.importer;

import com.discordwebsite.backend.dto.ImportPreviewView;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Service
public class ImportPreviewService {

    private static final int MAX_BYTES = 2 * 1024 * 1024;
    private static final int MAX_REDIRECTS = 3;
    private static final String USER_AGENT =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public ImportPreviewService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NEVER)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public ImportPreviewView preview(String rawUrl) {
        ImportUrlPolicy.ParsedUrl parsed = ImportUrlPolicy.parse(rawUrl);
        ImportUrlPolicy.requirePublicHost(parsed.host());

        String fetchUrl = parsed.kind() == ImportUrlPolicy.Kind.STEAM
                ? "https://store.steampowered.com/api/appdetails?appids=" + parsed.steamAppId()
                : parsed.uri().toString();

        String body = fetch(fetchUrl, parsed.kind() != ImportUrlPolicy.Kind.GENERIC);
        ImportMetadataParser.ParsedMetadata metadata = parsed.kind() == ImportUrlPolicy.Kind.STEAM
                ? ImportMetadataParser.parseSteam(body, objectMapper)
                : ImportMetadataParser.parseHtml(body, parsed.kind(), objectMapper);

        if (metadata.title() == null || metadata.title().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "That page did not include a title we could read.");
        }

        String type = parsed.kind() == ImportUrlPolicy.Kind.STEAM
                ? "GAME"
                : metadata.type() == null ? "MOVIE" : metadata.type();

        return new ImportPreviewView(
                clip(metadata.title(), 160),
                metadata.imageUrl(),
                metadata.year(),
                clip(metadata.genre(), 60),
                clip(metadata.description(), 800),
                type,
                parsed.uri().toString()
        );
    }

    private String fetch(String startUrl, boolean allowlistedOnly) {
        URI current = URI.create(startUrl);
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            ImportUrlPolicy.requireFetchHost(current.toString(), allowlistedOnly);

            HttpRequest request = HttpRequest.newBuilder(current)
                    .timeout(Duration.ofSeconds(5))
                    .header("User-Agent", USER_AGENT)
                    .header("Accept", "text/html,application/json;q=0.9,*/*;q=0.8")
                    .GET()
                    .build();
            HttpResponse<InputStream> response;
            try {
                response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
            } catch (IOException | InterruptedException error) {
                if (error instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not fetch that link.");
            }

            int status = response.statusCode();
            if (status >= 300 && status < 400) {
                String location = response.headers().firstValue("location").orElse(null);
                closeQuietly(response.body());
                if (location == null || location.isBlank() || hop == MAX_REDIRECTS) {
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "That link redirected too many times.");
                }
                current = current.resolve(location);
                continue;
            }
            if (status < 200 || status >= 300) {
                closeQuietly(response.body());
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "That site did not return the page.");
            }
            return readLimited(response.body());
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "That link redirected too many times.");
    }

    private static String readLimited(InputStream stream) {
        try (InputStream input = stream) {
            byte[] buffer = input.readNBytes(MAX_BYTES + 1);
            if (buffer.length > MAX_BYTES) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "That page is too large to import.");
            }
            return new String(buffer, StandardCharsets.UTF_8);
        } catch (IOException error) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not read that page.");
        }
    }

    private static void closeQuietly(InputStream stream) {
        try {
            stream.close();
        } catch (IOException ignored) {
            // The redirect body is unused.
        }
    }

    private static String clip(String value, int max) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() <= max ? trimmed : trimmed.substring(0, max);
    }
}

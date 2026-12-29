package com.discordwebsite.backend.importer;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class ImportMetadataParser {

    public record ParsedMetadata(
            String title,
            String imageUrl,
            Integer year,
            String genre,
            String description,
            String type
    ) {
    }

    private static final Pattern META = Pattern.compile(
            "<meta\\s+[^>]*(?:property|name)=[\"']([^\"']+)[\"'][^>]*content=[\"']([^\"']*)[\"'][^>]*>|<meta\\s+[^>]*content=[\"']([^\"']*)[\"'][^>]*(?:property|name)=[\"']([^\"']+)[\"'][^>]*>",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern JSON_LD = Pattern.compile(
            "<script[^>]*type=[\"']application/ld\\+json[\"'][^>]*>(.*?)</script>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL
    );
    private static final Pattern YEAR = Pattern.compile("(19|20)\\d{2}");

    private ImportMetadataParser() {
    }

    public static ParsedMetadata parseHtml(String html, ImportUrlPolicy.Kind kind, ObjectMapper mapper) {
        String title = meta(html, "og:title");
        String image = meta(html, "og:image");
        String description = firstNonBlank(meta(html, "og:description"), meta(html, "description"));
        String genre = null;
        Integer year = yearFrom(firstNonBlank(meta(html, "og:video:release_date"), meta(html, "video:release_date")));
        String type = kind == ImportUrlPolicy.Kind.TMDB && htmlContainsTv(html) ? "SERIES" : "MOVIE";

        Matcher scripts = JSON_LD.matcher(html == null ? "" : html);
        while (scripts.find()) {
            try {
                JsonNode node = mapper.readTree(scripts.group(1).trim());
                JsonNode item = node.isArray() && node.size() > 0 ? node.get(0) : node;
                if (item.has("@graph") && item.get("@graph").isArray() && item.get("@graph").size() > 0) {
                    item = item.get("@graph").get(0);
                }
                title = firstNonBlank(title, text(item, "name"));
                image = firstNonBlank(image, imageFrom(item.get("image")));
                description = firstNonBlank(description, text(item, "description"));
                genre = firstNonBlank(genre, genreFrom(item.get("genre")));
                year = year != null ? year : yearFrom(firstNonBlank(text(item, "datePublished"), text(item, "dateCreated")));
                String schemaType = text(item, "@type");
                if (schemaType != null && schemaType.toLowerCase(Locale.ROOT).contains("tv")) {
                    type = "SERIES";
                }
            } catch (RuntimeException ignored) {
                // Keep Open Graph values when JSON-LD is malformed.
            }
        }

        if (title != null) {
            title = decode(title).replaceAll("\\s+", " ").trim();
            if (year == null) {
                year = yearFrom(title);
            }
        }
        return new ParsedMetadata(title, httpsImage(image), year, genre, description, type);
    }

    public static ParsedMetadata parseSteam(String json, ObjectMapper mapper) {
        JsonNode root = mapper.readTree(json);
        JsonNode first = root.properties().stream().findFirst().map(entry -> entry.getValue()).orElse(null);
        if (first == null || !first.path("success").asBoolean(false)) {
            return new ParsedMetadata(null, null, null, null, null, "GAME");
        }
        JsonNode data = first.path("data");
        String genre = null;
        if (data.path("genres").isArray() && data.path("genres").size() > 0) {
            genre = text(data.path("genres").get(0), "description");
        }
        return new ParsedMetadata(
                text(data, "name"),
                httpsImage(text(data, "header_image")),
                yearFrom(text(data.path("release_date"), "date")),
                genre,
                text(data, "short_description"),
                "GAME"
        );
    }

    private static boolean htmlContainsTv(String html) {
        return html != null && html.contains("themoviedb.org/tv/");
    }

    private static String meta(String html, String key) {
        if (html == null) {
            return null;
        }
        Matcher matcher = META.matcher(html);
        while (matcher.find()) {
            String name = matcher.group(1) != null ? matcher.group(1) : matcher.group(4);
            String content = matcher.group(2) != null ? matcher.group(2) : matcher.group(3);
            if (name != null && name.equalsIgnoreCase(key) && content != null && !content.isBlank()) {
                return decode(content);
            }
        }
        return null;
    }

    private static String imageFrom(JsonNode image) {
        if (image == null || image.isNull()) {
            return null;
        }
        if (image.isTextual()) {
            return image.asText();
        }
        if (image.isArray() && image.size() > 0) {
            return imageFrom(image.get(0));
        }
        return text(image, "url");
    }

    private static String genreFrom(JsonNode genre) {
        if (genre == null || genre.isNull()) {
            return null;
        }
        if (genre.isTextual()) {
            return genre.asText();
        }
        if (genre.isArray() && genre.size() > 0) {
            return genreFrom(genre.get(0));
        }
        return null;
    }

    private static String text(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) {
            return null;
        }
        String value = node.get(field).asText();
        return value == null || value.isBlank() ? null : value;
    }

    static Integer yearFrom(String value) {
        if (value == null) {
            return null;
        }
        Matcher matcher = YEAR.matcher(value);
        return matcher.find() ? Integer.valueOf(matcher.group()) : null;
    }

    private static String httpsImage(String image) {
        if (image == null || image.isBlank()) {
            return null;
        }
        String trimmed = image.trim();
        if (trimmed.startsWith("//")) {
            trimmed = "https:" + trimmed;
        }
        return trimmed.startsWith("https://") ? trimmed : null;
    }

    private static String decode(String value) {
        return value.replace("&amp;", "&")
                .replace("&quot;", "\"")
                .replace("&#39;", "'")
                .replace("&lt;", "<")
                .replace("&gt;", ">");
    }

    private static String firstNonBlank(String first, String second) {
        return first != null && !first.isBlank() ? first : second;
    }
}

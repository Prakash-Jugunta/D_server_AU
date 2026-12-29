package com.discordwebsite.backend.importer;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class ImportUrlPolicy {

    public enum Kind {
        STEAM,
        IMDB,
        LETTERBOXD,
        TMDB,
        GENERIC
    }

    public record ParsedUrl(URI uri, String host, Kind kind, String steamAppId) {
    }

    private static final Set<String> ALLOWED_HOSTS = Set.of(
            "imdb.com",
            "www.imdb.com",
            "letterboxd.com",
            "www.letterboxd.com",
            "themoviedb.org",
            "www.themoviedb.org",
            "store.steampowered.com"
    );

    private static final Pattern STEAM_APP = Pattern.compile("/app/(\\d+)");

    private ImportUrlPolicy() {
    }

    public static ParsedUrl parse(String raw) {
        if (raw == null || raw.isBlank()) {
            throw bad("Paste an https link.");
        }
        URI uri;
        try {
            uri = URI.create(raw.trim());
        } catch (IllegalArgumentException error) {
            throw bad("That link is not valid.");
        }
        if (uri.getScheme() == null || !uri.getScheme().equalsIgnoreCase("https")) {
            throw bad("Only https links can be imported.");
        }
        if (uri.getHost() == null || uri.getHost().isBlank() || uri.getUserInfo() != null) {
            throw bad("That link is not valid.");
        }
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (host.equals("localhost") || host.endsWith(".localhost") || host.endsWith(".local")) {
            throw bad("That host is not allowed.");
        }

        Kind kind = kindFor(host, uri.getPath() == null ? "" : uri.getPath());
        if (kind == Kind.GENERIC && ALLOWED_HOSTS.contains(host)) {
            throw bad("That link is not a supported title page.");
        }
        String steamAppId = null;
        if (kind == Kind.STEAM) {
            Matcher matcher = STEAM_APP.matcher(uri.getPath() == null ? "" : uri.getPath());
            if (!matcher.find()) {
                throw bad("Steam links need an app id, like store.steampowered.com/app/570.");
            }
            steamAppId = matcher.group(1);
        }
        return new ParsedUrl(uri, host, kind, steamAppId);
    }

    public static String requireFetchHost(String raw, boolean allowlistedOnly) {
        URI uri;
        try {
            uri = URI.create(raw.trim());
        } catch (IllegalArgumentException error) {
            throw bad("That link is not valid.");
        }
        if (uri.getScheme() == null || !uri.getScheme().equalsIgnoreCase("https") || uri.getHost() == null || uri.getUserInfo() != null) {
            throw bad("Only https links can be imported.");
        }
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (host.equals("localhost") || host.endsWith(".localhost") || host.endsWith(".local")) {
            throw bad("That host is not allowed.");
        }
        if (allowlistedOnly && !isAllowlisted(host)) {
            throw bad("That redirect left the allowed sites.");
        }
        requirePublicHost(host);
        return host;
    }

    public static void requirePublicHost(String host) {
        InetAddress[] addresses;
        try {
            addresses = InetAddress.getAllByName(host);
        } catch (UnknownHostException error) {
            throw bad("That host could not be resolved.");
        }
        if (addresses.length == 0) {
            throw bad("That host could not be resolved.");
        }
        for (InetAddress address : addresses) {
            if (!isPublicAddress(address)) {
                throw bad("That host is not allowed.");
            }
        }
    }

    public static boolean isAllowlisted(String host) {
        return ALLOWED_HOSTS.contains(host.toLowerCase(Locale.ROOT));
    }

    public static boolean isPublicAddress(InetAddress address) {
        if (address.isAnyLocalAddress()
                || address.isLoopbackAddress()
                || address.isLinkLocalAddress()
                || address.isSiteLocalAddress()
                || address.isMulticastAddress()) {
            return false;
        }
        byte[] bytes = address.getAddress();
        if (bytes.length == 16) {
            int first = bytes[0] & 0xff;
            return (first & 0xfe) != 0xfc;
        }
        int first = bytes[0] & 0xff;
        int second = bytes[1] & 0xff;
        if (first == 100 && second >= 64 && second <= 127) {
            return false;
        }
        return first != 0;
    }

    private static Kind kindFor(String host, String path) {
        if (host.equals("store.steampowered.com")) {
            return Kind.STEAM;
        }
        if ((host.equals("imdb.com") || host.equals("www.imdb.com")) && path.contains("/title/tt")) {
            return Kind.IMDB;
        }
        if ((host.equals("letterboxd.com") || host.equals("www.letterboxd.com")) && path.contains("/film/")) {
            return Kind.LETTERBOXD;
        }
        if ((host.equals("themoviedb.org") || host.equals("www.themoviedb.org"))
                && (path.contains("/movie/") || path.contains("/tv/"))) {
            return Kind.TMDB;
        }
        if (isAllowlisted(host)) {
            return Kind.GENERIC;
        }
        return Kind.GENERIC;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}

package com.discordwebsite.backend.importer;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.net.InetAddress;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ImportUrlPolicyTest {

    @Test
    void parsesAllowlistedTitleLinks() {
        ImportUrlPolicy.ParsedUrl steam = ImportUrlPolicy.parse("https://store.steampowered.com/app/570/Dota_2/");
        assertEquals(ImportUrlPolicy.Kind.STEAM, steam.kind());
        assertEquals("570", steam.steamAppId());

        assertEquals(ImportUrlPolicy.Kind.IMDB, ImportUrlPolicy.parse("https://www.imdb.com/title/tt0133093/").kind());
        assertEquals(ImportUrlPolicy.Kind.LETTERBOXD, ImportUrlPolicy.parse("https://letterboxd.com/film/spirited-away/").kind());
        assertEquals(ImportUrlPolicy.Kind.TMDB, ImportUrlPolicy.parse("https://www.themoviedb.org/movie/129").kind());
        assertEquals(ImportUrlPolicy.Kind.TMDB, ImportUrlPolicy.parse("https://www.themoviedb.org/tv/1396").kind());
        assertEquals("store.steampowered.com", ImportUrlPolicy.requireFetchHost("https://store.steampowered.com/api/appdetails?appids=570", true));
    }

    @Test
    void rejectsUnsafeLinks() {
        assertThrows(ResponseStatusException.class, () -> ImportUrlPolicy.parse("http://www.imdb.com/title/tt0133093/"));
        assertThrows(ResponseStatusException.class, () -> ImportUrlPolicy.parse("https://localhost/title"));
        assertThrows(ResponseStatusException.class, () -> ImportUrlPolicy.parse("https://store.steampowered.com/about"));
        assertThrows(ResponseStatusException.class, () -> ImportUrlPolicy.parse("https://www.imdb.com/chart/top"));
    }

    @Test
    void treatsOtherHttpsHostsAsGenericFallback() {
        ImportUrlPolicy.ParsedUrl parsed = ImportUrlPolicy.parse("https://example.com/watch/spirited-away");
        assertEquals(ImportUrlPolicy.Kind.GENERIC, parsed.kind());
        assertTrue(ImportUrlPolicy.isAllowlisted("store.steampowered.com"));
        assertFalse(ImportUrlPolicy.isAllowlisted("example.com"));
    }

    @Test
    void rejectsPrivateAddresses() throws Exception {
        assertFalse(ImportUrlPolicy.isPublicAddress(InetAddress.getByName("127.0.0.1")));
        assertFalse(ImportUrlPolicy.isPublicAddress(InetAddress.getByName("10.0.0.8")));
        assertFalse(ImportUrlPolicy.isPublicAddress(InetAddress.getByName("192.168.1.20")));
        assertFalse(ImportUrlPolicy.isPublicAddress(InetAddress.getByName("169.254.1.1")));
        assertTrue(ImportUrlPolicy.isPublicAddress(InetAddress.getByName("1.1.1.1")));
    }

    @Test
    void readsOpenGraphAndSteamMetadata() {
        ObjectMapper mapper = new ObjectMapper();
        ImportMetadataParser.ParsedMetadata html = ImportMetadataParser.parseHtml("""
                <html><head>
                <meta property="og:title" content="Spirited Away" />
                <meta property="og:image" content="https://image.tmdb.org/poster.jpg" />
                <meta property="og:description" content="A girl enters a spirit world." />
                <script type="application/ld+json">{"@type":"Movie","datePublished":"2001-07-20","genre":"Animation"}</script>
                </head></html>
                """, ImportUrlPolicy.Kind.TMDB, mapper);
        assertEquals("Spirited Away", html.title());
        assertEquals("https://image.tmdb.org/poster.jpg", html.imageUrl());
        assertEquals(2001, html.year());
        assertEquals("Animation", html.genre());

        ImportMetadataParser.ParsedMetadata steam = ImportMetadataParser.parseSteam("""
                {"570":{"success":true,"data":{"name":"Dota 2","header_image":"https://cdn.cloudflare.steamstatic.com/steam/apps/570/header.jpg","short_description":"A Valve classic.","release_date":{"date":"9 Jul, 2013"},"genres":[{"description":"Action"}]}}}
                """, mapper);
        assertEquals("Dota 2", steam.title());
        assertEquals(2013, steam.year());
        assertEquals("Action", steam.genre());
        assertEquals("GAME", steam.type());
    }
}

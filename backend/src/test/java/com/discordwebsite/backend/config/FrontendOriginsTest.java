package com.discordwebsite.backend.config;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertTrue;

class FrontendOriginsTest {

    @Test
    void includesConfiguredProductionFrontend() {
        List<String> origins = FrontendOrigins.allowedOrigins("https://d-server-au.vercel.app/");
        assertTrue(origins.contains("https://d-server-au.vercel.app"));
        assertTrue(origins.contains("http://localhost:5173"));
    }
}

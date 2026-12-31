package com.discordwebsite.backend.config;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

final class FrontendOrigins {

    private FrontendOrigins() {
    }

    static List<String> allowedOrigins(String frontendUrl) {
        LinkedHashSet<String> origins = new LinkedHashSet<>();
        origins.add("http://localhost:5173");
        origins.add("http://127.0.0.1:5173");
        origins.add("https://d-server-au.vercel.app");
        if (frontendUrl != null && !frontendUrl.isBlank()) {
            origins.add(stripTrailingSlash(frontendUrl.trim()));
        }
        return new ArrayList<>(origins);
    }

    static String stripTrailingSlash(String url) {
        if (url.endsWith("/")) {
            return url.substring(0, url.length() - 1);
        }
        return url;
    }
}

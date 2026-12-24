package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.dto.ServerAnalyticsResponse;
import com.discordwebsite.backend.service.ServerAnalyticsService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final ServerAnalyticsService analyticsService;

    public AnalyticsController(
            ServerAnalyticsService analyticsService
    ) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public ServerAnalyticsResponse getAnalytics() {

        ServerAnalyticsResponse response =
                analyticsService.getAnalytics();

        if (response == null) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Analytics are being generated. Please retry shortly."
            );
        }

        return response;
    }
}
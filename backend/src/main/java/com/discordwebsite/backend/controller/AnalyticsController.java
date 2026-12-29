package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.dto.ServerAnalyticsResponse;
import com.discordwebsite.backend.service.ServerAnalyticsService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
        return analyticsService.getAnalytics();
    }
}

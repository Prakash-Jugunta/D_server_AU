package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.dto.ServerOverviewResponse;
import com.discordwebsite.backend.service.ServerInfoService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/server")
public class ServerController {

    private final ServerInfoService serverInfoService;

    public ServerController(ServerInfoService serverInfoService) {
        this.serverInfoService = serverInfoService;
    }

    @GetMapping("/overview")
    public ServerOverviewResponse getServerOverview() {

        return serverInfoService.getServerOverview();
    }
}
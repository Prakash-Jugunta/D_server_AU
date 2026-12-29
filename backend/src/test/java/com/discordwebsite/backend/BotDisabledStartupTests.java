package com.discordwebsite.backend;

import com.discordwebsite.backend.admin.AdminAccessService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BotDisabledStartupTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AdminAccessService adminAccessService;

    @Test
    void applicationStartsWithoutConnectingToDiscord() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void statsEndpointsReturnFriendlyUnavailableState() throws Exception {
        mockMvc.perform(get("/api/server/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.message").value("Stats temporarily unavailable."));

        mockMvc.perform(get("/api/analytics/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.message").value("Stats temporarily unavailable."));
    }

    @Test
    void configuredAdminIdIsAccepted() {
        assertTrue(adminAccessService.isAdmin("admin-user"));
    }
}

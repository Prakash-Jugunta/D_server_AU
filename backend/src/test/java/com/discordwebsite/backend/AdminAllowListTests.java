package com.discordwebsite.backend;

import com.discordwebsite.backend.admin.AdminAccessService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oauth2Login;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "app.admin-discord-ids=")
class AdminAllowListTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AdminAccessService adminAccessService;

    @ParameterizedTest
    @ValueSource(strings = {"1165706196729221301", "863071631961620500"})
    void lobbyAdminsHaveDashboardAndApiAccess(String id) throws Exception {
        var login = oauth2Login().attributes(a -> {
            a.put("id", id);
            a.put("username", "member");
        });
        mockMvc.perform(get("/api/user/me").with(login))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.admin").value(true));
        mockMvc.perform(get("/api/admin/stats").with(login))
                .andExpect(status().isOk());
    }

    @Test
    void unlistedDiscordAccountIsDenied() throws Exception {
        mockMvc.perform(get("/api/admin/stats").with(oauth2Login()
                        .attributes(a -> a.put("id", "1165706196729221302"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void emptyAdditionalListExcludesDevAccount() throws Exception {
        assertFalse(adminAccessService.isAdmin("admin-user"));

        MvcResult login = mockMvc.perform(post("/api/dev/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"admin\"}"))
                .andExpect(status().isOk())
                .andReturn();

        MockHttpSession session = (MockHttpSession) login.getRequest().getSession();
        mockMvc.perform(get("/api/admin/stats").session(session))
                .andExpect(status().isForbidden());
    }
}

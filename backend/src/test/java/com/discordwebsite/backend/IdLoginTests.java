package com.discordwebsite.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.id-login-enabled=true",
        "app.id-login-allowed-ids=1165706196729221301, 863071631961620500"
})
class IdLoginTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void allowedIdCreatesSession() throws Exception {
        MvcResult login = mockMvc.perform(post("/api/auth/id-login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"discordId\":\"1165706196729221301\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("1165706196729221301"))
                .andReturn();

        MockHttpSession session = (MockHttpSession) login.getRequest().getSession();
        mockMvc.perform(get("/api/user/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("1165706196729221301"))
                .andExpect(jsonPath("$.admin").value(false));
        mockMvc.perform(get("/api/admin/stats").session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void unknownIdIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/id-login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"discordId\":\"123456789012345678\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("That Discord ID is not on the temporary login allow-list."));
    }
}

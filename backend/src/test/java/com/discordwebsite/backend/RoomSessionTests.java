package com.discordwebsite.backend;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("session-test")
@TestPropertySource(locations = "classpath:application-test.properties", properties = {
        "spring.datasource.url=jdbc:h2:mem:sessions;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "app.id-login-enabled=true",
        "app.id-login-allowed-ids=123456789012345678"
})
class RoomSessionTests {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;

    @Test
    void roomUsesPersistedSessionAndRejectsLoggedOutCookie() throws Exception {
        Cookie csrf = mvc.perform(get("/api/csrf").secure(true))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("XSRF-TOKEN");
        Cookie session = mvc.perform(post("/api/auth/id-login").secure(true)
                        .cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"discordId\":\"123456789012345678\"}"))
                .andExpect(status().isOk())
                .andExpect(cookie().secure("JSESSIONID", true))
                .andExpect(cookie().httpOnly("JSESSIONID", true))
                .andReturn().getResponse().getCookie("JSESSIONID");

        assertTrue(db.queryForObject("select count(*) from spring_session_attributes " +
                "where attribute_name = 'SPRING_SECURITY_CONTEXT'", Integer.class) > 0);
        mvc.perform(post("/api/play/rooms").secure(true)
                        .cookie(session, csrf).header("X-XSRF-TOKEN", csrf.getValue()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("waiting"));
        mvc.perform(post("/api/auth/logout").secure(true).cookie(session))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/play/rooms").secure(true)
                        .cookie(session, csrf).header("X-XSRF-TOKEN", csrf.getValue()))
                .andExpect(status().isUnauthorized());
    }
}

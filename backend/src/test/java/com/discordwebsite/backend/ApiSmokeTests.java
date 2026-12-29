package com.discordwebsite.backend;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiSmokeTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthIsPublicAndReportsDatabase() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(jsonPath("$.databaseConfigured").value(true));
    }

    @Test
    void moviesRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/movies"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void importPreviewRequiresAuthAndRejectsUnsafeLinks() throws Exception {
        mockMvc.perform(post("/api/import/preview")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"url\":\"https://www.imdb.com/title/tt0133093/\"}"))
                .andExpect(status().isUnauthorized());

        MockHttpSession session = login("member");
        mockMvc.perform(post("/api/import/preview")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"url\":\"http://www.imdb.com/title/tt0133093/\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void memberCanPostAndLikeMoviesButCannotOpenAdmin() throws Exception {
        MockHttpSession session = login("member");

        mockMvc.perform(get("/api/user/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.admin").value(false));

        mockMvc.perform(get("/api/movies").session(session))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/game-recs").session(session))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/play/leaderboard").session(session))
                .andExpect(status().isOk());

        MvcResult created = mockMvc.perform(post("/api/movies")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "The Matrix",
                                  "genre": "Sci-Fi",
                                  "rating": 9,
                                  "review": "Still holds up on a lobby rewatch."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("The Matrix"))
                .andReturn();

        JsonNode movie = objectMapper.readTree(created.getResponse().getContentAsString());
        long movieId = movie.get("id").asLong();

        mockMvc.perform(post("/api/movies/" + movieId + "/like")
                        .session(session)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likes").value(1))
                .andExpect(jsonPath("$.likedByMe").value(true));

        mockMvc.perform(post("/api/game-recs")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "gameName": "Hades",
                                  "platform": "PC",
                                  "genre": "Roguelike",
                                  "whyRecommend": "One more run actually means one more run.",
                                  "difficulty": "Medium",
                                  "playtime": "25 hours",
                                  "rating": 10
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.gameName").value("Hades"));

        mockMvc.perform(get("/api/admin/stats").session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanModerateAndManageRooms() throws Exception {
        MockHttpSession member = login("member");
        MockHttpSession admin = login("admin");

        MvcResult created = mockMvc.perform(post("/api/movies")
                        .session(member)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Arrival",
                                  "genre": "Sci-Fi",
                                  "rating": 9,
                                  "review": "Quiet, smart, and worth the rewatch."
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();
        long movieId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/admin/stats").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.databaseReady").value(true));

        mockMvc.perform(delete("/api/admin/movies/" + movieId)
                        .session(admin)
                        .with(csrf()))
                .andExpect(status().isNoContent());

        MvcResult room = mockMvc.perform(post("/api/play/rooms")
                        .session(member)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").isString())
                .andReturn();
        String code = objectMapper.readTree(room.getResponse().getContentAsString()).get("code").asText();

        mockMvc.perform(get("/api/admin/rooms").session(admin))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/admin/rooms/" + code)
                        .session(admin)
                        .with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void invalidMoviePayloadIsRejected() throws Exception {
        MockHttpSession session = login("member");
        mockMvc.perform(post("/api/movies")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "",
                                  "genre": "Sci-Fi",
                                  "rating": 99,
                                  "review": "Nope"
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    private MockHttpSession login(String role) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/dev/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"" + role + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession();
    }
}

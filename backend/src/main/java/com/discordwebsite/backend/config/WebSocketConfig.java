package com.discordwebsite.backend.config;

import com.discordwebsite.backend.play.ConnectFourSocketHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final ConnectFourSocketHandler connectFourSocketHandler;
    private final String frontendUrl;

    public WebSocketConfig(
            ConnectFourSocketHandler connectFourSocketHandler,
            @Value("${app.frontend-url:https://d-server-au.vercel.app}") String frontendUrl
    ) {
        this.connectFourSocketHandler = connectFourSocketHandler;
        this.frontendUrl = frontendUrl;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(connectFourSocketHandler, "/ws/connect-four")
                .setAllowedOrigins(FrontendOrigins.allowedOrigins(frontendUrl).toArray(String[]::new));
    }
}

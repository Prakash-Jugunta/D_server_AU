package com.discordwebsite.backend.config;

import com.discordwebsite.backend.play.ConnectFourSocketHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final ConnectFourSocketHandler connectFourSocketHandler;

    public WebSocketConfig(ConnectFourSocketHandler connectFourSocketHandler) {
        this.connectFourSocketHandler = connectFourSocketHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(connectFourSocketHandler, "/ws/connect-four")
                .setAllowedOrigins(
                        "http://localhost:5173",
                        "https://d-server-au.vercel.app"
                );
    }
}

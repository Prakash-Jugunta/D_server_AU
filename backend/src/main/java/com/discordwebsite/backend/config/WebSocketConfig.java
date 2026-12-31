package com.discordwebsite.backend.config;

import com.discordwebsite.backend.play.ConnectFourSocketHandler;
import com.discordwebsite.backend.snake.SnakeSocketHandler;
import com.discordwebsite.backend.uno.UnoSocketHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final ConnectFourSocketHandler connectFourSocketHandler;
    private final SnakeSocketHandler snakeSocketHandler;
    private final UnoSocketHandler unoSocketHandler;
    private final String frontendUrl;

    public WebSocketConfig(
            ConnectFourSocketHandler connectFourSocketHandler,
            SnakeSocketHandler snakeSocketHandler,
            UnoSocketHandler unoSocketHandler,
            @Value("${app.frontend-url:https://d-server-au.vercel.app}") String frontendUrl
    ) {
        this.connectFourSocketHandler = connectFourSocketHandler;
        this.snakeSocketHandler = snakeSocketHandler;
        this.unoSocketHandler = unoSocketHandler;
        this.frontendUrl = frontendUrl;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        String[] origins = FrontendOrigins.allowedOrigins(frontendUrl).toArray(String[]::new);
        registry.addHandler(connectFourSocketHandler, "/ws/connect-four")
                .setAllowedOrigins(origins);
        registry.addHandler(snakeSocketHandler, "/ws/snake")
                .setAllowedOrigins(origins);
        registry.addHandler(unoSocketHandler, "/ws/uno")
                .setAllowedOrigins(origins);
    }
}

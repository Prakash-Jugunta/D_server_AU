
package com.discordwebsite.backend.config;

import com.discordwebsite.backend.service.DiscordOAuth2UserService;
import jakarta.servlet.DispatcherType;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;

import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    private final DiscordOAuth2UserService discordOAuth2UserService;
    private final DiscordLoginFailureHandler discordLoginFailureHandler;

    public SecurityConfig(
            DiscordOAuth2UserService discordOAuth2UserService,
            DiscordLoginFailureHandler discordLoginFailureHandler
    ) {
        this.discordOAuth2UserService = discordOAuth2UserService;
        this.discordLoginFailureHandler = discordLoginFailureHandler;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        return http
                .cors(Customizer.withDefaults())

                .authorizeHttpRequests(auth -> auth

                        // Allow internal error dispatches.
                        .dispatcherTypeMatchers(
                                DispatcherType.ERROR
                        ).permitAll()

                        // Public GET API endpoints.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/server/**",
                                "/api/analytics/**"
                        ).permitAll()

                        // Protect everything else.
                        .anyRequest().authenticated()
                )

                .exceptionHandling(exception -> exception
                        .defaultAuthenticationEntryPointFor(
                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                                request -> request.getRequestURI().startsWith("/api/")
                        )
                )

                .oauth2Login(oauth2 -> oauth2
                        .userInfoEndpoint(userInfo -> userInfo
                                .userService(discordOAuth2UserService)
                        )
                        .failureHandler(discordLoginFailureHandler)
                        .defaultSuccessUrl(
                                "http://localhost:5173/dashboard",
                                true
                        )
                )

                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration =
                new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173")
        );

        configuration.setAllowedMethods(
                List.of("GET", "OPTIONS")
        );

        configuration.setAllowedHeaders(
                List.of("Content-Type")
        );

        // Allow Spring Security session cookies
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/api/**",
                configuration
        );

        return source;
    }
}

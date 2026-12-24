error id: file:///C:/JK/Projects/D_server_AU/backend/src/main/java/com/discordwebsite/backend/config/SecurityConfig.java:org/springframework/security/config/annotation/web/builders/HttpSecurity#
file:///C:/JK/Projects/D_server_AU/backend/src/main/java/com/discordwebsite/backend/config/SecurityConfig.java
empty definition using pc, found symbol in pc: org/springframework/security/config/annotation/web/builders/HttpSecurity#
empty definition using semanticdb
empty definition using fallback
non-local guesses:

offset: 329
uri: file:///C:/JK/Projects/D_server_AU/backend/src/main/java/com/discordwebsite/backend/config/SecurityConfig.java
text:
```scala
package com.discordwebsite.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.@@HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        return http
                .cors(Customizer.withDefaults())
                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/server/overview"
                        ).permitAll()

                        .anyRequest().authenticated()
                )
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173")
        );

        configuration.setAllowedMethods(
                List.of("GET", "OPTIONS")
        );

        configuration.setAllowedHeaders(
                List.of("Content-Type")
        );

        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/api/**",
                configuration
        );

        return source;
    }
}
```


#### Short summary: 

empty definition using pc, found symbol in pc: org/springframework/security/config/annotation/web/builders/HttpSecurity#
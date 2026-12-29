package com.discordwebsite.backend.config;

import net.dv8tion.jda.api.JDA;
import net.dv8tion.jda.api.JDABuilder;
import net.dv8tion.jda.api.OnlineStatus;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
public class DiscordBotConfig {

    @Bean(destroyMethod = "shutdown")
    @Profile("!local & !test & !dev")
    public JDA jda(
            @Value("${discord.bot-token}") String botToken
    ) throws InterruptedException {

        System.out.println("Connecting to Discord...");

        // Use JDA's default non-privileged Gateway intents.
        JDA jda = JDABuilder.createLight(botToken)
                .setStatus(OnlineStatus.INVISIBLE)
                .build()
                .awaitReady();

        System.out.println("Discord bot connected successfully!");

        return jda;
    }
}

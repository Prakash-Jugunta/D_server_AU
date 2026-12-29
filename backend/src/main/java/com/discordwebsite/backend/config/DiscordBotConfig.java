package com.discordwebsite.backend.config;

import net.dv8tion.jda.api.JDA;
import net.dv8tion.jda.api.JDABuilder;
import net.dv8tion.jda.api.OnlineStatus;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Discord bot (JDA) features are temporarily disabled because Discord
 * rate-limited the bot. The web server must start without connecting to Discord.
 *
 * To re-enable later:
 * 1. Set DISCORD_BOT_ENABLED=true on Render
 * 2. Keep DISCORD_BOT_TOKEN and DISCORD_GUILD_ID set
 * 3. Redeploy the backend
 */
@Configuration
public class DiscordBotConfig {

    @Bean(destroyMethod = "shutdown")
    @Profile("!local & !test & !dev")
    @ConditionalOnProperty(name = "discord.bot-enabled", havingValue = "true")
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

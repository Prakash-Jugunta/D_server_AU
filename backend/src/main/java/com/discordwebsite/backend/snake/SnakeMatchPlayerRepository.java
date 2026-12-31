package com.discordwebsite.backend.snake;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SnakeMatchPlayerRepository extends JpaRepository<SnakeMatchPlayer, SnakeMatchPlayer.MatchPlayerId> {
}

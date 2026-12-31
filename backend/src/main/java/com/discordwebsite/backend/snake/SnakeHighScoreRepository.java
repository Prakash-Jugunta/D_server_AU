package com.discordwebsite.backend.snake;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SnakeHighScoreRepository extends JpaRepository<SnakeHighScore, String> {
    List<SnakeHighScore> findAllByOrderByHighScoreDesc();
}

package com.discordwebsite.backend.play;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MatchHistoryRepository extends JpaRepository<MatchHistory, Long> {
    long countByGameKey(String gameKey);
}

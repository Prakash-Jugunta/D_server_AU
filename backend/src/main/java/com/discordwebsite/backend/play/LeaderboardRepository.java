package com.discordwebsite.backend.play;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LeaderboardRepository extends JpaRepository<LeaderboardEntry, LeaderboardEntry.LeaderboardId> {

    List<LeaderboardEntry> findByGameKeyOrderByWinsDescDrawsDesc(String gameKey);
}

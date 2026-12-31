package com.discordwebsite.backend.uno;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UnoMatchPlayerRepository extends JpaRepository<UnoMatchPlayer, UnoMatchPlayer.MatchPlayerId> {
}

package com.discordwebsite.backend.user;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LobbyUserRepository extends JpaRepository<LobbyUser, String> {
}

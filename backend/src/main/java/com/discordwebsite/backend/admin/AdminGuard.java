package com.discordwebsite.backend.admin;

import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.auth.DiscordIdentity;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class AdminGuard {

    private final CurrentUserService currentUserService;
    private final AdminAccessService adminAccessService;

    public AdminGuard(
            CurrentUserService currentUserService,
            AdminAccessService adminAccessService
    ) {
        this.currentUserService = currentUserService;
        this.adminAccessService = adminAccessService;
    }

    public DiscordIdentity requireAdmin() {
        DiscordIdentity identity = currentUserService.requireIdentity();
        if (!adminAccessService.isAdmin(identity.id())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the Discord server owner can use the admin portal."
            );
        }
        return identity;
    }
}

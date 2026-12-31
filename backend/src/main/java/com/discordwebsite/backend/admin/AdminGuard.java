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
        var principal = currentUserService.requirePrincipal();
        if (!adminAccessService.isAdminPrincipal(principal)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Sign in with an authorized Discord admin account to use the admin portal."
            );
        }
        return currentUserService.from(principal);
    }
}

package com.discordwebsite.backend.admin;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AdminAccessServiceTest {

    @Test
    void acceptsCommaSeparatedIdsAndTrimsWhitespace() {
        AdminAccessService service = new AdminAccessService(
                " 1165706196729221301, 863071631961620500 "
        );

        assertTrue(service.isAdmin("1165706196729221301"));
        assertTrue(service.isAdmin("863071631961620500"));
        assertTrue(service.isAdmin(" 863071631961620500 "));
        assertFalse(service.isAdmin("someone-else"));
        assertFalse(service.isAdmin(""));
    }

    @Test
    void emptyAllowListFailsClosed() {
        AdminAccessService service = new AdminAccessService("  ,  ");
        assertFalse(service.isAdmin("1165706196729221301"));
    }
}

package com.discordwebsite.backend.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class CurrentUserService {

    public DiscordIdentity requireIdentity() {
        return from(requirePrincipal());
    }

    public OAuth2User requirePrincipal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof OAuth2User oauth2User)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in with Discord to continue.");
        }
        return oauth2User;
    }

    public DiscordIdentity from(OAuth2User oauth2User) {
        Map<String, Object> attributes = oauth2User.getAttributes();
        String id = stringAttr(attributes, "id");
        String username = stringAttr(attributes, "username");
        String globalName = stringAttr(attributes, "global_name");
        String avatar = stringAttr(attributes, "avatar");
        String email = stringAttr(attributes, "email");

        String avatarUrl = null;
        if (avatar != null && id != null) {
            avatarUrl = "https://cdn.discordapp.com/avatars/" + id + "/" + avatar + ".png";
        } else if (attributes.get("avatar_url") instanceof String existing) {
            avatarUrl = existing;
        }

        return new DiscordIdentity(id, username, globalName, avatarUrl, email);
    }

    private static String stringAttr(Map<String, Object> attributes, String key) {
        Object value = attributes.get(key);
        return value == null ? null : String.valueOf(value);
    }
}

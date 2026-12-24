
package com.discordwebsite.backend.dto;

public class UserDTO {

    private String id;
    private String username;
    private String globalName;
    private String avatarUrl;
    private String email;

    public UserDTO(
            String id,
            String username,
            String globalName,
            String avatarUrl,
            String email
    ) {
        this.id = id;
        this.username = username;
        this.globalName = globalName;
        this.avatarUrl = avatarUrl;
        this.email = email;
    }

    public String getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getGlobalName() {
        return globalName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

}

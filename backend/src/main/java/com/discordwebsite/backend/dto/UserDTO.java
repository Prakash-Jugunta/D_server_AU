package com.discordwebsite.backend.dto;

public class UserDTO {

    private String id;
    private String username;
    private String globalName;
    private String avatarUrl;
    private String email;
    private boolean admin;
    private boolean databaseReady;

    public UserDTO(
            String id,
            String username,
            String globalName,
            String avatarUrl,
            String email
    ) {
        this(id, username, globalName, avatarUrl, email, false, false);
    }

    public UserDTO(
            String id,
            String username,
            String globalName,
            String avatarUrl,
            String email,
            boolean admin,
            boolean databaseReady
    ) {
        this.id = id;
        this.username = username;
        this.globalName = globalName;
        this.avatarUrl = avatarUrl;
        this.email = email;
        this.admin = admin;
        this.databaseReady = databaseReady;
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

    public String getEmail() {
        return email;
    }

    public boolean isAdmin() {
        return admin;
    }

    public boolean isDatabaseReady() {
        return databaseReady;
    }
}

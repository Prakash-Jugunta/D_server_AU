
package com.discordwebsite.backend.dto;

public class GuildDTO {

    private String id;
    private String name;
    private String iconUrl;
    private boolean owner;

    public GuildDTO(
            String id,
            String name,
            String iconUrl,
            boolean owner
    ) {
        this.id = id;
        this.name = name;
        this.iconUrl = iconUrl;
        this.owner = owner;
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getIconUrl() {
        return iconUrl;
    }

    public boolean isOwner() {
        return owner;
    }
}

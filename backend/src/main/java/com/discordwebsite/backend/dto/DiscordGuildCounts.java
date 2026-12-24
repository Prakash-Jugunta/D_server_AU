package com.discordwebsite.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record DiscordGuildCounts(

        @JsonProperty("approximate_member_count")
        Integer approximateMemberCount,

        @JsonProperty("approximate_presence_count")
        Integer approximatePresenceCount

) {}
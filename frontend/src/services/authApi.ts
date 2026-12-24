
const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/$/, "");

export interface DiscordUser {
    id: string;
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
    email?: string;
}

export async function getCurrentUser(): Promise<DiscordUser> {
    const response = await fetch(
        `${API_BASE_URL}/api/user/me`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    if (response.status === 401) {
        throw new Error("UNAUTHENTICATED");
    }

    if (!response.ok) {
        throw new Error(`Profile request failed: ${response.status}`);
    }

    return response.json();
}

export { API_BASE_URL };

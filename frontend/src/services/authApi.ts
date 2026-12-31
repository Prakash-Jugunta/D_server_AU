import { resetPortraitReveal } from "../components/portraitReveal/session";

export const API_BASE_URL = "";

export interface DiscordUser {
  id: string;
  username: string;
  globalName: string | null;
  avatarUrl: string | null;
  email?: string;
  admin?: boolean;
  databaseReady?: boolean;
}

export async function getCurrentUser(): Promise<DiscordUser> {
  const response = await fetch(`${API_BASE_URL}/api/user/me`, {
    method: "GET",
    credentials: "include",
  });

  if (response.status === 401) {
    throw new Error("UNAUTHENTICATED");
  }

  if (!response.ok) {
    throw new Error(`Profile request failed: ${response.status}`);
  }

  return response.json() as Promise<DiscordUser>;
}

export async function logout(): Promise<void> {
  const { apiFetch } = await import("./api");
  const response = await apiFetch("/api/auth/logout", { method: "POST" });
  if (!response.ok) {
    throw new Error(`Logout failed: ${response.status}`);
  }
  resetPortraitReveal();
}

export async function devLogin(role: "admin" | "member" | "tree" | "vii" | "jk" = "admin"): Promise<void> {
  const { apiFetch, readError } = await import("./api");
  const response = await apiFetch("/api/dev/login", {
    method: "POST",
    body: JSON.stringify({ role }),
  });
  if (!response.ok) {
    throw new Error(await readError(response));
  }
}

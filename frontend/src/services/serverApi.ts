
export interface ServerOverview {
  name: string;
  iconUrl: string | null;
  createdAt: string;
  ageInDays: number;
  approximateMemberCount: number | null;
  approximateOnlineCount: number | null;
  fetchedAt: string;
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8081";

export async function getServerOverview(
  signal?: AbortSignal
): Promise<ServerOverview> {
  const response = await fetch(
    `${API_BASE_URL}/api/server/overview`,
    { signal }
  );

  if (!response.ok) {
    throw new Error(`Server API failed: ${response.status}`);
  }

  return response.json() as Promise<ServerOverview>;
}

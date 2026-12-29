
const API_BASE_URL = "";

export interface ServerOverview {
  name: string;
  iconUrl: string | null;
  createdAt: string | null;
  ageInDays: number;
  approximateMemberCount: number | null;
  approximateOnlineCount: number | null;
  fetchedAt: string;
  available?: boolean;
  message?: string | null;
}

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

export interface DailyActivityPoint {
  date: string;
  messages: number;
}

export interface ServerAnalytics {
  totalMessages: number;
  averageMessagesPerCalendarDay: number;
  averageMessagesPerActiveDay: number;
  activeDays: number;
  mostActiveDay: string | null;
  mostActiveDayMessages: number;
  mostActiveChannel: string | null;
  mostActiveChannelMessages: number;
  longestActiveStreakDays: number;
  scannedChannels: number;
  skippedChannels: number;
  historyComplete: boolean;
  coverageNote: string;
  dailyActivity: DailyActivityPoint[];
  lastUpdated: string;
  available?: boolean;
  message?: string | null;
}

export async function getServerAnalytics(
  signal?: AbortSignal
): Promise<ServerAnalytics> {
  const response = await fetch(
    `${API_BASE_URL}/api/analytics/overview`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(
      `Analytics API failed: HTTP ${response.status}`
    );
  }

  return response.json() as Promise<ServerAnalytics>;
}

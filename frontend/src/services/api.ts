const API_BASE_URL = "";

function readCookie(name: string): string | null {
  const match = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null;
}

export async function ensureCsrf(signal?: AbortSignal | null): Promise<void> {
  if (!readCookie("XSRF-TOKEN")) {
    await fetch(`${API_BASE_URL}/api/csrf`, { credentials: "include", signal });
  }
}

export async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);

  if (method !== "GET" && method !== "HEAD") {
    await ensureCsrf(options.signal);
    const csrf = readCookie("XSRF-TOKEN");
    if (csrf) {
      headers.set("X-XSRF-TOKEN", csrf);
    }
    if (!headers.has("Content-Type") && options.body) {
      headers.set("Content-Type", "application/json");
    }
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
}

export async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string };
    if (body.message) {
      return body.message;
    }
  } catch {
    // Fall through to the status text.
  }
  return `Request failed (${response.status})`;
}

export interface HealthStatus {
  status: string;
  databaseConfigured: boolean;
  databaseReachable: boolean;
  idLoginEnabled?: boolean;
  message: string;
}

export async function getHealth(): Promise<HealthStatus> {
  const response = await fetch(`${API_BASE_URL}/api/health`);
  if (!response.ok) {
    throw new Error("Unable to reach the lobby backend.");
  }
  return response.json() as Promise<HealthStatus>;
}

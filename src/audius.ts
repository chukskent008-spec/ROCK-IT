// Audius read-only API client for ROCK IT.
// The API key is intended for client-side use. Never add the Audius
// Bearer Token or API Secret to this app or its public repository.

const API_BASE = "https://api.audius.co/v1";
const API_KEY = "0x7cfd491fe6d075840d72c05903a5e88e2cc7cc99";

export type AudiusTrack = {
  id: string;
  title: string;
  user?: { name?: string };
  artwork?: { "150x150"?: string; "480x480"?: string; "1000x1000"?: string };
  duration?: number;
  permalink?: string;
  is_downloadable?: boolean;
};

type ApiResponse<T> = {
  data?: T;
  errors?: Array<{ message?: string }>;
};

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "x-api-key": API_KEY, Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Audius request failed (${response.status})`);
  }
  const payload = (await response.json()) as ApiResponse<T>;
  if (!payload.data) {
    throw new Error(payload.errors?.[0]?.message || "No music results returned.");
  }
  return payload.data;
}

export async function searchTracks(query: string): Promise<AudiusTrack[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];
  const data = await request<AudiusTrack[]>(
    `/tracks/search?query=${encodeURIComponent(cleanQuery)}&limit=20`
  );
  return data;
}

export async function getTrendingTracks(): Promise<AudiusTrack[]> {
  return request<AudiusTrack[]>("/tracks/trending?limit=20");
}

export function getTrackStreamUrl(trackId: string): string {
  return `${API_BASE}/tracks/${encodeURIComponent(trackId)}/stream?app_name=ROCK%20IT&api_key=${encodeURIComponent(API_KEY)}`;
}

export function getArtworkUrl(track: AudiusTrack): string | undefined {
  return track.artwork?.["480x480"] || track.artwork?.["150x150"] || track.artwork?.["1000x1000"];
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

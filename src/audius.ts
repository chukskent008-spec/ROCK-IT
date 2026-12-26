// Audius API client for ROCK IT.
// Only tracks explicitly marked downloadable are offered for offline saving.
const API_BASES = ["https://api.audius.co/v1", "https://discoveryprovider.audius.co/v1"];
const API_KEY = "0x7cfd491fe6d075840d72c05903a5e88e2cc7cc99";

export type AudiusTrack = {
  id: string;
  title: string;
  user?: { name?: string };
  artwork?: { "150x150"?: string; "480x480"?: string; "1000x1000"?: string };
  duration?: number;
  permalink?: string;
  is_downloadable?: boolean;
  is_streamable?: boolean;
  localUri?: string;
};

type ApiResponse<T> = { data?: T; errors?: Array<{ message?: string }> };

async function request<T>(path: string): Promise<T> {
  let lastError: Error = new Error("Audius is temporarily unavailable.");
  for (const base of API_BASES) {
    try {
      const response = await fetch(`${base}${path}`, {
        headers: { "x-api-key": API_KEY, Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`Music service returned ${response.status}.`);
      const payload = (await response.json()) as ApiResponse<T>;
      if (!payload.data) throw new Error(payload.errors?.[0]?.message || "No music results returned.");
      return payload.data;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Network request failed.");
    }
  }
  throw new Error(`Couldn't reach the music service. Check your internet and try again. (${lastError.message})`);
}

export async function searchTracks(query: string): Promise<AudiusTrack[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];
  const data = await request<AudiusTrack[]>(`/tracks/search?query=${encodeURIComponent(cleanQuery)}&sort_method=relevant&limit=30`);
  // Keep valid search matches visible; some Audius responses omit or misreport is_streamable.
  return data.filter(track => Boolean(track && track.id && track.title));
}

export async function getTrendingTracks(): Promise<AudiusTrack[]> {
  const data = await request<AudiusTrack[]>("/tracks/trending?limit=30");
  return data.filter(track => Boolean(track && track.id && track.title));
}

export function getTrackStreamUrl(trackId: string, fallback = false): string {
  const base = API_BASES[fallback ? 1 : 0];
  return `${base}/tracks/${encodeURIComponent(trackId)}/stream?app_name=ROCK%20IT&api_key=${encodeURIComponent(API_KEY)}`;
}

export function getTrackDownloadUrl(trackId: string, title: string): string {
  const filename = `${title.replace(/[^a-z0-9-_ ]/gi, "").trim() || "ROCK-IT-track"}.mp3`;
  return `${API_BASES[0]}/tracks/${encodeURIComponent(trackId)}/download?filename=${encodeURIComponent(filename)}&api_key=${encodeURIComponent(API_KEY)}`;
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

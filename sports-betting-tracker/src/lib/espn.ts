import { FETCH_HEADERS } from "./http";

export type SportKey = "nba" | "nfl" | "mlb";

const ESPN_PATHS: Record<SportKey, string> = {
  nba: "basketball/nba",
  nfl: "football/nfl",
  mlb: "baseball/mlb",
};

export interface EspnGame {
  espnEventId: string;
  sport: SportKey;
  date: string;
  homeTeam: string;
  awayTeam: string;
  homeAbbrev: string;
  awayAbbrev: string;
  venue: string | null;
  venueLat: number | null;
  venueLon: number | null;
  isIndoor: boolean;
  status: string;
  homeScore: number | null;
  awayScore: number | null;
}

// ESPN's public (unofficial) scoreboard endpoint. No API key required.
export async function fetchEspnScoreboard(
  sport: SportKey,
  yyyymmdd: string
): Promise<EspnGame[]> {
  const url = `https://site.api.espn.com/apis/site/v2/sports/${ESPN_PATHS[sport]}/scoreboard?dates=${yyyymmdd}`;
  const res = await fetch(url, { cache: "no-store", headers: FETCH_HEADERS });
  if (!res.ok) {
    throw new Error(`ESPN scoreboard fetch failed: ${res.status}`);
  }
  const data = await res.json();

  const events = data.events ?? [];
  const games: EspnGame[] = [];

  for (const event of events) {
    const competition = event.competitions?.[0];
    if (!competition) continue;

    const homeC = competition.competitors?.find((c: { homeAway: string }) => c.homeAway === "home");
    const awayC = competition.competitors?.find((c: { homeAway: string }) => c.homeAway === "away");
    if (!homeC || !awayC) continue;

    const venue = competition.venue;

    games.push({
      espnEventId: event.id,
      sport,
      date: event.date,
      homeTeam: homeC.team?.displayName ?? "Unknown",
      awayTeam: awayC.team?.displayName ?? "Unknown",
      homeAbbrev: homeC.team?.abbreviation ?? "",
      awayAbbrev: awayC.team?.abbreviation ?? "",
      venue: venue?.fullName ?? null,
      venueLat: venue?.address?.latitude ?? null,
      venueLon: venue?.address?.longitude ?? null,
      isIndoor: Boolean(venue?.indoor),
      status: competition.status?.type?.description ?? "Scheduled",
      homeScore: homeC.score != null ? Number(homeC.score) : null,
      awayScore: awayC.score != null ? Number(awayC.score) : null,
    });
  }

  return games;
}

export function todayYyyymmdd(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

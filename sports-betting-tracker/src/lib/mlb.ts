import { FETCH_HEADERS } from "./http";

export interface ProbablePitchers {
  homePitcher: string | null;
  awayPitcher: string | null;
}

// MLB Stats API is free, official, and requires no API key.
export async function fetchProbablePitchers(
  yyyyMmDd: string
): Promise<Map<string, ProbablePitchers>> {
  const url = `https://statsapi.mlb.com/api/v1/schedule?sportId=1&date=${yyyyMmDd}&hydrate=probablePitcher`;
  const res = await fetch(url, { cache: "no-store", headers: FETCH_HEADERS });
  if (!res.ok) return new Map();
  const data = await res.json();

  const result = new Map<string, ProbablePitchers>();
  const dates = data.dates ?? [];
  for (const d of dates) {
    for (const game of d.games ?? []) {
      const gamePk = String(game.gamePk);
      const home = game.teams?.home;
      const away = game.teams?.away;
      result.set(gamePk, {
        homePitcher: home?.probablePitcher?.fullName ?? null,
        awayPitcher: away?.probablePitcher?.fullName ?? null,
      });
    }
  }
  return result;
}

// Match ESPN's MLB event to an MLB Stats API gamePk by date + team names, since the
// two APIs use different IDs. Simpler: fetch schedule and match on home/away team names.
export interface MlbScheduleGame {
  gamePk: string;
  homeTeam: string;
  awayTeam: string;
  homePitcher: string | null;
  awayPitcher: string | null;
}

export async function fetchMlbScheduleWithPitchers(
  yyyyMmDd: string
): Promise<MlbScheduleGame[]> {
  const url = `https://statsapi.mlb.com/api/v1/schedule?sportId=1&date=${yyyyMmDd}&hydrate=probablePitcher`;
  const res = await fetch(url, { cache: "no-store", headers: FETCH_HEADERS });
  if (!res.ok) return [];
  const data = await res.json();

  const games: MlbScheduleGame[] = [];
  for (const d of data.dates ?? []) {
    for (const game of d.games ?? []) {
      const home = game.teams?.home;
      const away = game.teams?.away;
      games.push({
        gamePk: String(game.gamePk),
        homeTeam: home?.team?.name ?? "",
        awayTeam: away?.team?.name ?? "",
        homePitcher: home?.probablePitcher?.fullName ?? null,
        awayPitcher: away?.probablePitcher?.fullName ?? null,
      });
    }
  }
  return games;
}

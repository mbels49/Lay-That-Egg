import { NextRequest, NextResponse } from "next/server";
import db, { ensureSchema } from "@/lib/db";
import { fetchEspnScoreboard, todayYyyymmdd, type SportKey } from "@/lib/espn";
import { fetchMlbScheduleWithPitchers } from "@/lib/mlb";
import { fetchGameWeather } from "@/lib/weather";
import { getVenue } from "@/lib/venues";

// Pulls the day's schedule for a sport from ESPN, enriches MLB games with probable
// pitchers (MLB Stats API) and outdoor games with game-time weather (Open-Meteo),
// then upserts everything into the local SQLite store.
export async function POST(req: NextRequest) {
  await ensureSchema();
  const body = await req.json().catch(() => ({}));
  const sport = (body.sport ?? "mlb") as SportKey;
  const date: string = body.date ?? todayYyyymmdd();

  if (!["mlb", "nba", "nfl"].includes(sport)) {
    return NextResponse.json({ error: "Invalid sport" }, { status: 400 });
  }

  const espnGames = await fetchEspnScoreboard(sport, date);

  let mlbPitchers: Awaited<ReturnType<typeof fetchMlbScheduleWithPitchers>> = [];
  if (sport === "mlb") {
    const mlbDate = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
    mlbPitchers = await fetchMlbScheduleWithPitchers(mlbDate);
  }

  const upsertSql = `
    INSERT INTO games (
      id, sport, espn_event_id, game_date, home_team, away_team,
      home_abbrev, away_abbrev, venue, venue_lat, venue_lon, is_indoor,
      home_pitcher, away_pitcher, weather_json, status, home_score, away_score, updated_at
    ) VALUES (
      :id, :sport, :espn_event_id, :game_date, :home_team, :away_team,
      :home_abbrev, :away_abbrev, :venue, :venue_lat, :venue_lon, :is_indoor,
      :home_pitcher, :away_pitcher, :weather_json, :status, :home_score, :away_score, datetime('now')
    )
    ON CONFLICT(id) DO UPDATE SET
      status=excluded.status,
      home_score=excluded.home_score,
      away_score=excluded.away_score,
      home_pitcher=excluded.home_pitcher,
      away_pitcher=excluded.away_pitcher,
      weather_json=excluded.weather_json,
      updated_at=datetime('now')
  `;

  let synced = 0;

  for (const g of espnGames) {
    const id = `${sport}-${g.espnEventId}`;

    const venueInfo = getVenue(sport, g.homeAbbrev);
    const lat = g.venueLat ?? venueInfo?.lat ?? null;
    const lon = g.venueLon ?? venueInfo?.lon ?? null;
    const isIndoor = venueInfo ? venueInfo.indoor : g.isIndoor;

    let weatherJson: string | null = null;
    if (!isIndoor && lat != null && lon != null) {
      try {
        const weather = await fetchGameWeather(lat, lon, g.date);
        weatherJson = weather ? JSON.stringify(weather) : null;
      } catch {
        weatherJson = null;
      }
    }

    let homePitcher: string | null = null;
    let awayPitcher: string | null = null;
    if (sport === "mlb") {
      const match = mlbPitchers.find(
        (m) => m.homeTeam === g.homeTeam && m.awayTeam === g.awayTeam
      );
      homePitcher = match?.homePitcher ?? null;
      awayPitcher = match?.awayPitcher ?? null;
    }

    await db.execute({
      sql: upsertSql,
      args: {
        id,
        sport,
        espn_event_id: g.espnEventId,
        game_date: g.date,
        home_team: g.homeTeam,
        away_team: g.awayTeam,
        home_abbrev: g.homeAbbrev,
        away_abbrev: g.awayAbbrev,
        venue: g.venue,
        venue_lat: lat,
        venue_lon: lon,
        is_indoor: isIndoor ? 1 : 0,
        home_pitcher: homePitcher,
        away_pitcher: awayPitcher,
        weather_json: weatherJson,
        status: g.status,
        home_score: g.homeScore,
        away_score: g.awayScore,
      },
    });
    synced++;
  }

  return NextResponse.json({ synced, sport, date });
}

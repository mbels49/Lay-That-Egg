import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

// Returns every pick joined with its game info, ordered chronologically,
// so the client can build streak/head-to-head views without extra round trips.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sport = searchParams.get("sport");

  let query = `
    SELECT
      picks.id as pick_id,
      picks.sport,
      picks.bet_type,
      picks.selection,
      picks.line,
      picks.odds,
      picks.stake,
      picks.result,
      picks.reasoning,
      picks.created_at,
      games.id as game_id,
      games.game_date,
      games.home_team,
      games.away_team,
      games.home_abbrev,
      games.away_abbrev,
      games.is_indoor,
      games.weather_json,
      games.home_pitcher,
      games.away_pitcher,
      games.home_score,
      games.away_score
    FROM picks
    JOIN games ON games.id = picks.game_id
    WHERE 1=1
  `;
  const params: Record<string, string> = {};
  if (sport) {
    query += " AND picks.sport = @sport";
    params.sport = sport;
  }
  query += " ORDER BY games.game_date ASC";

  const rows = db.prepare(query).all(params);
  return NextResponse.json({ history: rows });
}

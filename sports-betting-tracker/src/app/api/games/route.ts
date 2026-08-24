import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sport = searchParams.get("sport");
  const date = searchParams.get("date"); // yyyymmdd prefix match

  let query = "SELECT * FROM games WHERE 1=1";
  const params: Record<string, string> = {};

  if (sport) {
    query += " AND sport = @sport";
    params.sport = sport;
  }
  if (date) {
    const iso = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
    query += " AND game_date LIKE @date";
    params.date = `${iso}%`;
  }
  query += " ORDER BY game_date ASC";

  const rows = db.prepare(query).all(params);
  return NextResponse.json({ games: rows });
}

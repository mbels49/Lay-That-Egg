import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { randomUUID } from "crypto";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const gameId = searchParams.get("gameId");
  const sport = searchParams.get("sport");

  let query = "SELECT * FROM picks WHERE 1=1";
  const params: Record<string, string> = {};
  if (gameId) {
    query += " AND game_id = @gameId";
    params.gameId = gameId;
  }
  if (sport) {
    query += " AND sport = @sport";
    params.sport = sport;
  }
  query += " ORDER BY created_at DESC";

  const rows = db.prepare(query).all(params);
  return NextResponse.json({ picks: rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { gameId, sport, betType, selection, line, odds, stake, reasoning } = body;

  if (!gameId || !sport || !betType || !selection) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const id = randomUUID();
  db.prepare(
    `INSERT INTO picks (id, game_id, sport, bet_type, selection, line, odds, stake, reasoning)
     VALUES (@id, @gameId, @sport, @betType, @selection, @line, @odds, @stake, @reasoning)`
  ).run({
    id,
    gameId,
    sport,
    betType,
    selection,
    line: line ?? null,
    odds: odds ?? null,
    stake: stake ?? null,
    reasoning: reasoning ?? null,
  });

  return NextResponse.json({ id });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, result } = body;
  if (!id || !result) {
    return NextResponse.json({ error: "Missing id or result" }, { status: 400 });
  }
  if (!["pending", "win", "loss", "push"].includes(result)) {
    return NextResponse.json({ error: "Invalid result" }, { status: 400 });
  }
  db.prepare("UPDATE picks SET result = @result WHERE id = @id").run({ id, result });
  return NextResponse.json({ ok: true });
}

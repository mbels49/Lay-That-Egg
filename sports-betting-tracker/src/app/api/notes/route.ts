import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { randomUUID } from "crypto";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const gameId = searchParams.get("gameId");
  if (!gameId) {
    return NextResponse.json({ error: "gameId required" }, { status: 400 });
  }
  const rows = db
    .prepare("SELECT * FROM notes WHERE game_id = @gameId ORDER BY created_at DESC")
    .all({ gameId });
  return NextResponse.json({ notes: rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { gameId, team, category, text } = body;
  if (!gameId || !category || !text) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  const id = randomUUID();
  db.prepare(
    `INSERT INTO notes (id, game_id, team, category, text)
     VALUES (@id, @gameId, @team, @category, @text)`
  ).run({ id, gameId, team: team ?? null, category, text });
  return NextResponse.json({ id });
}

"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import type { GameRow, NoteRow, PickRow, GameWeatherParsed } from "@/lib/types";

type Sport = "mlb" | "nba" | "nfl";

function todayYyyymmdd() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

export default function DashboardPage() {
  const [sport, setSport] = useState<Sport>("mlb");
  const [games, setGames] = useState<GameRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const loadGames = useCallback(async () => {
    setLoading(true);
    const date = todayYyyymmdd();
    const res = await fetch(`/api/games?sport=${sport}&date=${date}`);
    const data = await res.json();
    setGames(data.games ?? []);
    setLoading(false);
  }, [sport]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    loadGames();
  }, [loadGames]);

  async function handleSync() {
    setSyncing(true);
    const date = todayYyyymmdd();
    await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sport, date }),
    });
    await loadGames();
    setSyncing(false);
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 p-6">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Daily Slate</h1>
          <nav className="flex gap-2 text-sm">
            <Link href="/" className="px-3 py-1.5 rounded bg-neutral-800">Dashboard</Link>
            <Link href="/history" className="px-3 py-1.5 rounded hover:bg-neutral-800">History</Link>
          </nav>
        </header>

        <div className="flex items-center gap-2 mb-6">
          {(["mlb", "nba", "nfl"] as Sport[]).map((s) => (
            <button
              key={s}
              onClick={() => setSport(s)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium uppercase ${
                sport === s ? "bg-emerald-500 text-black" : "bg-neutral-800 text-neutral-300"
              }`}
            >
              {s}
            </button>
          ))}
          <button
            onClick={handleSync}
            disabled={syncing}
            className="ml-auto px-4 py-1.5 rounded-full text-sm font-medium bg-blue-600 disabled:opacity-50"
          >
            {syncing ? "Syncing…" : "Sync today's games"}
          </button>
        </div>

        {loading && <p className="text-neutral-400">Loading…</p>}
        {!loading && games.length === 0 && (
          <p className="text-neutral-400">
            No games loaded for today. Click &quot;Sync today&apos;s games&quot; to pull the schedule.
          </p>
        )}

        <div className="space-y-3">
          {games.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              expanded={expanded === g.id}
              onToggle={() => setExpanded(expanded === g.id ? null : g.id)}
            />
          ))}
        </div>
      </div>
    </main>
  );
}

function GameCard({
  game,
  expanded,
  onToggle,
}: {
  game: GameRow;
  expanded: boolean;
  onToggle: () => void;
}) {
  const weather: GameWeatherParsed | null = game.weather_json
    ? JSON.parse(game.weather_json)
    : null;

  return (
    <div className="bg-neutral-900 rounded-lg border border-neutral-800 overflow-hidden">
      <button onClick={onToggle} className="w-full text-left p-4 flex items-center gap-4">
        <div className="flex-1">
          <div className="font-semibold">
            {game.away_team} @ {game.home_team}
          </div>
          <div className="text-sm text-neutral-400">
            {new Date(game.game_date).toLocaleString()} · {game.venue ?? "TBD"} · {game.status}
          </div>
          {(game.home_pitcher || game.away_pitcher) && (
            <div className="text-sm text-neutral-400 mt-1">
              Pitchers: {game.away_pitcher ?? "TBD"} vs {game.home_pitcher ?? "TBD"}
            </div>
          )}
          {weather && !game.is_indoor && (
            <div className="text-sm text-amber-400 mt-1">
              {weather.condition ?? ""} · {weather.tempF != null ? `${Math.round(weather.tempF)}°F` : "?"} ·
              wind {weather.windMph != null ? `${Math.round(weather.windMph)}mph` : "?"}
              {weather.precipProbability != null ? ` · ${weather.precipProbability}% precip` : ""}
            </div>
          )}
          {game.is_indoor === 1 && (
            <div className="text-sm text-neutral-500 mt-1">Indoor venue — weather N/A</div>
          )}
        </div>
        {(game.home_score != null || game.away_score != null) && (
          <div className="text-lg font-mono">
            {game.away_score ?? "-"} : {game.home_score ?? "-"}
          </div>
        )}
      </button>

      {expanded && <GameDetail game={game} />}
    </div>
  );
}

function GameDetail({ game }: { game: GameRow }) {
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [picks, setPicks] = useState<PickRow[]>([]);
  const [noteText, setNoteText] = useState("");
  const [noteCategory, setNoteCategory] = useState<NoteRow["category"]>("injury");
  const [noteTeam, setNoteTeam] = useState("");

  const [betType, setBetType] = useState("moneyline");
  const [selection, setSelection] = useState("");
  const [line, setLine] = useState("");
  const [odds, setOdds] = useState("");
  const [stake, setStake] = useState("");
  const [reasoning, setReasoning] = useState("");

  const load = useCallback(async () => {
    const [notesRes, picksRes] = await Promise.all([
      fetch(`/api/notes?gameId=${game.id}`).then((r) => r.json()),
      fetch(`/api/picks?gameId=${game.id}`).then((r) => r.json()),
    ]);
    setNotes(notesRes.notes ?? []);
    setPicks(picksRes.picks ?? []);
  }, [game.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);

  async function addNote() {
    if (!noteText.trim()) return;
    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameId: game.id,
        team: noteTeam || null,
        category: noteCategory,
        text: noteText,
      }),
    });
    setNoteText("");
    load();
  }

  async function addPick() {
    if (!selection.trim()) return;
    await fetch("/api/picks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameId: game.id,
        sport: game.sport,
        betType,
        selection,
        line: line || null,
        odds: odds || null,
        stake: stake ? Number(stake) : null,
        reasoning: reasoning || null,
      }),
    });
    setSelection("");
    setLine("");
    setOdds("");
    setStake("");
    setReasoning("");
    load();
  }

  async function setPickResult(id: string, result: string) {
    await fetch("/api/picks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, result }),
    });
    load();
  }

  return (
    <div className="border-t border-neutral-800 p-4 space-y-6 bg-neutral-950/50">
      <section>
        <h3 className="font-semibold mb-2 text-sm uppercase tracking-wide text-neutral-400">
          Notes (injury / illness / matchup edges)
        </h3>
        <div className="space-y-1 mb-2">
          {notes.map((n) => (
            <div key={n.id} className="text-sm bg-neutral-900 rounded px-3 py-2">
              <span className="uppercase text-xs text-neutral-500 mr-2">{n.category}</span>
              {n.team && <span className="text-neutral-400 mr-1">[{n.team}]</span>}
              {n.text}
            </div>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={noteCategory}
            onChange={(e) => setNoteCategory(e.target.value as NoteRow["category"])}
            className="bg-neutral-800 rounded px-2 py-1 text-sm"
          >
            <option value="injury">Injury</option>
            <option value="illness">Illness</option>
            <option value="weather">Weather</option>
            <option value="matchup">Matchup</option>
            <option value="other">Other</option>
          </select>
          <input
            placeholder="Team (optional)"
            value={noteTeam}
            onChange={(e) => setNoteTeam(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm w-32"
          />
          <input
            placeholder="e.g. starting C is battling flu, backup catching tonight"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm flex-1 min-w-[200px]"
          />
          <button onClick={addNote} className="bg-neutral-700 rounded px-3 py-1 text-sm">
            Add note
          </button>
        </div>
      </section>

      <section>
        <h3 className="font-semibold mb-2 text-sm uppercase tracking-wide text-neutral-400">
          Picks
        </h3>
        <div className="space-y-1 mb-2">
          {picks.map((p) => (
            <div
              key={p.id}
              className="text-sm bg-neutral-900 rounded px-3 py-2 flex items-center gap-2"
            >
              <span className="flex-1">
                {p.bet_type}: {p.selection} {p.line ?? ""} {p.odds ?? ""}
                {p.stake ? ` · $${p.stake}` : ""}
              </span>
              <select
                value={p.result}
                onChange={(e) => setPickResult(p.id, e.target.value)}
                className={`bg-neutral-800 rounded px-2 py-0.5 text-xs ${
                  p.result === "win"
                    ? "text-emerald-400"
                    : p.result === "loss"
                    ? "text-red-400"
                    : p.result === "push"
                    ? "text-neutral-400"
                    : "text-amber-400"
                }`}
              >
                <option value="pending">Pending</option>
                <option value="win">Win</option>
                <option value="loss">Loss</option>
                <option value="push">Push</option>
              </select>
            </div>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={betType}
            onChange={(e) => setBetType(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm"
          >
            <option value="moneyline">Moneyline</option>
            <option value="spread">Spread</option>
            <option value="total">Total (O/U)</option>
            <option value="prop">Prop</option>
          </select>
          <input
            placeholder="Selection (e.g. Yankees ML)"
            value={selection}
            onChange={(e) => setSelection(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm w-44"
          />
          <input
            placeholder="Line"
            value={line}
            onChange={(e) => setLine(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm w-20"
          />
          <input
            placeholder="Odds"
            value={odds}
            onChange={(e) => setOdds(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm w-20"
          />
          <input
            placeholder="Stake $"
            value={stake}
            onChange={(e) => setStake(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm w-20"
          />
          <input
            placeholder="Reasoning"
            value={reasoning}
            onChange={(e) => setReasoning(e.target.value)}
            className="bg-neutral-800 rounded px-2 py-1 text-sm flex-1 min-w-[160px]"
          />
          <button onClick={addPick} className="bg-emerald-600 rounded px-3 py-1 text-sm">
            Add pick
          </button>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import type { GameRow, PickRow } from "@/lib/types";

type Sport = "mlb" | "nba" | "nfl";

interface HistoryRow extends PickRow {
  pick_id: string;
  game_id: string;
  game_date: string;
  home_team: string;
  away_team: string;
  home_abbrev: string | null;
  away_abbrev: string | null;
  is_indoor: number;
  weather_json: string | null;
  home_pitcher: string | null;
  away_pitcher: string | null;
  home_score: number | null;
  away_score: number | null;
}

function resultColor(result: string) {
  if (result === "win") return "bg-emerald-500";
  if (result === "loss") return "bg-red-500";
  if (result === "push") return "bg-neutral-500";
  return "bg-amber-500/60";
}

export default function HistoryPage() {
  const [sport, setSport] = useState<Sport>("mlb");
  const [games, setGames] = useState<GameRow[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [team, setTeam] = useState<string>("");
  const [opponent, setOpponent] = useState<string>("");

  const loadAll = useCallback(async () => {
    const [gamesRes, historyRes] = await Promise.all([
      fetch(`/api/games?sport=${sport}`).then((r) => r.json()),
      fetch(`/api/history?sport=${sport}`).then((r) => r.json()),
    ]);
    setGames(gamesRes.games ?? []);
    setHistory(historyRes.history ?? []);
  }, [sport]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    loadAll();
  }, [loadAll]);

  const teamNames = useMemo(() => {
    const names = new Set<string>();
    games.forEach((g) => {
      names.add(g.home_team);
      names.add(g.away_team);
    });
    return Array.from(names).sort();
  }, [games]);

  // Sequential W/L strip for the selected team, derived from actual final scores
  // (not from bets) — this is the "roulette history" pattern view.
  const teamGameLog = useMemo(() => {
    if (!team) return [];
    return games
      .filter((g) => g.home_team === team || g.away_team === team)
      .filter((g) => isFinal(g) && g.home_score != null && g.away_score != null)
      .sort((a, b) => a.game_date.localeCompare(b.game_date))
      .map((g) => {
        const isHome = g.home_team === team;
        const teamScore = isHome ? g.home_score! : g.away_score!;
        const oppScore = isHome ? g.away_score! : g.home_score!;
        const opp = isHome ? g.away_team : g.home_team;
        const outcome = teamScore > oppScore ? "W" : teamScore < oppScore ? "L" : "T";
        return { game: g, opp, outcome, isHome };
      });
  }, [games, team]);

  const currentStreak = useMemo(() => {
    if (teamGameLog.length === 0) return null;
    const last = teamGameLog[teamGameLog.length - 1].outcome;
    let count = 0;
    for (let i = teamGameLog.length - 1; i >= 0; i--) {
      if (teamGameLog[i].outcome === last) count++;
      else break;
    }
    return { outcome: last, count };
  }, [teamGameLog]);

  const headToHead = useMemo(() => {
    if (!team || !opponent) return [];
    return games
      .filter(
        (g) =>
          (g.home_team === team && g.away_team === opponent) ||
          (g.home_team === opponent && g.away_team === team)
      )
      .filter((g) => isFinal(g) && g.home_score != null && g.away_score != null)
      .sort((a, b) => a.game_date.localeCompare(b.game_date));
  }, [games, team, opponent]);

  const pickStats = useMemo(() => {
    const settled = history.filter((h) => h.result !== "pending");
    const wins = settled.filter((h) => h.result === "win").length;
    const losses = settled.filter((h) => h.result === "loss").length;
    const pushes = settled.filter((h) => h.result === "push").length;

    const byWeather: Record<string, { w: number; l: number }> = {};
    for (const h of settled) {
      if (h.result === "push") continue;
      const key = h.is_indoor ? "Indoor" : parseCondition(h.weather_json) ?? "Unknown outdoor";
      byWeather[key] = byWeather[key] ?? { w: 0, l: 0 };
      if (h.result === "win") byWeather[key].w++;
      if (h.result === "loss") byWeather[key].l++;
    }

    const byBetType: Record<string, { w: number; l: number }> = {};
    for (const h of settled) {
      if (h.result === "push") continue;
      byBetType[h.bet_type] = byBetType[h.bet_type] ?? { w: 0, l: 0 };
      if (h.result === "win") byBetType[h.bet_type].w++;
      if (h.result === "loss") byBetType[h.bet_type].l++;
    }

    return { wins, losses, pushes, total: settled.length, byWeather, byBetType };
  }, [history]);

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 p-6">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">History &amp; Patterns</h1>
          <nav className="flex gap-2 text-sm">
            <Link href="/" className="px-3 py-1.5 rounded hover:bg-neutral-800">Dashboard</Link>
            <Link href="/history" className="px-3 py-1.5 rounded bg-neutral-800">History</Link>
          </nav>
        </header>

        <div className="flex gap-2 mb-6">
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
        </div>

        {/* Team streak strip */}
        <section className="bg-neutral-900 rounded-lg border border-neutral-800 p-4 mb-6">
          <h2 className="font-semibold mb-3">Team Win/Loss History</h2>
          <div className="flex gap-2 mb-3 flex-wrap">
            <select
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              className="bg-neutral-800 rounded px-2 py-1 text-sm"
            >
              <option value="">Select a team…</option>
              {teamNames.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {currentStreak && (
              <span
                className={`px-3 py-1 rounded text-sm font-semibold ${
                  currentStreak.outcome === "W" ? "bg-emerald-600" : "bg-red-600"
                }`}
              >
                Current streak: {currentStreak.count}{currentStreak.outcome}
              </span>
            )}
          </div>

          {team && teamGameLog.length === 0 && (
            <p className="text-neutral-500 text-sm">No completed games synced for {team} yet.</p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {teamGameLog.map(({ game, opp, outcome, isHome }) => (
              <div
                key={game.id}
                title={`${outcome} ${isHome ? "vs" : "@"} ${opp} — ${new Date(
                  game.game_date
                ).toLocaleDateString()}`}
                className={`w-9 h-9 rounded flex items-center justify-center text-xs font-bold ${
                  outcome === "W"
                    ? "bg-emerald-500 text-black"
                    : outcome === "L"
                    ? "bg-red-500 text-black"
                    : "bg-neutral-600"
                }`}
              >
                {outcome}
              </div>
            ))}
          </div>
        </section>

        {/* Head to head */}
        {team && (
          <section className="bg-neutral-900 rounded-lg border border-neutral-800 p-4 mb-6">
            <h2 className="font-semibold mb-3">Head-to-Head</h2>
            <select
              value={opponent}
              onChange={(e) => setOpponent(e.target.value)}
              className="bg-neutral-800 rounded px-2 py-1 text-sm mb-3"
            >
              <option value="">Select opponent…</option>
              {teamNames
                .filter((t) => t !== team)
                .map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
            </select>
            {opponent && headToHead.length === 0 && (
              <p className="text-neutral-500 text-sm">No synced matchups between these teams.</p>
            )}
            <div className="space-y-1">
              {headToHead.map((g) => {
                const teamWon =
                  (g.home_team === team && g.home_score! > g.away_score!) ||
                  (g.away_team === team && g.away_score! > g.home_score!);
                return (
                  <div
                    key={g.id}
                    className={`text-sm px-3 py-1.5 rounded ${
                      teamWon ? "bg-emerald-500/20" : "bg-red-500/20"
                    }`}
                  >
                    {new Date(g.game_date).toLocaleDateString()} — {g.away_team} {g.away_score} @{" "}
                    {g.home_team} {g.home_score}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Picks performance */}
        <section className="bg-neutral-900 rounded-lg border border-neutral-800 p-4">
          <h2 className="font-semibold mb-3">Your Pick Performance</h2>
          <div className="flex gap-1.5 flex-wrap mb-4">
            {history.map((h) => (
              <div
                key={h.pick_id}
                title={`${h.selection} (${h.result}) — ${new Date(h.game_date).toLocaleDateString()}`}
                className={`w-8 h-8 rounded ${resultColor(h.result)}`}
              />
            ))}
          </div>
          {pickStats.total === 0 ? (
            <p className="text-neutral-500 text-sm">No settled picks yet.</p>
          ) : (
            <p className="text-sm text-neutral-300 mb-4">
              Record: {pickStats.wins}-{pickStats.losses}
              {pickStats.pushes ? `-${pickStats.pushes}` : ""} (
              {((pickStats.wins / Math.max(1, pickStats.wins + pickStats.losses)) * 100).toFixed(1)}
              % win rate)
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm uppercase text-neutral-400 mb-2">By weather</h3>
              {Object.entries(pickStats.byWeather).map(([k, v]) => (
                <StatBar key={k} label={k} w={v.w} l={v.l} />
              ))}
            </div>
            <div>
              <h3 className="text-sm uppercase text-neutral-400 mb-2">By bet type</h3>
              {Object.entries(pickStats.byBetType).map(([k, v]) => (
                <StatBar key={k} label={k} w={v.w} l={v.l} />
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function isFinal(g: GameRow): boolean {
  return (g.status ?? "").toLowerCase().includes("final");
}

function parseCondition(weatherJson: string | null): string | null {
  if (!weatherJson) return null;
  try {
    const w = JSON.parse(weatherJson);
    return w.condition ?? null;
  } catch {
    return null;
  }
}

function StatBar({ label, w, l }: { label: string; w: number; l: number }) {
  const total = w + l;
  const pct = total > 0 ? (w / total) * 100 : 0;
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs text-neutral-400 mb-0.5">
        <span>{label}</span>
        <span>
          {w}-{l} ({pct.toFixed(0)}%)
        </span>
      </div>
      <div className="h-2 bg-neutral-800 rounded overflow-hidden">
        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

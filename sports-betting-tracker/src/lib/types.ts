export interface GameRow {
  id: string;
  sport: "mlb" | "nba" | "nfl";
  espn_event_id: string | null;
  game_date: string;
  home_team: string;
  away_team: string;
  home_abbrev: string | null;
  away_abbrev: string | null;
  venue: string | null;
  venue_lat: number | null;
  venue_lon: number | null;
  is_indoor: number;
  home_pitcher: string | null;
  away_pitcher: string | null;
  weather_json: string | null;
  status: string | null;
  home_score: number | null;
  away_score: number | null;
  updated_at: string;
}

export interface PickRow {
  id: string;
  game_id: string;
  sport: "mlb" | "nba" | "nfl";
  bet_type: string;
  selection: string;
  line: string | null;
  odds: string | null;
  stake: number | null;
  result: "pending" | "win" | "loss" | "push";
  reasoning: string | null;
  created_at: string;
}

export interface NoteRow {
  id: string;
  game_id: string;
  team: string | null;
  category: "injury" | "illness" | "weather" | "matchup" | "other";
  text: string;
  created_at: string;
}

export interface GameWeatherParsed {
  tempF: number | null;
  windMph: number | null;
  windDirection: number | null;
  precipProbability: number | null;
  condition: string | null;
}

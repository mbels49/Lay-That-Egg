// Static venue lookup so we can pull game-time weather without a geocoding API.
// Coordinates are for the stadium/ballpark; indoor venues don't need weather.
export interface VenueInfo {
  lat: number;
  lon: number;
  indoor: boolean; // fixed or retractable roof (retractable treated as indoor by default)
}

// Keyed by home-team ESPN abbreviation.
export const MLB_VENUES: Record<string, VenueInfo> = {
  ARI: { lat: 33.4455, lon: -112.0667, indoor: true }, // Chase Field (retractable, usually closed)
  ATL: { lat: 33.8907, lon: -84.468, indoor: false },
  BAL: { lat: 39.2839, lon: -76.6217, indoor: false },
  BOS: { lat: 42.3467, lon: -71.0972, indoor: false },
  CHC: { lat: 41.9484, lon: -87.6553, indoor: false },
  CWS: { lat: 41.83, lon: -87.6338, indoor: false },
  CIN: { lat: 39.0979, lon: -84.5066, indoor: false },
  CLE: { lat: 41.4962, lon: -81.6852, indoor: false },
  COL: { lat: 39.7559, lon: -104.9942, indoor: false },
  DET: { lat: 42.339, lon: -83.0485, indoor: false },
  HOU: { lat: 29.7573, lon: -95.3555, indoor: true }, // Minute Maid (retractable)
  KC: { lat: 39.0517, lon: -94.4803, indoor: false },
  LAA: { lat: 33.8003, lon: -117.8827, indoor: false },
  LAD: { lat: 34.0739, lon: -118.24, indoor: false },
  MIA: { lat: 25.7781, lon: -80.2196, indoor: true }, // loanDepot park (retractable, usually closed)
  MIL: { lat: 43.028, lon: -87.9712, indoor: true }, // American Family Field (retractable)
  MIN: { lat: 44.9817, lon: -93.2777, indoor: false },
  NYM: { lat: 40.7571, lon: -73.8458, indoor: false },
  NYY: { lat: 40.8296, lon: -73.9262, indoor: false },
  OAK: { lat: 37.7516, lon: -122.2005, indoor: false },
  ATH: { lat: 37.7516, lon: -122.2005, indoor: false }, // Athletics (relocated branding)
  PHI: { lat: 39.9061, lon: -75.1665, indoor: false },
  PIT: { lat: 40.4469, lon: -80.0057, indoor: false },
  SD: { lat: 32.7073, lon: -117.1566, indoor: false },
  SF: { lat: 37.7786, lon: -122.3893, indoor: false },
  SEA: { lat: 47.5914, lon: -122.3325, indoor: true }, // T-Mobile Park (retractable)
  STL: { lat: 38.6226, lon: -90.1928, indoor: false },
  TB: { lat: 27.7683, lon: -82.6534, indoor: true }, // Tropicana Field (fixed dome)
  TEX: { lat: 32.7473, lon: -97.0842, indoor: true }, // Globe Life Field (retractable)
  TOR: { lat: 43.6414, lon: -79.3894, indoor: true }, // Rogers Centre (retractable)
  WSH: { lat: 38.873, lon: -77.0074, indoor: false },
};

// NFL venues where weather actually matters (open-air stadiums). Dome/retractable teams omitted
// (weather is irrelevant for them, so no lookup needed).
export const NFL_VENUES: Record<string, VenueInfo> = {
  BUF: { lat: 42.7738, lon: -78.787, indoor: false },
  MIA: { lat: 25.958, lon: -80.2389, indoor: false },
  NE: { lat: 42.0909, lon: -71.2643, indoor: false },
  NYJ: { lat: 40.8135, lon: -74.0745, indoor: false },
  NYG: { lat: 40.8135, lon: -74.0745, indoor: false },
  BAL: { lat: 39.278, lon: -76.6227, indoor: false },
  CIN: { lat: 39.095, lon: -84.516, indoor: false },
  CLE: { lat: 41.5061, lon: -81.6995, indoor: false },
  PIT: { lat: 40.4468, lon: -80.0158, indoor: false },
  DEN: { lat: 39.7439, lon: -105.02, indoor: false },
  KC: { lat: 39.0489, lon: -94.4839, indoor: false },
  LAC: { lat: 33.9535, lon: -118.3392, indoor: false },
  LAR: { lat: 33.9535, lon: -118.3392, indoor: false },
  LV: { lat: 36.0909, lon: -115.1833, indoor: true },
  CHI: { lat: 41.8623, lon: -87.6167, indoor: false },
  GB: { lat: 44.5013, lon: -88.0622, indoor: false },
  MIN: { lat: 44.9738, lon: -93.258, indoor: true },
  DET: { lat: 42.34, lon: -83.0456, indoor: true },
  JAX: { lat: 30.3239, lon: -81.6373, indoor: false },
  TEN: { lat: 36.1665, lon: -86.7713, indoor: false },
  IND: { lat: 39.7601, lon: -86.1639, indoor: true },
  HOU: { lat: 29.6847, lon: -95.4107, indoor: true },
  PHI: { lat: 39.9008, lon: -75.1675, indoor: false },
  DAL: { lat: 32.7473, lon: -97.0945, indoor: true },
  WSH: { lat: 38.9078, lon: -76.8645, indoor: false },
  CAR: { lat: 35.2258, lon: -80.8528, indoor: false },
  ATL: { lat: 33.7554, lon: -84.4008, indoor: true },
  NO: { lat: 29.9509, lon: -90.0815, indoor: true },
  TB: { lat: 27.9759, lon: -82.5033, indoor: false },
  ARI: { lat: 33.5276, lon: -112.2626, indoor: true },
  SF: { lat: 37.713, lon: -122.386, indoor: false },
  SEA: { lat: 47.5952, lon: -122.3316, indoor: false },
};

export function getVenue(
  sport: "mlb" | "nfl" | "nba",
  homeAbbrev: string
): VenueInfo | null {
  if (sport === "mlb") return MLB_VENUES[homeAbbrev] ?? null;
  if (sport === "nfl") return NFL_VENUES[homeAbbrev] ?? null;
  return null; // NBA is always indoor, weather never applies
}

import { FETCH_HEADERS } from "./http";

export interface GameWeather {
  tempF: number | null;
  windMph: number | null;
  windDirection: number | null;
  precipProbability: number | null;
  condition: string | null;
}

// Open-Meteo is free and requires no API key.
export async function fetchGameWeather(
  lat: number,
  lon: number,
  isoDateTime: string
): Promise<GameWeather | null> {
  const date = isoDateTime.slice(0, 10);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&hourly=temperature_2m,precipitation_probability,windspeed_10m,winddirection_10m,weathercode` +
    `&temperature_unit=fahrenheit&windspeed_unit=mph&start_date=${date}&end_date=${date}&timezone=auto`;

  const res = await fetch(url, { cache: "no-store", headers: FETCH_HEADERS });
  if (!res.ok) return null;
  const data = await res.json();

  const times: string[] = data.hourly?.time ?? [];
  if (times.length === 0) return null;

  const target = new Date(isoDateTime).getTime();
  let bestIdx = 0;
  let bestDiff = Infinity;
  times.forEach((t, i) => {
    const diff = Math.abs(new Date(t).getTime() - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  });

  return {
    tempF: data.hourly.temperature_2m?.[bestIdx] ?? null,
    windMph: data.hourly.windspeed_10m?.[bestIdx] ?? null,
    windDirection: data.hourly.winddirection_10m?.[bestIdx] ?? null,
    precipProbability: data.hourly.precipitation_probability?.[bestIdx] ?? null,
    condition: weatherCodeToText(data.hourly.weathercode?.[bestIdx]),
  };
}

function weatherCodeToText(code: number | undefined): string | null {
  if (code == null) return null;
  const map: Record<number, string> = {
    0: "Clear",
    1: "Mostly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm w/ hail",
    99: "Thunderstorm w/ hail",
  };
  return map[code] ?? "Unknown";
}

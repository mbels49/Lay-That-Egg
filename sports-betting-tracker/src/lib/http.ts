// Some public APIs (e.g. ESPN's scoreboard) reject requests carrying the bare
// default fetch User-Agent, so every outbound call sets one explicitly.
export const FETCH_HEADERS = {
  "User-Agent": "curl/8.5.0",
} as const;

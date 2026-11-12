const WATCHLIST_KEY = "assistant_watchlist_v1";

export async function readWatchlist(): Promise<string[]> {
  const result = await chrome.storage.local.get(WATCHLIST_KEY);
  const stored = result[WATCHLIST_KEY];
  return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string") : [];
}

export async function writeWatchlist(symbols: string[]): Promise<void> {
  await chrome.storage.local.set({ [WATCHLIST_KEY]: Array.from(new Set(symbols)) });
}

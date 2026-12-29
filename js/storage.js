const FAVORITES_KEY = "dev_radar_favorites";
const HISTORY_KEY = "dev_radar_history";
const MAX_HISTORY = 5;

export function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveFavorites(favorites) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

export function addToHistory(term) {
  const clean = term.trim();
  if (!clean) return loadHistory();

  const updated = [clean, ...loadHistory().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
    0,
    MAX_HISTORY
  );
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}

export function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function exportFavoritesAsJson(favorites) {
  downloadFile(JSON.stringify(favorites, null, 2), "dev-radar-favoritos.json", "application/json");
}

export function exportFavoritesAsCsv(favorites) {
  const header = ["id", "type", "title", "subtitle", "url"];
  const rows = favorites.map((item) =>
    [item.id, item.type, item.title, item.subtitle, item.url]
      .map((val) => `"${String(val || "").replace(/"/g, '""')}"`)
      .join(",")
  );
  const csv = [header.join(","), ...rows].join("\n");
  downloadFile(csv, "dev-radar-favoritos.csv", "text/csv;charset=utf-8;");
}
const memoryCache = new Map();
const CACHE_PREFIX = "dev_radar_cache:";
let activeController = null;

function getFromCache(key) {
  if (memoryCache.has(key)) return memoryCache.get(key);
  try {
    const saved = sessionStorage.getItem(CACHE_PREFIX + key);
    if (saved) {
      const parsed = JSON.parse(saved);
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function setInCache(key, value) {
  memoryCache.set(key, value);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignora limite de quota do sessionStorage
  }
}

function buildSortParam(type, sort) {
  if (sort === "best-match") return "";
  if (type === "repositories") {
    if (sort === "stars") return "&sort=stars&order=desc";
    if (sort === "updated") return "&sort=updated&order=desc";
  }
  if (type === "users") {
    if (sort === "stars") return "&sort=repositories&order=desc";
    if (sort === "updated") return "&sort=joined&order=desc";
  }
  return "";
}

export function normalizeItems(rawItems, type) {
  if (type === "users") {
    return rawItems.map((user) => ({
      id: `user-${user.id}`,
      type: "users",
      key: user.login,
      title: user.login,
      subtitle: "Desenvolvedor",
      description: "Clique em Detalhes para ver seguidores, bio e repositórios públicos.",
      avatar: user.avatar_url,
      url: user.html_url,
    }));
  }

  return rawItems.map((repo) => ({
    id: `repo-${repo.id}`,
    type: "repositories",
    key: repo.full_name,
    title: repo.full_name,
    subtitle: `★ ${repo.stargazers_count} • ${repo.language || "Sem linguagem"}`,
    description: repo.description || "Repositório sem descrição.",
    avatar: repo.owner?.avatar_url || "",
    url: repo.html_url,
  }));
}

export async function searchGitHub({ query, type, sort, language, page, perPage = 12 }) {
  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();

  const fullQuery =
    type === "repositories" && language ? `${query} language:${language}` : query;
  const sortParam = buildSortParam(type, sort);
  const endpoint = `https://api.github.com/search/${type}?q=${encodeURIComponent(
    fullQuery
  )}&per_page=${perPage}&page=${page}${sortParam}`;

  const cached = getFromCache(endpoint);
  if (cached) {
    return { ...cached, fromCache: true };
  }

  const response = await fetch(endpoint, { signal: activeController.signal });
  if (!response.ok) {
    throw new Error(`Erro da API (${response.status}). Aguarde um instante e tente novamente.`);
  }

  const data = await response.json();
  const payload = {
    totalCount: data.total_count || 0,
    items: normalizeItems(data.items || [], type),
  };

  setInCache(endpoint, payload);
  return { ...payload, fromCache: false };
}

export async function fetchDetails(item) {
  const endpoint =
    item.type === "users"
      ? `https://api.github.com/users/${encodeURIComponent(item.key)}`
      : `https://api.github.com/repos/${item.key}`;

  const cached = getFromCache(endpoint);
  if (cached) return cached;

  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`Não foi possível carregar detalhes (${response.status}).`);
  }

  const data = await response.json();
  setInCache(endpoint, data);
  return data;
}
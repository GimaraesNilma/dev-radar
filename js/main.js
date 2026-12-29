import {
  loadFavorites,
  saveFavorites,
  loadHistory,
  addToHistory,
  exportFavoritesAsJson,
  exportFavoritesAsCsv,
} from "./storage.js";
import { searchGitHub, fetchDetails } from "./api.js";
import { renderSkeletons, renderHistory, renderCards, renderModalContent } from "./ui.js";

const searchInput = document.getElementById("searchInput");
const typeSelect = document.getElementById("typeSelect");
const languageInput = document.getElementById("languageInput");
const sortSelect = document.getElementById("sortSelect");
const favoritesToggle = document.getElementById("favoritesToggle");
const favCount = document.getElementById("favCount");
const recentContainer = document.getElementById("recentContainer");
const recentList = document.getElementById("recentList");
const exportBar = document.getElementById("exportBar");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const statusMessage = document.getElementById("statusMessage");
const resultsGrid = document.getElementById("resultsGrid");
const paginationBar = document.getElementById("paginationBar");
const prevPageBtn = document.getElementById("prevPageBtn");
const nextPageBtn = document.getElementById("nextPageBtn");
const pageIndicator = document.getElementById("pageIndicator");
const detailModal = document.getElementById("detailModal");
const modalBody = document.getElementById("modalBody");
const closeModalBtn = document.getElementById("closeModalBtn");

const PER_PAGE = 12;
const GITHUB_SEARCH_MAX_RESULTS = 1000;

let favorites = loadFavorites();
let history = loadHistory();
let showingFavorites = false;
let currentPage = 1;
let totalPages = 1;
let debounceTimer = null;

function setStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle("error", isError);
}

function updateFavCount() {
  favCount.textContent = favorites.length;
}

function updateLanguageVisibility() {
  languageInput.hidden = typeSelect.value !== "repositories";
}

function isFavorite(id) {
  return favorites.some((item) => item.id === id);
}

function toggleFavorite(item) {
  let saved = false;
  if (isFavorite(item.id)) {
    favorites = favorites.filter((fav) => fav.id !== item.id);
  } else {
    favorites.unshift(item);
    saved = true;
  }
  saveFavorites(favorites);
  updateFavCount();

  if (showingFavorites) {
    renderFavoritesView();
  }
  return saved;
}

function syncUrlParams(query, type, sort, language, page) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (type) params.set("type", type);
  if (sort && sort !== "best-match") params.set("sort", sort);
  if (type === "repositories" && language) params.set("lang", language);
  if (page > 1) params.set("page", String(page));

  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState({}, "", nextUrl);
}

function updatePagination(totalCount, itemsLength) {
  if (showingFavorites || itemsLength === 0) {
    paginationBar.hidden = true;
    return;
  }
  const capped = Math.min(totalCount, GITHUB_SEARCH_MAX_RESULTS);
  totalPages = Math.max(1, Math.ceil(capped / PER_PAGE));
  paginationBar.hidden = false;
  pageIndicator.textContent = `Página ${currentPage} de ${totalPages}`;
  prevPageBtn.disabled = currentPage <= 1;
  nextPageBtn.disabled = currentPage >= totalPages;
}

async function openDetailsModal(item) {
  detailModal.hidden = false;
  modalBody.innerHTML = `<p class="status-message">Carregando detalhes...</p>`;
  try {
    const details = await fetchDetails(item);
    renderModalContent(modalBody, item, details);
  } catch (error) {
    modalBody.innerHTML = `<p class="status-message error">${error.message}</p>`;
  }
}

function renderFavoritesView() {
  paginationBar.hidden = true;
  exportBar.hidden = favorites.length === 0;

  if (!favorites.length) {
    resultsGrid.innerHTML = "";
    setStatus("Você ainda não salvou nenhum item nos favoritos.");
    return;
  }

  setStatus(`${favorites.length} favorito(s) salvo(s).`);
  renderCards(resultsGrid, favorites, {
    isFavorite,
    onToggleFav: toggleFavorite,
    onOpenDetails: openDetailsModal,
  });
}

function refreshHistoryUI() {
  renderHistory(recentList, recentContainer, history, (term) => {
    searchInput.value = term;
    currentPage = 1;
    performSearch();
  });
}

async function performSearch() {
  const query = searchInput.value.trim();
  const type = typeSelect.value;
  const sort = sortSelect.value;
  const language = languageInput.value.trim();

  showingFavorites = false;
  favoritesToggle.classList.remove("active");
  exportBar.hidden = true;
  updateLanguageVisibility();
  syncUrlParams(query, type, sort, language, currentPage);

  if (!query) {
    resultsGrid.innerHTML = "";
    paginationBar.hidden = true;
    setStatus("Digite um termo acima para pesquisar no GitHub.");
    return;
  }

  history = addToHistory(query);
  refreshHistoryUI();

  setStatus("Pesquisando na API do GitHub...");
  paginationBar.hidden = true;
  renderSkeletons(resultsGrid);

  try {
    const { totalCount, items, fromCache } = await searchGitHub({
      query,
      type,
      sort,
      language,
      page: currentPage,
      perPage: PER_PAGE,
    });

    if (!items.length) {
      resultsGrid.innerHTML = "";
      setStatus("Nenhum resultado encontrado para esta pesquisa.");
      return;
    }

    const cacheLabel = fromCache ? " • carregado do cache" : "";
    setStatus(
      `${totalCount.toLocaleString("pt-BR")} resultado(s) encontrado(s) (página ${currentPage})${cacheLabel}.`
    );
    renderCards(resultsGrid, items, {
      isFavorite,
      onToggleFav: toggleFavorite,
      onOpenDetails: openDetailsModal,
    });
    updatePagination(totalCount, items.length);
  } catch (error) {
    if (error.name === "AbortError") return;
    resultsGrid.innerHTML = "";
    setStatus(error.message || "Falha ao conectar à API do GitHub.", true);
  }
}

searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    currentPage = 1;
    performSearch();
  }, 450);
});

languageInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    currentPage = 1;
    performSearch();
  }, 450);
});

typeSelect.addEventListener("change", () => {
  currentPage = 1;
  updateLanguageVisibility();
  performSearch();
});

sortSelect.addEventListener("change", () => {
  currentPage = 1;
  performSearch();
});

prevPageBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    performSearch();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

nextPageBtn.addEventListener("click", () => {
  if (currentPage < totalPages) {
    currentPage += 1;
    performSearch();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

favoritesToggle.addEventListener("click", () => {
  showingFavorites = !showingFavorites;
  favoritesToggle.classList.toggle("active", showingFavorites);
  if (showingFavorites) {
    renderFavoritesView();
  } else {
    performSearch();
  }
});

exportJsonBtn.addEventListener("click", () => exportFavoritesAsJson(favorites));
exportCsvBtn.addEventListener("click", () => exportFavoritesAsCsv(favorites));

closeModalBtn.addEventListener("click", () => (detailModal.hidden = true));
detailModal.addEventListener("click", (event) => {
  if (event.target === detailModal) detailModal.hidden = true;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") detailModal.hidden = true;
});

// Inicialização
updateFavCount();
refreshHistoryUI();
const params = new URLSearchParams(window.location.search);
if (params.get("type")) typeSelect.value = params.get("type");
if (params.get("sort")) sortSelect.value = params.get("sort");
if (params.get("lang")) languageInput.value = params.get("lang");
const parsedPage = Number.parseInt(params.get("page") || "1", 10);
if (!Number.isNaN(parsedPage) && parsedPage > 0) currentPage = parsedPage;
updateLanguageVisibility();

if (params.get("q")) {
  searchInput.value = params.get("q");
  performSearch();
} else {
  setStatus("Digite um termo acima para pesquisar no GitHub.");
}
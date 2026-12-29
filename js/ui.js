export function renderSkeletons(container, count = 6) {
  container.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="card skeleton" aria-hidden="true">
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line short"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line medium"></div>
      </div>`
    )
    .join("");
}

export function renderHistory(container, wrapper, history, onSelect) {
  if (!history.length) {
    wrapper.hidden = true;
    return;
  }
  wrapper.hidden = false;
  container.innerHTML = "";
  history.forEach((term) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "recent-chip";
    btn.textContent = term;
    btn.addEventListener("click", () => onSelect(term));
    container.appendChild(btn);
  });
}

export function renderCards(container, items, { isFavorite, onToggleFav, onOpenDetails }) {
  container.innerHTML = "";

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";
    const saved = isFavorite(item.id);

    card.innerHTML = `
      <div class="card-header">
        ${item.avatar ? `<img class="avatar" src="${item.avatar}" alt="${item.title}" />` : ""}
        <div>
          <div class="card-title">${item.title}</div>
          <div class="card-sub">${item.subtitle}</div>
        </div>
      </div>
      <p class="card-desc">${item.description}</p>
      <div class="card-footer">
        <a class="card-link" href="${item.url}" target="_blank" rel="noopener noreferrer">
          GitHub →
        </a>
        <div class="card-actions">
          <button class="details-btn" type="button">Detalhes</button>
          <button class="fav-btn ${saved ? "saved" : ""}" type="button">
            ${saved ? "★ Salvo" : "☆ Salvar"}
          </button>
        </div>
      </div>
    `;

    card.querySelector(".card-header").addEventListener("click", () => onOpenDetails(item));
    card.querySelector(".details-btn").addEventListener("click", () => onOpenDetails(item));

    const favBtn = card.querySelector(".fav-btn");
    favBtn.addEventListener("click", () => {
      const nowSaved = onToggleFav(item);
      favBtn.textContent = nowSaved ? "★ Salvo" : "☆ Salvar";
      favBtn.classList.toggle("saved", nowSaved);
    });

    container.appendChild(card);
  });
}

export function renderModalContent(modalBody, item, details) {
  if (item.type === "users") {
    modalBody.innerHTML = `
      <div class="modal-header">
        <img class="modal-avatar" src="${details.avatar_url}" alt="${details.login}" />
        <div>
          <h2 id="modalTitle">${details.name || details.login}</h2>
          <p class="card-sub">@${details.login}</p>
        </div>
      </div>
      <p class="card-desc">${details.bio || "Sem biografia pública."}</p>
      <div class="modal-stats">
        <div class="stat-box">
          <div class="stat-value">${details.followers ?? 0}</div>
          <div class="stat-label">Seguidores</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${details.public_repos ?? 0}</div>
          <div class="stat-label">Repositórios</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${details.following ?? 0}</div>
          <div class="stat-label">Seguindo</div>
        </div>
      </div>
      <p class="card-sub">${details.location || "Localização não informada"}</p>
      <p style="margin-top: 1rem;">
        <a class="card-link" href="${details.html_url}" target="_blank" rel="noopener noreferrer">
          Abrir perfil completo no GitHub →
        </a>
      </p>
    `;
    return;
  }

  const topicsHtml = (details.topics || [])
    .slice(0, 8)
    .map((topic) => `<span class="topic-tag">${topic}</span>`)
    .join("");
  const updatedAt = details.updated_at
    ? new Date(details.updated_at).toLocaleDateString("pt-BR")
    : "—";

  modalBody.innerHTML = `
    <div class="modal-header">
      <div>
        <h2 id="modalTitle">${details.full_name}</h2>
        <p class="card-sub">${details.language || "Sem linguagem principal"} • Atualizado em ${updatedAt}</p>
      </div>
    </div>
    <p class="card-desc">${details.description || "Repositório sem descrição."}</p>
    <div class="modal-stats">
      <div class="stat-box">
        <div class="stat-value">${details.stargazers_count ?? 0}</div>
        <div class="stat-label">Estrelas</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${details.forks_count ?? 0}</div>
        <div class="stat-label">Forks</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${details.open_issues_count ?? 0}</div>
        <div class="stat-label">Issues abertas</div>
      </div>
    </div>
    ${topicsHtml ? `<div class="topics">${topicsHtml}</div>` : ""}
    <p style="margin-top: 1rem;">
      <a class="card-link" href="${details.html_url}" target="_blank" rel="noopener noreferrer">
        Abrir repositório no GitHub →
      </a>
    </p>
  `;
}
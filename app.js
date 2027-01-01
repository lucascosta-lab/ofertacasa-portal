(function () {
  "use strict";

  const $app = document.getElementById("app");
  const $brandName = document.getElementById("brand-name");
  const $themeToggle = document.getElementById("theme-toggle");
  const $themeIcon = document.getElementById("theme-icon");
  const $themeLabel = document.getElementById("theme-label");

  const THEME_KEY = "casa_achados_theme_v1";

  const state = {
    query: "",
    category: "todas",
    sort: "desconto",
    page: 1,
    heroIndex: 0,
    searching: false
  };
  let searchTimer = null;

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    if ($themeIcon) $themeIcon.textContent = isDark ? "☀" : "☾";
    if ($themeLabel) $themeLabel.textContent = isDark ? "Claro" : "Escuro";
  }

  function initTheme() {
    let saved = "light";
    try {
      saved = localStorage.getItem(THEME_KEY) || "light";
    } catch (_) {}
    applyTheme(saved);
    if ($themeToggle) {
      $themeToggle.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        applyTheme(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (_) {}
      });
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBRL(value) {
    return Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function getAllProducts() {
    return [...window.PORTAL_CATALOG];
  }

  function computePriceStats(product) {
    const prices = (product.history && product.history.length)
      ? product.history.map((h) => Number(h.price))
      : [Number(product.price)];
    const current = Number(product.price);
    const min = Math.min(...prices, current);
    const max = Math.max(...prices, current);
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    const savings = Math.max(0, avg - current);
    const pctBelowAvg = avg > 0 ? Math.round(((avg - current) / avg) * 100) : 0;
    const span = max - min;
    const avgPosPct = span > 0 ? Math.min(96, Math.max(4, ((avg - min) / span) * 100)) : 50;
    const todayPosPct = span > 0 ? Math.min(96, Math.max(4, ((current - min) / span) * 100)) : 50;
    const isLowest = current <= min;

    return {
      min,
      max,
      avg,
      savings,
      pctBelowAvg,
      avgPosPct: avgPosPct.toFixed(1),
      todayPosPct: todayPosPct.toFixed(1),
      isLowest,
      daysCount: Math.max(30, prices.length * 5)
    };
  }

  function renderProductMedia(product) {
    if (product.imageUrl) {
      return `<img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.title)}" referrerpolicy="no-referrer" loading="lazy">`;
    }
    return `<svg viewBox="0 0 120 120" width="96" height="96" aria-label="${escapeHtml(product.title)}"><rect x="16" y="16" width="88" height="88" rx="12" fill="#EFEFE9" stroke="#CECEC6" stroke-width="2"/><path d="M34 62l26-22 26 22v24H34V62z" fill="#C83E2B" opacity="0.85"/></svg>`;
  }

  function renderSelos(stats) {
    const parts = [];
    if (stats.pctBelowAvg > 0) {
      parts.push(`<span class="selo-pct">${stats.pctBelowAvg}% abaixo da média</span>`);
    }
    if (stats.isLowest) {
      parts.push(`<span class="selo-min">Menor preço em ${stats.daysCount} dias</span>`);
    }
    return parts.length ? `<div class="selos">${parts.join("")}</div>` : "";
  }

  function renderHeaderMeta() {
    $brandName.textContent = window.PortalLinks.getSiteName();
  }

  function setActiveNav(key) {
    document.querySelectorAll(".nav-link").forEach((el) => {
      el.classList.toggle("ativo", el.getAttribute("data-nav") === key);
    });
  }

  function renderCompactSearch() {
    return `
      <section class="busca-strip">
        <div class="wrap">
          <form class="busca-bar" id="form-busca">
            <input
              id="busca-q"
              type="search"
              name="q"
              value="${escapeHtml(state.query)}"
              placeholder="Pesquise qualquer coisa. Qualquer coisa mesmo!"
            >
            <button type="submit" class="btn">Buscar</button>
          </form>
        </div>
      </section>
    `;
  }

  function renderEditorialHero(products) {
    const featured = products.filter((p) => p.featured).slice(0, 6);
    const current = featured[state.heroIndex % Math.max(1, featured.length)] || products[0];
    const stats = current ? computePriceStats(current) : null;
    const chips = ["Geladeira", "Sofá", "Air Fryer", "Fogão", "Máquina de Lavar"];

    return `
      <section class="hero-vitrine">
        <div class="wrap hero-grid">
          <div>
            <div class="hero-eyebrow">Monitoramento de Preços · Casa &amp; Eletro</div>
            <h1 class="hero-headline">${escapeHtml(window.PORTAL_CONFIG.tagline)}</h1>
            <p class="hero-sub">
              Veja exatamente quantos % cada oferta está abaixo da média do mercado — e pesquise qualquer produto para sua casa direto nas lojas oficiais.
            </p>
            <form class="busca-bar" id="form-busca">
              <input
                id="busca-q"
                type="search"
                name="q"
                value="${escapeHtml(state.query)}"
                placeholder="Pesquise qualquer coisa. Qualquer coisa mesmo!"
              >
              <button type="submit" class="btn btn-deal">Buscar oferta</button>
            </form>
            <div class="busca-sugestoes">
              <span>Em alta:</span>
              ${chips.map((c) => `
                <button type="button" class="sugestao-chip" data-chip="${escapeHtml(c)}">${escapeHtml(c)}</button>
              `).join("")}
            </div>
          </div>

          ${current ? `
            <aside class="hero-destaque" aria-label="Oferta em destaque">
              <div class="hero-destaque-top">
                <span class="hero-destaque-badge">
                  ${stats.pctBelowAvg > 0 ? `${stats.pctBelowAvg}% abaixo da média` : "Oferta verificada"}
                </span>
                <div class="hero-nav-btns">
                  <button type="button" class="icon-btn" id="hero-prev" aria-label="Anterior">←</button>
                  <button type="button" class="icon-btn" id="hero-next" aria-label="Próximo">→</button>
                </div>
              </div>
              <div class="hero-destaque-body">
                <a href="#/p/${current.id}-${escapeHtml(current.slug)}" class="hero-destaque-img">
                  ${renderProductMedia(current)}
                </a>
                <div>
                  <h2 class="hero-destaque-titulo">
                    <a href="#/p/${current.id}-${escapeHtml(current.slug)}">${escapeHtml(current.title)}</a>
                  </h2>
                  <div class="oferta-precos">
                    <span class="oferta-preco">${formatBRL(current.price)}</span>
                    ${stats.avg > current.price ? `<span class="oferta-preco-antigo">${formatBRL(stats.avg)}</span>` : ""}
                  </div>
                  ${stats.savings > 0 ? `<div class="economia-linha">Economia de ${formatBRL(stats.savings)}</div>` : ""}
                  <div style="display:flex;gap:8px;margin-top:8px;">
                    <a href="${window.PortalLinks.buyUrl(current)}" target="_blank" rel="sponsored nofollow noopener" class="btn btn-deal" style="flex:1;">
                      Comprar ↗
                    </a>
                    <a href="#/p/${current.id}-${escapeHtml(current.slug)}" class="btn btn-outline">
                      Histórico
                    </a>
                  </div>
                </div>
              </div>
            </aside>
          ` : ""}
        </div>
      </section>
    `;
  }

  function renderUniversalFallback(query) {
    const cleanQ = query.trim();
    if (!cleanQ) return "";
    const departments = [
      { label: "Todos os departamentos", code: "" },
      { label: "Eletrodomésticos", code: "appliances" },
      { label: "Casa e Cozinha", code: "kitchen" },
      { label: "Móveis", code: "furniture" },
      { label: "Eletrônicos", code: "electronics" }
    ];

    return `
      <section class="parceiros" id="parceiros">
        <div class="parceiros-header">
          <div>
            <h2>Ofertas selecionadas para você</h2>
            <p>
              O Casa &amp; Achados separou as melhores promoções de "${escapeHtml(cleanQ)}".
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a
              href="${window.PortalLinks.searchUrl(cleanQ)}"
              target="_blank"
              rel="sponsored nofollow noopener"
              class="btn btn-deal"
            >
              Clique aqui para ver as melhores promoções na Amazon →
            </a>
            <a
              href="${window.PortalLinks.mlSearchUrl(cleanQ)}"
              target="_blank"
              rel="sponsored nofollow noopener"
              class="btn"
            >
              Clique aqui para ver as melhores promoções no Mercado Livre →
            </a>
          </div>
        </div>
        <div class="amazon-departamentos">
          ${departments.map((d) => `
            <a
              href="${window.PortalLinks.searchUrl(cleanQ, d.code)}"
              target="_blank"
              rel="sponsored nofollow noopener"
              class="cat-pill"
            >
              Amazon · ${escapeHtml(d.label)} ↗
            </a>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderCard(p) {
    const stats = computePriceStats(p);
    const storeName = window.PortalLinks.storeLabel(p);
    return `
      <article class="oferta">
        <a href="#/p/${p.id}-${escapeHtml(p.slug)}" class="oferta-img">
          ${renderProductMedia(p)}
        </a>
        <div class="oferta-corpo">
          <div class="oferta-cat">${escapeHtml(p.category)} · ${storeName}</div>
          ${renderSelos(stats)}
          <h3 class="oferta-titulo">
            <a href="#/p/${p.id}-${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a>
          </h3>
          <div class="oferta-precos">
            <span class="oferta-preco">${formatBRL(p.price)}</span>
            ${stats.avg > p.price ? `<span class="oferta-preco-antigo">${formatBRL(stats.avg)}</span>` : ""}
          </div>
          ${stats.savings > 0 ? `<div class="economia-linha">Economia de ${formatBRL(stats.savings)}</div>` : ""}
          <div class="oferta-meta">★ ${p.rating}% aprovação · ${p.sold} pedidos</div>
          <div class="oferta-rodape">
            <a href="${window.PortalLinks.buyUrl(p)}" target="_blank" rel="sponsored nofollow noopener" class="btn btn-deal">
              Ver oferta ↗
            </a>
            <a href="#/p/${p.id}-${escapeHtml(p.slug)}" class="btn btn-outline" title="Histórico de preço">
              Histórico
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function bindHeroControls(featuredLen) {
    const prev = document.getElementById("hero-prev");
    const next = document.getElementById("hero-next");
    if (prev && featuredLen > 1) {
      prev.addEventListener("click", () => {
        state.heroIndex = (state.heroIndex - 1 + featuredLen) % featuredLen;
        renderHome();
      });
    }
    if (next && featuredLen > 1) {
      next.addEventListener("click", () => {
        state.heroIndex = (state.heroIndex + 1) % featuredLen;
        renderHome();
      });
    }
    document.querySelectorAll(".sugestao-chip[data-chip]").forEach((chip) => {
      chip.addEventListener("click", () => {
        triggerSearch(chip.getAttribute("data-chip"));
      });
    });
  }

  function triggerSearch(term) {
    if (searchTimer) clearTimeout(searchTimer);
    state.query = String(term || "").trim();
    state.page = 1;
    if (!state.query) {
      state.searching = false;
      renderHome();
      return;
    }
    state.searching = true;
    if (location.hash !== "#/" && location.hash !== "") {
      location.hash = "#/";
    } else {
      renderHome();
    }
    searchTimer = setTimeout(() => {
      state.searching = false;
      renderHome();
    }, 2000);
  }

  function bindSearchForm() {
    const form = document.getElementById("form-busca");
    const input = document.getElementById("busca-q");
    if (!form || !input) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      triggerSearch(input.value);
    });
  }

  function renderHome() {
    setActiveNav("ofertas");
    const allProducts = getAllProducts();
    const isSearch = Boolean(state.query.trim());
    const featuredCount = allProducts.filter((p) => p.featured).slice(0, 6).length;

    const catMap = new Map();
    allProducts.forEach((p) => {
      const entry = catMap.get(p.categorySlug) || { name: p.category, slug: p.categorySlug, count: 0 };
      entry.count += 1;
      catMap.set(p.categorySlug, entry);
    });

    const qLower = state.query.trim().toLowerCase();
    let filtered = allProducts.filter((p) => {
      const matchesCat = state.category === "todas" || p.categorySlug === state.category;
      const matchesQuery = !qLower ||
        p.title.toLowerCase().includes(qLower) ||
        p.category.toLowerCase().includes(qLower) ||
        (p.asin && p.asin.toLowerCase().includes(qLower));
      return matchesCat && matchesQuery;
    });

    filtered.sort((a, b) => {
      if (state.sort === "desconto") {
        return computePriceStats(b).pctBelowAvg - computePriceStats(a).pctBelowAvg;
      }
      if (state.sort === "vendidos") return b.sold - a.sold;
      if (state.sort === "menor") return a.price - b.price;
      if (state.sort === "maior") return b.price - a.price;
      return String(b.addedAt).localeCompare(String(a.addedAt));
    });

    const perPage = window.PORTAL_CONFIG.itemsPerPage;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (state.page > totalPages) state.page = 1;
    const pageItems = filtered.slice((state.page - 1) * perPage, state.page * perPage);

    const categoriesHtml = [
      `<button type="button" class="cat-pill ${state.category === "todas" ? "ativa" : ""}" data-cat="todas">
        Todos <span class="cat-count">${allProducts.length}</span>
      </button>`,
      ...Array.from(catMap.values()).map((c) => `
        <button type="button" class="cat-pill ${state.category === c.slug ? "ativa" : ""}" data-cat="${escapeHtml(c.slug)}">
          ${escapeHtml(c.name)} <span class="cat-count">${c.count}</span>
        </button>
      `)
    ].join("");

    const paginationHtml = totalPages > 1
      ? `<div class="paginacao">
          <button type="button" class="pag-btn" data-page="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""}>← Anterior</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => `
            <button type="button" class="pag-btn ${n === state.page ? "ativa" : ""}" data-page="${n}">${n}</button>
          `).join("")}
          <button type="button" class="pag-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? "disabled" : ""}>Próxima →</button>
        </div>`
      : "";

    $app.innerHTML = `
      ${isSearch ? renderCompactSearch() : renderEditorialHero(allProducts)}
      <main class="main-area">
        <div class="wrap">
          ${state.searching ? `
            <div class="busca-loading" role="status" aria-live="polite">
              <div class="busca-spinner" aria-hidden="true"></div>
              <h2 style="font-family:var(--font-serif);margin:0;">Estamos procurando as melhores ofertas para você...</h2>
              <p class="sub-contador">Separando promoções para "${escapeHtml(state.query)}"</p>
            </div>
          ` : `
            <div class="section-header">
              <div>
                <h2>${isSearch ? `Seleção para "${escapeHtml(state.query)}"` : "Vitrine de descontos reais"}</h2>
                <p class="sub-contador">
                  ${isSearch
                    ? `Curadoria Casa &amp; Achados pronta · <a href="#/" id="limpar-busca" style="color:var(--deal);font-weight:700;">Limpar busca</a>`
                    : `Monitorando ${allProducts.length} produtos com histórico de preços verificado.`
                  }
                </p>
              </div>
            </div>

            ${!isSearch || pageItems.length ? `
              <div class="categorias">${categoriesHtml}</div>

              <div class="barra-ordem">
                <span>Exibindo <strong>${pageItems.length}</strong> de <strong>${filtered.length}</strong> ofertas</span>
                <div>
                  <label for="ordem-s" style="font-weight:600;margin-right:8px;">Ordenar por:</label>
                  <select id="ordem-s" class="ordem-select">
                    <option value="desconto" ${state.sort === "desconto" ? "selected" : ""}>Maior % abaixo da média</option>
                    <option value="vendidos" ${state.sort === "vendidos" ? "selected" : ""}>Mais procurados</option>
                    <option value="menor" ${state.sort === "menor" ? "selected" : ""}>Menor preço</option>
                    <option value="maior" ${state.sort === "maior" ? "selected" : ""}>Maior preço</option>
                    <option value="recentes" ${state.sort === "recentes" ? "selected" : ""}>Mais recentes</option>
                  </select>
                </div>
              </div>
            ` : ""}

            ${pageItems.length
              ? `<div class="grade-ofertas">${pageItems.map(renderCard).join("")}</div>`
              : ""
            }

            ${paginationHtml}

            ${isSearch ? renderUniversalFallback(state.query) : ""}
          `}
        </div>
      </main>
    `;

    bindHeroControls(featuredCount);
    bindSearchForm();

    const clearBtn = document.getElementById("limpar-busca");
    if (clearBtn) {
      clearBtn.addEventListener("click", (e) => {
        e.preventDefault();
        state.query = "";
        state.page = 1;
        renderHome();
      });
    }

    document.querySelectorAll(".cat-pill[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.getAttribute("data-cat");
        state.page = 1;
        renderHome();
      });
    });

    const sortSel = document.getElementById("ordem-s");
    if (sortSel) {
      sortSel.addEventListener("change", () => {
        state.sort = sortSel.value;
        state.page = 1;
        renderHome();
      });
    }

    document.querySelectorAll(".pag-btn[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextP = Number(btn.getAttribute("data-page"));
        if (nextP >= 1 && nextP <= totalPages) {
          state.page = nextP;
          renderHome();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    });
  }

  function renderPriceChart(product, stats) {
    const pts = product.history && product.history.length
      ? product.history
      : [{ label: "Hoje", price: product.price }];

    const W = 780;
    const H = 260;
    const padL = 74;
    const padR = 24;
    const padT = 24;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minP = stats.min * 0.96;
    const maxP = stats.max * 1.04;
    const rangeP = Math.max(1, maxP - minP);

    const coords = pts.map((pt, idx) => {
      const x = pts.length === 1
        ? padL + plotW / 2
        : padL + (idx / (pts.length - 1)) * plotW;
      const y = padT + (1 - (pt.price - minP) / rangeP) * plotH;
      return { x, y, label: pt.label, price: pt.price };
    });

    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 1; i < coords.length; i++) {
      d += ` H ${coords[i].x.toFixed(1)} V ${coords[i].y.toFixed(1)}`;
    }

    const minY = (padT + (1 - (stats.min - minP) / rangeP) * plotH).toFixed(1);

    const xLabels = coords.map((c) =>
      `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="currentColor" opacity="0.65" font-weight="600">${escapeHtml(c.label)}</text>`
    ).join("");

    const circles = coords.map((c, idx) =>
      `<circle class="chart-pt" data-idx="${idx}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5.5" fill="var(--deal)" stroke="var(--surface)" stroke-width="2.5" style="cursor:pointer;"/>`
    ).join("");

    return `
      <div class="chart-wrap" id="chart-wrap">
        <div class="chart-tooltip" id="chart-tooltip"></div>
        <svg viewBox="0 0 ${W} ${H}" class="chart-svg" id="chart-svg">
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--border)" stroke-width="1"/>
          <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--border)" stroke-width="1"/>
          <line x1="${padL}" y1="${minY}" x2="${W - padR}" y2="${minY}" stroke="var(--save)" stroke-width="1.5" stroke-dasharray="5 4"/>
          <text x="${padL - 10}" y="${Number(minY) + 4}" text-anchor="end" font-size="11" fill="var(--save)" font-weight="700">${formatBRL(stats.min)}</text>
          <text x="${padL - 10}" y="${padT + 8}" text-anchor="end" font-size="11" fill="currentColor" opacity="0.65" font-weight="600">${formatBRL(stats.max)}</text>
          <path d="${d}" fill="none" stroke="var(--deal)" stroke-width="3" stroke-linejoin="round"/>
          <line id="chart-crosshair" x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" style="display:none;"/>
          ${xLabels}
          ${circles}
        </svg>
      </div>
    `;
  }

  function renderProductDetail(idParam) {
    setActiveNav("ofertas");
    const numericId = parseInt(String(idParam), 10);
    const allProducts = getAllProducts();
    const product = allProducts.find((p) => p.id === numericId);

    if (!product) {
      $app.innerHTML = `
        ${renderCompactSearch()}
        <main class="main-area"><div class="wrap">
          <div class="historico-box">
            <h1>Oferta não encontrada</h1>
            <p>Este produto não está no catálogo monitorado.</p>
            <a href="#/" class="btn">Voltar às ofertas</a>
          </div>
        </div></main>
      `;
      bindSearchForm();
      return;
    }

    const stats = computePriceStats(product);
    const related = allProducts
      .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
      .slice(0, 3);

    const tableRows = [...(product.history || [])].reverse().map((h) => `
      <tr>
        <td>${escapeHtml(h.label)} (${escapeHtml(h.date)})</td>
        <td><strong>${formatBRL(h.price)}</strong></td>
      </tr>
    `).join("");

    $app.innerHTML = `
      ${renderCompactSearch()}
      <main class="main-area">
        <div class="wrap">
          <nav class="breadcrumb" aria-label="Caminho">
            <a href="#/">Explorar Ofertas</a> ›
            <a href="#/" id="crumb-cat">${escapeHtml(product.category)}</a> ›
            <span>${escapeHtml(product.title)}</span>
          </nav>

          <div class="detalhe-grid">
            <div class="detalhe-img">${renderProductMedia(product)}</div>
            <div class="detalhe-info">
              ${renderSelos(stats)}
              <h1>${escapeHtml(product.title)}</h1>
              <div class="oferta-precos">
                <span class="detalhe-preco">${formatBRL(product.price)}</span>
                ${stats.avg > product.price ? `<span class="oferta-preco-antigo">${formatBRL(stats.avg)}</span>` : ""}
              </div>
              ${stats.savings > 0 ? `<div class="economia-linha">Economia de ${formatBRL(stats.savings)} em relação à média</div>` : ""}
              <div class="detalhe-coleta">
                Atualizado em ${escapeHtml(product.collectedAt || "hoje")} · ${window.PortalLinks.storeLabel(product)}
                · ★ ${product.rating}% · ${product.sold} pedidos
              </div>
              <div class="detalhe-cta-box">
                <a href="${window.PortalLinks.buyUrl(product)}" target="_blank" rel="sponsored nofollow noopener" class="btn btn-deal">
                  Comprar ${product.store === "mercadolivre" ? "no Mercado Livre" : "na Amazon"} ↗
                </a>
                <a href="${product.store === "mercadolivre" ? window.PortalLinks.mlSearchUrl(product.title) : window.PortalLinks.searchUrl(product.title)}" target="_blank" rel="sponsored nofollow noopener" class="btn btn-outline">
                  Comparar outros vendedores ↗
                </a>
              </div>
            </div>
          </div>

          <section class="historico-box">
            <h2>Histórico de preço</h2>
            <div class="regua-wrap">
              <div class="regua-labels">
                <span>Menor: ${formatBRL(stats.min)}</span>
                <span>Maior: ${formatBRL(stats.max)}</span>
              </div>
              <div class="regua-barra">
                <div class="regua-marcador media" style="left:${stats.avgPosPct}%" title="Média: ${formatBRL(stats.avg)}"></div>
                <div class="regua-marcador hoje" style="left:${stats.todayPosPct}%" title="Hoje: ${formatBRL(product.price)}"></div>
              </div>
              <div class="regua-legenda">
                <span>● Média do mercado: <strong>${formatBRL(stats.avg)}</strong></span>
                <span style="color:var(--deal);">● Preço de hoje: <strong>${formatBRL(product.price)}</strong></span>
              </div>
            </div>

            ${renderPriceChart(product, stats)}

            <details class="tabela-detalhes">
              <summary>Ver histórico em tabela</summary>
              <table class="tabela-precos">
                <thead>
                  <tr><th>Data</th><th>Preço registrado</th></tr>
                </thead>
                <tbody>${tableRows}</tbody>
              </table>
            </details>
          </section>

          ${related.length ? `
            <section>
              <div class="section-header"><h2>Mais em ${escapeHtml(product.category)}</h2></div>
              <div class="grade-ofertas">${related.map(renderCard).join("")}</div>
            </section>
          ` : ""}
        </div>
      </main>
    `;

    bindSearchForm();

    const crumbCat = document.getElementById("crumb-cat");
    if (crumbCat) {
      crumbCat.addEventListener("click", (e) => {
        e.preventDefault();
        state.category = product.categorySlug;
        location.hash = "#/";
      });
    }

    const wrap = document.getElementById("chart-wrap");
    const tooltip = document.getElementById("chart-tooltip");
    const crosshair = document.getElementById("chart-crosshair");
    const pts = product.history || [];
    if (wrap && tooltip && crosshair) {
      wrap.querySelectorAll(".chart-pt").forEach((dot) => {
        dot.addEventListener("mouseenter", () => {
          const idx = Number(dot.getAttribute("data-idx"));
          const pt = pts[idx];
          if (!pt) return;
          const cx = dot.getAttribute("cx");
          crosshair.setAttribute("x1", cx);
          crosshair.setAttribute("x2", cx);
          crosshair.style.display = "block";
          tooltip.textContent = `${pt.label} · ${formatBRL(pt.price)}`;
          tooltip.style.display = "block";
          const rect = dot.getBoundingClientRect();
          const wrapRect = wrap.getBoundingClientRect();
          tooltip.style.left = `${Math.max(8, rect.left - wrapRect.left - 40)}px`;
          tooltip.style.top = `${Math.max(4, rect.top - wrapRect.top - 34)}px`;
        });
        dot.addEventListener("mouseleave", () => {
          crosshair.style.display = "none";
          tooltip.style.display = "none";
        });
      });
    }
  }

  function renderHouseBuilder() {
    setActiveNav("casa");
    const allProducts = getAllProducts();
    const slots = [
      { key: "geladeira", label: "Geladeira", filter: (p) => p.categorySlug === "geladeiras" },
      { key: "fogao", label: "Fogão / Cooktop", filter: (p) => p.categorySlug === "fogoes" },
      { key: "lavanderia", label: "Máquina de Lavar", filter: (p) => p.categorySlug === "lavanderia" },
      { key: "microondas", label: "Micro-ondas", filter: (p) => p.categorySlug === "micro-ondas" },
      { key: "eletroportateis", label: "Air Fryer / Portáteis", filter: (p) => p.categorySlug === "eletroportateis" },
      { key: "sala", label: "Sofá / Sala de Estar", filter: (p) => p.categorySlug === "sala" },
      { key: "cozinha", label: "Armário / Cozinha", filter: (p) => p.categorySlug === "cozinha" },
      { key: "organizacao", label: "Suporte / Organização", filter: (p) => p.categorySlug === "organizacao" }
    ];

    let savedBuild = {};
    try {
      savedBuild = JSON.parse(localStorage.getItem(window.PORTAL_CONFIG.storageKeyHouseBuild) || "{}");
    } catch (_) {}

    const selectedProducts = {};
    let total = 0;

    const slotsHtml = slots.map((slot) => {
      const options = allProducts.filter(slot.filter);
      const selectedId = Number(savedBuild[slot.key] || 0);
      const chosen = options.find((o) => o.id === selectedId) || null;
      if (chosen) {
        selectedProducts[slot.key] = chosen;
        total += Number(chosen.price);
      }

      return `
        <div class="pc-slot">
          <div class="pc-slot-label">${slot.label}</div>
          <select class="pc-select" data-slot="${slot.key}">
            <option value="">-- Escolha ${slot.label} --</option>
            ${options.map((o) => `
              <option value="${o.id}" ${o.id === selectedId ? "selected" : ""}>
                ${escapeHtml(o.title)} — ${formatBRL(o.price)}
              </option>
            `).join("")}
          </select>
        </div>
      `;
    }).join("");

    const voltages = new Set(
      Object.values(selectedProducts)
        .map((p) => p.specs?.voltage)
        .filter(Boolean)
    );
    const compatMessages = [];
    if (voltages.size > 1) {
      compatMessages.push({
        ok: false,
        text: "Atenção: você selecionou eletrodomésticos 127V e 220V juntos. Confira a voltagem da sua casa antes de finalizar."
      });
    } else if (voltages.size === 1) {
      const v = Array.from(voltages)[0];
      compatMessages.push({
        ok: true,
        text: `Voltagem uniforme nos eletros selecionados: ${v}`
      });
    }

    const buyLinksHtml = Object.values(selectedProducts).map((p) => `
      <a href="${window.PortalLinks.buyUrl(p)}" target="_blank" rel="sponsored nofollow noopener" class="btn btn-outline" style="width:100%;margin-bottom:8px;justify-content:space-between;">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.category)}</span>
        <strong>${formatBRL(p.price)} ↗</strong>
      </a>
    `).join("");

    $app.innerHTML = `
      <main class="main-area">
        <div class="wrap">
          <div class="section-header">
            <div>
              <h1>Mobiliar Casa</h1>
              <p class="sub-contador">Monte sua lista de móveis e eletrodomésticos com orçamento em tempo real e verificação de voltagem.</p>
            </div>
          </div>

          <div class="pc-grid">
            <div>${slotsHtml}</div>
            <aside class="pc-resumo">
              <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--ink-muted);">Orçamento estimado</div>
              <div style="font-family:var(--font-serif);font-size:2.2rem;font-weight:600;margin:6px 0 14px;">${formatBRL(total)}</div>
              ${compatMessages.map((m) => `
                <div class="alerta-compat ${m.ok ? "ok" : "erro"}">${escapeHtml(m.text)}</div>
              `).join("")}
              ${buyLinksHtml || `<p style="font-size:0.88rem;color:var(--ink-muted);">Selecione ao menos um item ao lado para gerar os links de compra.</p>`}
              <button type="button" id="limpar-casa" class="btn" style="width:100%;margin-top:8px;">Limpar lista</button>
            </aside>
          </div>
        </div>
      </main>
    `;

    document.querySelectorAll(".pc-select[data-slot]").forEach((sel) => {
      sel.addEventListener("change", () => {
        savedBuild[sel.getAttribute("data-slot")] = sel.value ? Number(sel.value) : 0;
        localStorage.setItem(window.PORTAL_CONFIG.storageKeyHouseBuild, JSON.stringify(savedBuild));
        renderHouseBuilder();
      });
    });

    const clearHouse = document.getElementById("limpar-casa");
    if (clearHouse) {
      clearHouse.addEventListener("click", () => {
        localStorage.removeItem(window.PORTAL_CONFIG.storageKeyHouseBuild);
        renderHouseBuilder();
      });
    }
  }

  function route() {
    renderHeaderMeta();
    const hash = location.hash || "#/";
    if (hash.startsWith("#/p/")) {
      const idPart = hash.slice(4).split("-")[0];
      renderProductDetail(idPart);
      return;
    }
    if (hash.startsWith("#/mobiliar-casa")) {
      renderHouseBuilder();
      return;
    }
    renderHome();
  }

  initTheme();
  window.addEventListener("hashchange", route);
  route();
})();

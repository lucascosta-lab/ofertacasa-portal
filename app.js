(function () {
  "use strict";

  const $app = document.getElementById("app");
  const $brandName = document.getElementById("brand-name");
  const $footerTag = document.getElementById("footer-tag");
  const $footerMlTag = document.getElementById("footer-ml-tag");

  const state = {
    query: "",
    category: "todas",
    sort: "desconto",
    page: 1,
    heroIndex: 0
  };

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
    let custom = [];
    try {
      custom = JSON.parse(localStorage.getItem(window.PORTAL_CONFIG.storageKeyCustomProducts) || "[]");
    } catch (_) {}
    return [...custom, ...window.PORTAL_CATALOG];
  }

  function computePriceStats(product) {
    const prices = (product.history && product.history.length)
      ? product.history.map((h) => Number(h.price))
      : [Number(product.price)];
    const current = Number(product.price);
    const min = Math.min(...prices, current);
    const max = Math.max(...prices, current);
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    const pctBelowAvg = avg > 0 ? Math.round(((avg - current) / avg) * 100) : 0;
    const span = max - min;
    const avgPosPct = span > 0 ? Math.min(96, Math.max(4, ((avg - min) / span) * 100)) : 50;
    const todayPosPct = span > 0 ? Math.min(96, Math.max(4, ((current - min) / span) * 100)) : 50;
    const isLowest = current <= min;

    return {
      min,
      max,
      avg,
      pctBelowAvg,
      avgPosPct: avgPosPct.toFixed(1),
      todayPosPct: todayPosPct.toFixed(1),
      isLowest,
      daysCount: Math.max(30, prices.length * 5)
    };
  }

  function renderCategoryIllustration(categorySlug, title) {
    const icons = {
      "processadores": `<svg viewBox="0 0 120 120" width="120" height="120" aria-label="${escapeHtml(title)}"><rect x="26" y="26" width="68" height="68" fill="#FFD60A" stroke="#111" stroke-width="4"/><rect x="42" y="42" width="36" height="36" fill="#111"/><path d="M36 14v12M52 14v12M68 14v12M84 14v12M36 94v12M52 94v12M68 94v12M84 94v12M14 36h12M14 52h12M14 68h12M14 84h12M94 36h12M94 52h12M94 68h12M94 84h12" stroke="#111" stroke-width="4"/></svg>`,
      "placas-de-video": `<svg viewBox="0 0 140 100" width="140" height="100" aria-label="${escapeHtml(title)}"><rect x="10" y="22" width="120" height="54" fill="#111" stroke="#111" stroke-width="3"/><circle cx="44" cy="49" r="18" fill="#FFD60A" stroke="#FFF" stroke-width="3"/><circle cx="94" cy="49" r="18" fill="#FFD60A" stroke="#FFF" stroke-width="3"/><circle cx="44" cy="49" r="5" fill="#111"/><circle cx="94" cy="49" r="5" fill="#111"/><rect x="24" y="76" width="44" height="8" fill="#D7263D"/></svg>`,
      "ssd-e-hd": `<svg viewBox="0 0 140 100" width="140" height="100" aria-label="${escapeHtml(title)}"><rect x="16" y="30" width="108" height="40" fill="#111" stroke="#111" stroke-width="3"/><rect x="26" y="38" width="52" height="24" fill="#FFD60A"/><rect x="86" y="38" width="26" height="24" fill="#FFF"/><rect x="10" y="40" width="6" height="20" fill="#D7263D"/></svg>`,
      "memoria-ram": `<svg viewBox="0 0 140 100" width="140" height="100" aria-label="${escapeHtml(title)}"><rect x="14" y="28" width="112" height="36" fill="#111"/><rect x="24" y="34" width="18" height="22" fill="#FFD60A"/><rect x="48" y="34" width="18" height="22" fill="#FFD60A"/><rect x="72" y="34" width="18" height="22" fill="#FFD60A"/><rect x="96" y="34" width="18" height="22" fill="#FFD60A"/><rect x="20" y="64" width="100" height="8" fill="#D7263D"/></svg>`,
      "placas-mae": `<svg viewBox="0 0 120 120" width="120" height="120" aria-label="${escapeHtml(title)}"><rect x="18" y="14" width="84" height="92" fill="#111"/><rect x="34" y="28" width="32" height="32" fill="#FFD60A"/><rect x="76" y="24" width="14" height="44" fill="#FFF"/><rect x="30" y="74" width="58" height="8" fill="#D7263D"/><rect x="30" y="88" width="58" height="8" fill="#FFF"/></svg>`,
      "fontes": `<svg viewBox="0 0 120 100" width="120" height="100" aria-label="${escapeHtml(title)}"><rect x="16" y="18" width="88" height="64" fill="#111"/><circle cx="52" cy="50" r="22" fill="#FFD60A" stroke="#FFF" stroke-width="3"/><rect x="82" y="34" width="14" height="32" fill="#D7263D"/></svg>`,
      "coolers": `<svg viewBox="0 0 120 120" width="120" height="120" aria-label="${escapeHtml(title)}"><rect x="22" y="22" width="76" height="76" fill="#111"/><circle cx="60" cy="60" r="28" fill="#FFD60A"/><circle cx="60" cy="60" r="10" fill="#111"/></svg>`,
      "gabinetes": `<svg viewBox="0 0 120 120" width="120" height="120" aria-label="${escapeHtml(title)}"><rect x="30" y="14" width="60" height="92" fill="#111"/><rect x="38" y="24" width="44" height="48" fill="#FFD60A"/><circle cx="60" cy="88" r="6" fill="#D7263D"/></svg>`,
      "teclados-e-mouses": `<svg viewBox="0 0 140 100" width="140" height="100" aria-label="${escapeHtml(title)}"><rect x="14" y="26" width="78" height="48" fill="#111"/><rect x="22" y="34" width="62" height="12" fill="#FFD60A"/><rect x="22" y="52" width="40" height="12" fill="#FFF"/><rect x="102" y="30" width="24" height="40" rx="10" fill="#FFD60A" stroke="#111" stroke-width="3"/></svg>`
    };
    return icons[categorySlug] || `<svg viewBox="0 0 120 120" width="120" height="120" aria-label="${escapeHtml(title)}"><rect x="20" y="20" width="80" height="80" fill="#FFD60A" stroke="#111" stroke-width="4"/><path d="M36 72c16 10 34 10 48 0" fill="none" stroke="#111" stroke-width="5"/></svg>`;
  }

  function renderProductMedia(product) {
    if (product.imageUrl) {
      return `<img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.title)}" referrerpolicy="no-referrer" loading="lazy">`;
    }
    return renderCategoryIllustration(product.categorySlug, product.title);
  }

  function renderSelos(stats) {
    const parts = [];
    if (stats.pctBelowAvg > 0) {
      parts.push(`<span class="selo neutro">${stats.pctBelowAvg}% abaixo da média</span>`);
    }
    if (stats.isLowest) {
      parts.push(`<span class="selo">Menor preço em ${stats.daysCount} dias</span>`);
    }
    return `<div class="selos">${parts.join("")}</div>`;
  }

  function renderHeaderMeta() {
    $brandName.textContent = window.PortalLinks.getSiteName();
    $footerTag.textContent = window.PortalLinks.getTag();
    if ($footerMlTag) {
      $footerMlTag.textContent = window.PortalLinks.getMlEtiqueta() || "não configurada";
    }
  }

  function setActiveNav(key) {
    document.querySelectorAll(".nav-link").forEach((el) => {
      el.classList.toggle("ativo", el.getAttribute("data-nav") === key);
    });
  }

  function renderSearchBand(isSearchMode) {
    return `
      <section class="busca ${isSearchMode ? "modo-busca" : ""}">
        <div class="wrap">
          <form class="busca-form" id="form-busca">
            <label class="busca-label" for="busca-q">Procure uma oferta</label>
            <input
              id="busca-q"
              class="busca-input"
              type="search"
              name="q"
              value="${escapeHtml(state.query)}"
              placeholder="O que você procura para sua casa? (ex: geladeira, sofá, fogão, air fryer...)"
            >
            <button type="submit" class="btn ${isSearchMode ? "" : "btn-amarelo"}">Buscar</button>
          </form>
        </div>
      </section>
    `;
  }

  function renderHero(products) {
    const featured = products.filter((p) => p.featured).slice(0, 6);
    if (!featured.length) return "";

    const slidesHtml = featured.map((p) => {
      const stats = computePriceStats(p);
      const storeName = window.PortalLinks.storeLabel(p);
      return `
        <article class="hero-slide">
          <div>
            ${renderSelos(stats)}
            <h2 class="hero-title"><a href="#/p/${p.id}-${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></h2>
            <div class="hero-price">${formatBRL(p.price)}</div>
            <div class="hero-meta">★ ${p.rating}% · ${p.sold} vendidos · ${escapeHtml(p.category)} · ${storeName}</div>
            <div class="hero-actions">
              <a href="${window.PortalLinks.buyUrl(p)}" target="_blank" rel="sponsored nofollow noopener" class="btn">
                Comprar ${storeName === "Mercado Livre" ? "no Mercado Livre" : "na Amazon"} →
              </a>
              <a href="#/p/${p.id}-${escapeHtml(p.slug)}" class="btn btn-papel">
                Ver histórico
              </a>
            </div>
          </div>
          <div class="hero-img-box">
            ${renderProductMedia(p)}
          </div>
        </article>
      `;
    }).join("");

    const dotsHtml = featured.map((_, idx) =>
      `<button type="button" class="hero-dot ${idx === 0 ? "ativo" : ""}" data-slide="${idx}" aria-label="Slide ${idx + 1}"></button>`
    ).join("");

    return `
      <section class="hero" aria-label="Ofertas em destaque">
        <div class="wrap">
          <div class="hero-top">
            <span class="hero-label">Ofertas em destaque</span>
            <div class="hero-controls">
              <button type="button" class="hero-btn" id="hero-prev" aria-label="Anterior">←</button>
              <div class="hero-dots" id="hero-dots">${dotsHtml}</div>
              <button type="button" class="hero-btn" id="hero-next" aria-label="Próximo">→</button>
            </div>
          </div>
          <div class="hero-track" id="hero-track">${slidesHtml}</div>
        </div>
      </section>
    `;
  }

  function renderAmazonUniversalFallback(query, hasLocalMatches) {
    const cleanQ = query.trim();
    if (!cleanQ) return "";
    const departments = [
      { label: "Todos os departamentos", code: "" },
      { label: "Informática", code: "computers" },
      { label: "Eletrônicos", code: "electronics" },
      { label: "Eletrodomésticos", code: "appliances" },
      { label: "Casa e Cozinha", code: "kitchen" },
      { label: "Games", code: "videogames" }
    ];

    return `
      <section class="parceiros ${hasLocalMatches ? "" : "destaque"}" id="parceiros">
        <div class="parceiros-header">
          <div>
            <h2>${hasLocalMatches
              ? `Quer ver mais opções de "${escapeHtml(cleanQ)}" nas lojas parceiras?`
              : `Não achamos "${escapeHtml(cleanQ)}" entre as ofertas monitoradas.`
            }</h2>
            <p>
              Você pode pesquisar e comprar <strong>qualquer produto</strong> diretamente na Amazon ou no Mercado Livre usando o portal
              (Amazon: <code>${escapeHtml(window.PortalLinks.getTag())}</code> · ML: <code>${escapeHtml(window.PortalLinks.getMlEtiqueta())}</code>).
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a
              href="${window.PortalLinks.searchUrl(cleanQ)}"
              target="_blank"
              rel="sponsored nofollow noopener"
              class="btn btn-amarelo"
            >
              Ver "${escapeHtml(cleanQ)}" na Amazon →
            </a>
            <a
              href="${window.PortalLinks.mlSearchUrl(cleanQ)}"
              target="_blank"
              rel="sponsored nofollow noopener"
              class="btn"
            >
              Ver "${escapeHtml(cleanQ)}" no Mercado Livre →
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
          ${renderSelos(stats)}
          <h3 class="oferta-titulo">
            <a href="#/p/${p.id}-${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a>
          </h3>
          <div class="oferta-preco">${formatBRL(p.price)}</div>
          <div class="oferta-meta">★ ${p.rating}% · ${p.sold} vendidos · ${escapeHtml(p.category)} · ${storeName}</div>
          <div class="oferta-rodape">
            <a href="${window.PortalLinks.buyUrl(p)}" target="_blank" rel="sponsored nofollow noopener" class="btn">
              Comprar →
            </a>
            <a href="#/p/${p.id}-${escapeHtml(p.slug)}" class="btn btn-papel" title="Histórico de preço">
              Histórico
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function bindHeroCarousel() {
    const track = document.getElementById("hero-track");
    const prev = document.getElementById("hero-prev");
    const next = document.getElementById("hero-next");
    const dots = document.querySelectorAll(".hero-dot");
    if (!track || !dots.length) return;

    function goTo(idx) {
      const total = dots.length;
      state.heroIndex = (idx + total) % total;
      track.scrollTo({ left: track.clientWidth * state.heroIndex, behavior: "smooth" });
      dots.forEach((d, i) => d.classList.toggle("ativo", i === state.heroIndex));
    }

    if (prev) prev.addEventListener("click", () => goTo(state.heroIndex - 1));
    if (next) next.addEventListener("click", () => goTo(state.heroIndex + 1));
    dots.forEach((d) => {
      d.addEventListener("click", () => goTo(Number(d.getAttribute("data-slide"))));
    });
  }

  function bindSearchForm() {
    const form = document.getElementById("form-busca");
    const input = document.getElementById("busca-q");
    if (!form || !input) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      state.query = input.value.trim();
      state.page = 1;
      if (location.hash !== "#/" && location.hash !== "") {
        location.hash = "#/";
      } else {
        renderHome();
      }
    });
  }

  function renderHome() {
    setActiveNav("ofertas");
    const allProducts = getAllProducts();
    const isSearch = Boolean(state.query.trim());

    // Category counts
    const catMap = new Map();
    allProducts.forEach((p) => {
      const entry = catMap.get(p.categorySlug) || { name: p.category, slug: p.categorySlug, count: 0 };
      entry.count += 1;
      catMap.set(p.categorySlug, entry);
    });

    // Filter
    const qLower = state.query.trim().toLowerCase();
    let filtered = allProducts.filter((p) => {
      const matchesCat = state.category === "todas" || p.categorySlug === state.category;
      const matchesQuery = !qLower ||
        p.title.toLowerCase().includes(qLower) ||
        p.category.toLowerCase().includes(qLower) ||
        p.asin.toLowerCase().includes(qLower);
      return matchesCat && matchesQuery;
    });

    // Sort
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
        Todas <span class="cat-count">${allProducts.length}</span>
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
      ${isSearch ? "" : renderHero(allProducts)}
      ${renderSearchBand(isSearch)}
      <main class="main-area">
        <div class="wrap">
          <div class="cabecalho-catalogo">
            <h1>${isSearch
              ? `Resultados para "${escapeHtml(state.query)}"`
              : window.PORTAL_CONFIG.tagline
            }</h1>
            <p class="sub-contador">
              Acompanhamos o preço de <strong>${allProducts.length}</strong> ofertas monitoradas (Amazon + Mercado Livre)
              ${isSearch ? ` · ${filtered.length} encontrada(s) no catálogo` : ""}
              ${isSearch ? ` · <a href="#/" id="limpar-busca" style="text-decoration:underline;font-weight:700;">Limpar busca</a>` : ""}
            </p>
          </div>

          <div class="categorias">${categoriesHtml}</div>

          <div class="barra-ordem">
            <span>Exibindo <strong>${pageItems.length}</strong> de <strong>${filtered.length}</strong> ofertas</span>
            <div>
              <label for="ordem-s" style="font-weight:700;font-size:0.88rem;margin-right:6px;">Ordenar:</label>
              <select id="ordem-s" class="ordem-select">
                <option value="desconto" ${state.sort === "desconto" ? "selected" : ""}>Maior queda de preço</option>
                <option value="vendidos" ${state.sort === "vendidos" ? "selected" : ""}>Mais vendidos</option>
                <option value="menor" ${state.sort === "menor" ? "selected" : ""}>Menor preço</option>
                <option value="maior" ${state.sort === "maior" ? "selected" : ""}>Maior preço</option>
                <option value="recentes" ${state.sort === "recentes" ? "selected" : ""}>Adicionados recentemente</option>
              </select>
            </div>
          </div>

          ${pageItems.length
            ? `<div class="grade-ofertas">${pageItems.map(renderCard).join("")}</div>`
            : ""
          }

          ${paginationHtml}

          ${isSearch
            ? renderAmazonUniversalFallback(state.query, pageItems.length > 0)
            : ""
          }
        </div>
      </main>
    `;

    bindHeroCarousel();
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
    const padL = 70;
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

    // Step-line path
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 1; i < coords.length; i++) {
      d += ` H ${coords[i].x.toFixed(1)} V ${coords[i].y.toFixed(1)}`;
    }

    const minY = (padT + (1 - (stats.min - minP) / rangeP) * plotH).toFixed(1);

    const xLabels = coords.map((c) =>
      `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#4A4A4A" font-weight="600">${escapeHtml(c.label)}</text>`
    ).join("");

    const circles = coords.map((c, idx) =>
      `<circle class="chart-pt" data-idx="${idx}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="#111111" stroke="#FFD60A" stroke-width="2" style="cursor:pointer;"/>`
    ).join("");

    return `
      <div class="chart-wrap" id="chart-wrap">
        <div class="chart-tooltip" id="chart-tooltip"></div>
        <svg viewBox="0 0 ${W} ${H}" class="chart-svg" id="chart-svg">
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#D5D5D0" stroke-width="1"/>
          <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#D5D5D0" stroke-width="1"/>
          <line x1="${padL}" y1="${minY}" x2="${W - padR}" y2="${minY}" stroke="#D7263D" stroke-width="1.5" stroke-dasharray="5 4"/>
          <text x="${padL - 8}" y="${Number(minY) + 4}" text-anchor="end" font-size="11" fill="#D7263D" font-weight="800">${formatBRL(stats.min)}</text>
          <text x="${padL - 8}" y="${padT + 8}" text-anchor="end" font-size="11" fill="#4A4A4A" font-weight="700">${formatBRL(stats.max)}</text>
          <path d="${d}" fill="none" stroke="#111111" stroke-width="3"/>
          <line id="chart-crosshair" x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="#111111" stroke-width="1" stroke-dasharray="3 3" style="display:none;"/>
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
        ${renderSearchBand(true)}
        <main class="main-area"><div class="wrap">
          <div class="painel-box">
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
      ${renderSearchBand(true)}
      <main class="main-area">
        <div class="wrap">
          <nav class="breadcrumb" aria-label="Caminho">
            <a href="#/">Ofertas</a> /
            <a href="#/" id="crumb-cat">${escapeHtml(product.category)}</a> /
            <span>${escapeHtml(product.title)}</span>
          </nav>

          <div class="detalhe-grid">
            <div class="detalhe-img">${renderProductMedia(product)}</div>
            <div class="detalhe-info">
              ${renderSelos(stats)}
              <h1>${escapeHtml(product.title)}</h1>
              <div class="detalhe-preco">${formatBRL(product.price)}</div>
              <div class="detalhe-coleta">
                Preço coletado em ${escapeHtml(product.collectedAt || "hoje")} · ${window.PortalLinks.storeLabel(product)}
                ${product.asin ? `· ASIN: <code>${escapeHtml(product.asin)}</code>` : ""}
                · ★ ${product.rating}% · ${product.sold} vendidos
              </div>
              <div class="detalhe-cta-box">
                <a href="${window.PortalLinks.buyUrl(product)}" target="_blank" rel="sponsored nofollow noopener" class="btn">
                  Comprar ${product.store === "mercadolivre" ? "no Mercado Livre" : "na Amazon"} →
                </a>
                <a href="${product.store === "mercadolivre" ? window.PortalLinks.mlSearchUrl(product.title) : window.PortalLinks.searchUrl(product.title)}" target="_blank" rel="sponsored nofollow noopener" class="btn btn-papel">
                  Comparar resultados na loja ↗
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
                <span>■ Média: ${formatBRL(stats.avg)}</span>
                <span style="color:var(--vermelho);">■ Hoje: ${formatBRL(product.price)}</span>
              </div>
            </div>

            ${renderPriceChart(product, stats)}

            <details class="tabela-detalhes">
              <summary>Ver como tabela</summary>
              <table class="tabela-precos">
                <thead>
                  <tr><th>Desde</th><th>Preço</th></tr>
                </thead>
                <tbody>${tableRows}</tbody>
              </table>
            </details>
          </section>

          ${related.length ? `
            <section>
              <h2 style="font-size:1.3rem;font-weight:900;margin-bottom:16px;">Mais em ${escapeHtml(product.category)}</h2>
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

    // Bind interactive chart tooltip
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
            <option value="">-- Selecione ${slot.label} --</option>
            ${options.map((o) => `
              <option value="${o.id}" ${o.id === selectedId ? "selected" : ""}>
                ${escapeHtml(o.title)} — ${formatBRL(o.price)}
              </option>
            `).join("")}
          </select>
        </div>
      `;
    }).join("");

    // Voltage check across selected appliances
    const voltages = new Set(
      Object.values(selectedProducts)
        .map((p) => p.specs?.voltage)
        .filter(Boolean)
    );
    const compatMessages = [];
    if (voltages.size > 1) {
      compatMessages.push({
        ok: false,
        text: `Atenção: você selecionou eletrodomésticos 127V e 220V juntos. Confira a voltagem da sua casa antes de finalizar.`
      });
    } else if (voltages.size === 1) {
      const v = Array.from(voltages)[0];
      compatMessages.push({
        ok: true,
        text: `Voltagem uniforme nos eletros selecionados: ${v}`
      });
    }

    const buyLinksHtml = Object.values(selectedProducts).map((p) => `
      <a href="${window.PortalLinks.buyUrl(p)}" target="_blank" rel="sponsored nofollow noopener" class="btn btn-papel" style="width:100%;margin-bottom:8px;justify-content:space-between;">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.category)}</span>
        <strong>${formatBRL(p.price)} ↗</strong>
      </a>
    `).join("");

    $app.innerHTML = `
      <main class="main-area">
        <div class="wrap">
          <div class="cabecalho-catalogo">
            <h1>Mobiliar Casa com verificação de preços</h1>
            <p class="sub-contador">Monte a lista completa de móveis e eletrodomésticos e compre direto nas lojas parceiras.</p>
          </div>

          <div class="pc-grid">
            <div>${slotsHtml}</div>
            <aside class="pc-resumo">
              <div style="font-size:0.8rem;font-weight:800;text-transform:uppercase;">Orçamento estimado da casa</div>
              <div style="font-size:2.2rem;font-weight:900;margin:6px 0 14px;">${formatBRL(total)}</div>
              ${compatMessages.map((m) => `
                <div class="alerta-compat ${m.ok ? "ok" : "erro"}">${escapeHtml(m.text)}</div>
              `).join("")}
              ${buyLinksHtml || `<p style="font-size:0.88rem;font-weight:600;">Selecione ao menos um móvel ou eletrodoméstico para gerar os links de compra.</p>`}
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

  function renderAdmin() {
    setActiveNav("admin");
    const currentTag = window.PortalLinks.getTag();
    const currentMlEtiqueta = window.PortalLinks.getMlEtiqueta();
    const currentMlTool = window.PortalLinks.getMlTool();
    const currentName = window.PortalLinks.getSiteName();

    $app.innerHTML = `
      <main class="main-area">
        <div class="wrap">
          <div class="cabecalho-catalogo">
            <h1>Configurar Portal e Tags de Afiliado (Amazon + Mercado Livre)</h1>
            <p class="sub-contador">Personalize sua tag da Amazon, sua Etiqueta do Mercado Livre e adicione novos produtos ao catálogo local.</p>
          </div>

          <div class="pc-grid">
            <section class="painel-box">
              <h2 style="margin-top:0;">1. Identidade e Tags de Afiliado</h2>
              <form id="form-config">
                <div class="form-campo">
                  <label for="cfg-name">Nome do Portal</label>
                  <input id="cfg-name" type="text" value="${escapeHtml(currentName)}" required>
                </div>
                <div class="form-campo">
                  <label for="cfg-tag">Tag de Associado Amazon Brasil (ex: meucanal-20)</label>
                  <input id="cfg-tag" type="text" value="${escapeHtml(currentTag)}" required>
                </div>
                <div class="form-campo">
                  <label for="cfg-ml-etiqueta">Mercado Livre · Etiqueta (<code>matt_word</code>)</label>
                  <input id="cfg-ml-etiqueta" type="text" value="${escapeHtml(currentMlEtiqueta)}" placeholder="Ex: meucanal">
                </div>
                <div class="form-campo">
                  <label for="cfg-ml-tool">Mercado Livre · Código da Ferramenta (<code>matt_tool</code>)</label>
                  <input id="cfg-ml-tool" type="text" value="${escapeHtml(currentMlTool)}" placeholder="Ex: 12345678 (copiado de um link gerado no painel ML)">
                </div>
                <button type="submit" class="btn btn-amarelo">Salvar configuração</button>
                <span id="cfg-status" style="margin-left:10px;font-weight:700;color:var(--verde);"></span>
              </form>
            </section>

            <section class="painel-box">
              <h2 style="margin-top:0;">2. Gerar Link de Afiliado Rápido</h2>
              <div class="form-campo">
                <label for="quick-store">Loja</label>
                <select id="quick-store">
                  <option value="amazon">Amazon Brasil</option>
                  <option value="mercadolivre">Mercado Livre</option>
                </select>
              </div>
              <div class="form-campo">
                <label for="quick-asin">ASIN, URL ou termo de busca</label>
                <input id="quick-asin" type="text" placeholder="Ex: B0BBWH1R8H ou geladeira frost free">
              </div>
              <button type="button" id="btn-gen-link" class="btn">Gerar Link</button>
              <div id="gen-link-out" style="margin-top:12px;word-break:break-all;font-size:0.86rem;font-weight:700;"></div>
            </section>
          </div>

          <section class="painel-box">
            <h2 style="margin-top:0;">3. Adicionar Produto ao Catálogo</h2>
            <form id="form-add-prod">
              <div class="form-campo">
                <label for="prod-title">Título do Produto</label>
                <input id="prod-title" type="text" placeholder="Ex: Monitor Gamer LG UltraGear 24 Full HD 144Hz" required>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;">
                <div class="form-campo">
                  <label for="prod-store">Loja</label>
                  <select id="prod-store">
                    <option value="amazon">Amazon Brasil</option>
                    <option value="mercadolivre">Mercado Livre</option>
                  </select>
                </div>
                <div class="form-campo">
                  <label for="prod-asin">ASIN (Amazon) ou Link /sec/ (Mercado Livre)</label>
                  <input id="prod-asin" type="text" placeholder="Ex: B0C5S3L123 ou https://mercadolivre.com/sec/..." required>
                </div>
                <div class="form-campo">
                  <label for="prod-price">Preço Atual (R$)</label>
                  <input id="prod-price" type="number" step="0.01" placeholder="899.90" required>
                </div>
                <div class="form-campo">
                  <label for="prod-cat">Categoria</label>
                  <select id="prod-cat">
                    <option value="geladeiras|Geladeiras">Geladeiras</option>
                    <option value="fogoes|Fogões">Fogões</option>
                    <option value="lavanderia|Lavanderia">Lavanderia</option>
                    <option value="micro-ondas|Micro-ondas">Micro-ondas</option>
                    <option value="eletroportateis|Eletroportáteis">Eletroportáteis</option>
                    <option value="sala|Sala de Estar">Sala de Estar</option>
                    <option value="cozinha|Móveis de Cozinha">Móveis de Cozinha</option>
                    <option value="quarto|Quarto">Quarto</option>
                    <option value="organizacao|Organização">Organização</option>
                  </select>
                </div>
              </div>
              <div class="form-campo">
                <label for="prod-img">URL da Imagem (opcional, direto da Amazon ou Mercado Livre)</label>
                <input id="prod-img" type="url" placeholder="https://m.media-amazon.com/images/I/...">
              </div>
              <button type="submit" class="btn">Adicionar ao Catálogo</button>
              <span id="prod-status" style="margin-left:10px;font-weight:700;color:var(--verde);"></span>
            </form>
          </section>
        </div>
      </main>
    `;

    document.getElementById("form-config").addEventListener("submit", (e) => {
      e.preventDefault();
      const siteName = document.getElementById("cfg-name").value.trim();
      const amazonTag = document.getElementById("cfg-tag").value.trim();
      const mlEtiqueta = document.getElementById("cfg-ml-etiqueta").value.trim();
      const mlTool = document.getElementById("cfg-ml-tool").value.trim();
      localStorage.setItem(
        window.PORTAL_CONFIG.storageKeyConfig,
        JSON.stringify({ siteName, amazonTag, mlEtiqueta, mlTool })
      );
      renderHeaderMeta();
      document.getElementById("cfg-status").textContent = "Salvo!";
    });

    document.getElementById("btn-gen-link").addEventListener("click", () => {
      const store = document.getElementById("quick-store").value;
      const val = document.getElementById("quick-asin").value.trim();
      if (!val) return;
      let url = "";
      if (store === "mercadolivre") {
        url = val.startsWith("http") ? window.PortalLinks.mlProductUrl({ affiliateUrl: val }) : window.PortalLinks.mlSearchUrl(val);
      } else {
        const isAsin = /^[A-Z0-9]{10}$/i.test(val);
        url = isAsin ? window.PortalLinks.productUrl(val) : window.PortalLinks.searchUrl(val);
      }
      document.getElementById("gen-link-out").innerHTML = `<a href="${escapeHtml(url)}" target="_blank" rel="sponsored nofollow noopener" style="text-decoration:underline;">${escapeHtml(url)}</a>`;
    });

    document.getElementById("form-add-prod").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("prod-title").value.trim();
      const store = document.getElementById("prod-store").value;
      const refVal = document.getElementById("prod-asin").value.trim();
      const price = Number(document.getElementById("prod-price").value);
      const [categorySlug, category] = document.getElementById("prod-cat").value.split("|");
      const imageUrl = document.getElementById("prod-img").value.trim();

      const newProduct = {
        id: Date.now(),
        slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        title,
        store,
        category,
        categorySlug,
        asin: store === "amazon" ? refVal.toUpperCase() : "",
        affiliateUrl: store === "mercadolivre" ? refVal : "",
        price,
        imageUrl: imageUrl || "",
        rating: 95,
        sold: 100,
        addedAt: new Date().toISOString().slice(0, 10),
        collectedAt: "Agora",
        featured: true,
        history: [
          { date: "Anterior", label: "Média 30d", price: Number((price * 1.15).toFixed(2)) },
          { date: "Hoje", label: "Hoje", price }
        ]
      };

      let custom = [];
      try {
        custom = JSON.parse(localStorage.getItem(window.PORTAL_CONFIG.storageKeyCustomProducts) || "[]");
      } catch (_) {}
      custom.unshift(newProduct);
      localStorage.setItem(window.PORTAL_CONFIG.storageKeyCustomProducts, JSON.stringify(custom));
      document.getElementById("prod-status").textContent = "Produto adicionado!";
      e.target.reset();
    });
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
    if (hash.startsWith("#/admin")) {
      renderAdmin();
      return;
    }
    renderHome();
  }

  window.addEventListener("hashchange", route);
  route();
})();

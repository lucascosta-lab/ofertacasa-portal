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

  function renderProductMedia(product) {
    if (product.imageUrl) {
      return `<img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.title)}" referrerpolicy="no-referrer" loading="lazy">`;
    }
    return `<svg viewBox="0 0 120 120" width="96" height="96" aria-label="${escapeHtml(product.title)}"><rect x="16" y="16" width="88" height="88" rx="18" fill="#F2ECE1" stroke="#D5CBB8" stroke-width="2"/><path d="M34 62l26-22 26 22v24H34V62z" fill="#C45C3E" opacity="0.85"/></svg>`;
  }

  function renderSelos(stats) {
    const parts = [];
    if (stats.pctBelowAvg > 0) {
      parts.push(`<span class="selo neutro">-${stats.pctBelowAvg}% vs. média</span>`);
    }
    if (stats.isLowest) {
      parts.push(`<span class="selo">Menor preço em ${stats.daysCount} dias</span>`);
    }
    return parts.length ? `<div class="selos">${parts.join("")}</div>` : "";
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

  function renderCompactSearch() {
    return `
      <section class="busca-strip">
        <div class="wrap">
          <form class="busca-pill" id="form-busca">
            <input
              id="busca-q"
              type="search"
              name="q"
              value="${escapeHtml(state.query)}"
              placeholder="Busque móveis, eletrodomésticos ou qualquer item para sua casa..."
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
      <section class="hero-editorial">
        <div class="wrap hero-grid">
          <div>
            <div class="hero-eyebrow">Curadoria Casa &amp; Eletro · Amazon e Mercado Livre</div>
            <h1 class="hero-headline">${escapeHtml(window.PORTAL_CONFIG.tagline)}</h1>
            <p class="hero-sub">
              Compare o valor de hoje com o histórico real de preços em móveis e eletrodomésticos — ou pesquise qualquer item para sua casa.
            </p>
            <form class="busca-pill" id="form-busca">
              <input
                id="busca-q"
                type="search"
                name="q"
                value="${escapeHtml(state.query)}"
                placeholder="O que você procura? Ex: geladeira, cama box, sofá, air fryer..."
              >
              <button type="submit" class="btn">Pesquisar</button>
            </form>
            <div class="busca-sugestoes">
              <span>Mais buscados:</span>
              ${chips.map((c) => `
                <button type="button" class="sugestao-chip" data-chip="${escapeHtml(c)}">${escapeHtml(c)}</button>
              `).join("")}
            </div>
          </div>

          ${current ? `
            <aside class="hero-destaque" aria-label="Achado em destaque">
              <div class="hero-destaque-top">
                <span class="hero-destaque-tag">Achado do dia · ${stats.pctBelowAvg > 0 ? `-${stats.pctBelowAvg}%` : "Oferta"}</span>
                <div class="hero-nav-btns">
                  <button type="button" class="icon-btn" id="hero-prev" aria-label="Anterior">←</button>
                  <button type="button" class="icon-btn" id="hero-next" aria-label="Próximo">→</button>
                </div>
              </div>
              <a href="#/p/${current.id}-${escapeHtml(current.slug)}" class="hero-destaque-img">
                ${renderProductMedia(current)}
              </a>
              <h2 class="hero-destaque-titulo">
                <a href="#/p/${current.id}-${escapeHtml(current.slug)}">${escapeHtml(current.title)}</a>
              </h2>
              <div class="hero-destaque-preco-row">
                <span class="oferta-preco">${formatBRL(current.price)}</span>
                ${stats.avg > current.price ? `<span class="oferta-preco-antigo">${formatBRL(stats.avg)}</span>` : ""}
              </div>
              <div style="display:flex;gap:8px;">
                <a href="${window.PortalLinks.buyUrl(current)}" target="_blank" rel="sponsored nofollow noopener" class="btn" style="flex:1;">
                  Ver na loja ↗
                </a>
                <a href="#/p/${current.id}-${escapeHtml(current.slug)}" class="btn btn-outline">
                  Histórico
                </a>
              </div>
            </aside>
          ` : ""}
        </div>
      </section>
    `;
  }

  function renderUniversalFallback(query, hasLocalMatches) {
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
            <h2>${hasLocalMatches
              ? `Quer explorar mais opções de "${escapeHtml(cleanQ)}"?`
              : `Não encontramos "${escapeHtml(cleanQ)}" no garimpo de hoje.`
            }</h2>
            <p>
              Preparamos sua busca direta nas lojas parceiras. Comprando por aqui, você apoia nossa curadoria sem pagar nada a mais por isso.
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a
              href="${window.PortalLinks.searchUrl(cleanQ)}"
              target="_blank"
              rel="sponsored nofollow noopener"
              class="btn"
            >
              Ver "${escapeHtml(cleanQ)}" na Amazon →
            </a>
            <a
              href="${window.PortalLinks.mlSearchUrl(cleanQ)}"
              target="_blank"
              rel="sponsored nofollow noopener"
              class="btn btn-dark"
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
          <div class="oferta-cat">${escapeHtml(p.category)} · ${storeName}</div>
          ${renderSelos(stats)}
          <h3 class="oferta-titulo">
            <a href="#/p/${p.id}-${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a>
          </h3>
          <div class="oferta-precos">
            <span class="oferta-preco">${formatBRL(p.price)}</span>
            ${stats.avg > p.price ? `<span class="oferta-preco-antigo">${formatBRL(stats.avg)}</span>` : ""}
          </div>
          <div class="oferta-meta">★ ${p.rating}% aprovação · ${p.sold} pedidos</div>
          <div class="oferta-rodape">
            <a href="${window.PortalLinks.buyUrl(p)}" target="_blank" rel="sponsored nofollow noopener" class="btn">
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
        state.query = chip.getAttribute("data-chip");
        state.page = 1;
        renderHome();
      });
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
          <div class="section-header">
            <div>
              <h2>${isSearch ? `Resultados para "${escapeHtml(state.query)}"` : "Garimpo da semana"}</h2>
              <p class="sub-contador">
                ${isSearch
                  ? `${filtered.length} oferta(s) encontrada(s) no catálogo · <a href="#/" id="limpar-busca" style="color:var(--accent);font-weight:700;">Limpar busca</a>`
                  : `Acompanhamos ${allProducts.length} itens selecionados com histórico real de preços.`
                }
              </p>
            </div>
          </div>

          <div class="categorias">${categoriesHtml}</div>

          <div class="barra-ordem">
            <span>Exibindo <strong>${pageItems.length}</strong> de <strong>${filtered.length}</strong> ofertas</span>
            <div>
              <label for="ordem-s" style="font-weight:600;margin-right:8px;">Ordenar por:</label>
              <select id="ordem-s" class="ordem-select">
                <option value="desconto" ${state.sort === "desconto" ? "selected" : ""}>Maior desconto vs. média</option>
                <option value="vendidos" ${state.sort === "vendidos" ? "selected" : ""}>Mais procurados</option>
                <option value="menor" ${state.sort === "menor" ? "selected" : ""}>Menor preço</option>
                <option value="maior" ${state.sort === "maior" ? "selected" : ""}>Maior preço</option>
                <option value="recentes" ${state.sort === "recentes" ? "selected" : ""}>Mais recentes</option>
              </select>
            </div>
          </div>

          ${pageItems.length
            ? `<div class="grade-ofertas">${pageItems.map(renderCard).join("")}</div>`
            : ""
          }

          ${paginationHtml}

          ${isSearch ? renderUniversalFallback(state.query, pageItems.length > 0) : ""}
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
      `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#6B655E" font-weight="600">${escapeHtml(c.label)}</text>`
    ).join("");

    const circles = coords.map((c, idx) =>
      `<circle class="chart-pt" data-idx="${idx}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5.5" fill="#C45C3E" stroke="#FFFFFF" stroke-width="2.5" style="cursor:pointer;"/>`
    ).join("");

    return `
      <div class="chart-wrap" id="chart-wrap">
        <div class="chart-tooltip" id="chart-tooltip"></div>
        <svg viewBox="0 0 ${W} ${H}" class="chart-svg" id="chart-svg">
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#E6DFD3" stroke-width="1"/>
          <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#E6DFD3" stroke-width="1"/>
          <line x1="${padL}" y1="${minY}" x2="${W - padR}" y2="${minY}" stroke="#2E6F4E" stroke-width="1.5" stroke-dasharray="5 4"/>
          <text x="${padL - 10}" y="${Number(minY) + 4}" text-anchor="end" font-size="11" fill="#2E6F4E" font-weight="700">${formatBRL(stats.min)}</text>
          <text x="${padL - 10}" y="${padT + 8}" text-anchor="end" font-size="11" fill="#6B655E" font-weight="600">${formatBRL(stats.max)}</text>
          <path d="${d}" fill="none" stroke="#C45C3E" stroke-width="3" stroke-linejoin="round"/>
          <line id="chart-crosshair" x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="#1F1D1A" stroke-width="1" stroke-dasharray="3 3" style="display:none;"/>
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
              <div class="detalhe-coleta">
                Atualizado em ${escapeHtml(product.collectedAt || "hoje")} · ${window.PortalLinks.storeLabel(product)}
                ${product.asin ? `· ASIN: <code>${escapeHtml(product.asin)}</code>` : ""}
                · ★ ${product.rating}% · ${product.sold} pedidos
              </div>
              <div class="detalhe-cta-box">
                <a href="${window.PortalLinks.buyUrl(product)}" target="_blank" rel="sponsored nofollow noopener" class="btn">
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
                <span>● Média do período: <strong>${formatBRL(stats.avg)}</strong></span>
                <span style="color:var(--accent);">● Preço de hoje: <strong>${formatBRL(product.price)}</strong></span>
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
              <p class="sub-contador">Planeje os móveis e eletrodomésticos do seu lar com cálculo de orçamento e verificação de voltagem.</p>
            </div>
          </div>

          <div class="pc-grid">
            <div>${slotsHtml}</div>
            <aside class="pc-resumo">
              <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--ink-muted);">Orçamento estimado</div>
              <div style="font-family:var(--font-serif);font-size:2.2rem;font-weight:700;margin:6px 0 14px;">${formatBRL(total)}</div>
              ${compatMessages.map((m) => `
                <div class="alerta-compat ${m.ok ? "ok" : "erro"}">${escapeHtml(m.text)}</div>
              `).join("")}
              ${buyLinksHtml || `<p style="font-size:0.88rem;color:var(--ink-muted);">Selecione ao menos um item ao lado para gerar os links de compra.</p>`}
              <button type="button" id="limpar-casa" class="btn btn-dark" style="width:100%;margin-top:8px;">Limpar lista</button>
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
          <div class="section-header">
            <div>
              <h1>Configurações &amp; Tags de Afiliado</h1>
              <p class="sub-contador">Gerencie sua identidade, tags da Amazon e Mercado Livre e adicione novos produtos ao catálogo.</p>
            </div>
          </div>

          <div class="pc-grid">
            <section class="painel-box">
              <h2 style="font-family:var(--font-serif);margin-top:0;">1. Identidade e Tags</h2>
              <form id="form-config">
                <div class="form-campo">
                  <label for="cfg-name">Nome do Portal</label>
                  <input id="cfg-name" type="text" value="${escapeHtml(currentName)}" required>
                </div>
                <div class="form-campo">
                  <label for="cfg-tag">Tag de Associado Amazon Brasil</label>
                  <input id="cfg-tag" type="text" value="${escapeHtml(currentTag)}" required>
                </div>
                <div class="form-campo">
                  <label for="cfg-ml-etiqueta">Mercado Livre · Etiqueta (<code>matt_word</code>)</label>
                  <input id="cfg-ml-etiqueta" type="text" value="${escapeHtml(currentMlEtiqueta)}" placeholder="Ex: costalucas">
                </div>
                <div class="form-campo">
                  <label for="cfg-ml-tool">Mercado Livre · Código da Ferramenta (<code>matt_tool</code>)</label>
                  <input id="cfg-ml-tool" type="text" value="${escapeHtml(currentMlTool)}" placeholder="Ex: 12345678">
                </div>
                <button type="submit" class="btn">Salvar configurações</button>
                <span id="cfg-status" style="margin-left:10px;font-weight:700;color:var(--sage);"></span>
              </form>
            </section>

            <section class="painel-box">
              <h2 style="font-family:var(--font-serif);margin-top:0;">2. Gerador de Link Rápido</h2>
              <div class="form-campo">
                <label for="quick-store">Loja</label>
                <select id="quick-store">
                  <option value="amazon">Amazon Brasil</option>
                  <option value="mercadolivre">Mercado Livre</option>
                </select>
              </div>
              <div class="form-campo">
                <label for="quick-asin">ASIN, URL ou termo de busca</label>
                <input id="quick-asin" type="text" placeholder="Ex: B0FVMH1K2Y ou geladeira frost free">
              </div>
              <button type="button" id="btn-gen-link" class="btn btn-dark">Gerar Link</button>
              <div id="gen-link-out" style="margin-top:12px;word-break:break-all;font-size:0.86rem;font-weight:600;"></div>
            </section>
          </div>

          <section class="painel-box">
            <h2 style="font-family:var(--font-serif);margin-top:0;">3. Adicionar Produto ao Catálogo</h2>
            <form id="form-add-prod">
              <div class="form-campo">
                <label for="prod-title">Título do Produto</label>
                <input id="prod-title" type="text" placeholder="Ex: Cama Box Casal Ortobom Conjugada" required>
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
                  <label for="prod-asin">ASIN (Amazon) ou Link /sec/ (ML)</label>
                  <input id="prod-asin" type="text" placeholder="Ex: B0FVMH1K2Y ou https://mercadolivre.com/sec/..." required>
                </div>
                <div class="form-campo">
                  <label for="prod-price">Preço Atual (R$)</label>
                  <input id="prod-price" type="number" step="0.01" placeholder="1299.90" required>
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
                <label for="prod-img">URL da Imagem (direto da Amazon ou Mercado Livre)</label>
                <input id="prod-img" type="url" placeholder="https://m.media-amazon.com/images/I/...">
              </div>
              <button type="submit" class="btn">Adicionar ao Catálogo</button>
              <span id="prod-status" style="margin-left:10px;font-weight:700;color:var(--sage);"></span>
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
      document.getElementById("gen-link-out").innerHTML = `<a href="${escapeHtml(url)}" target="_blank" rel="sponsored nofollow noopener" style="color:var(--accent);text-decoration:underline;">${escapeHtml(url)}</a>`;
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

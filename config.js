/**
 * Configuração central do Portal de Ofertas (Afiliado Amazon + Mercado Livre).
 * Foco: Móveis, Eletrodomésticos e Casa.
 */
window.PORTAL_CONFIG = {
  siteName: "OfertaCasa AI",
  tagline: "Ofertas de móveis e eletrodomésticos, conferidas no histórico de preços.",
  amazonDomain: "https://www.amazon.com.br",
  amazonTag: "costalucas-20", // Tag de Associado da Amazon Brasil
  mlEtiqueta: "costalucas", // Etiqueta (matt_word) do Mercado Livre Afiliados
  mlTool: "", // Código matt_tool (opcional para /sec/, recomendado para URLs dinâmicas)
  itemsPerPage: 12,
  storageKeyConfig: "ofertas_portal_config_v1",
  storageKeyCustomProducts: "ofertas_portal_custom_products_v1",
  storageKeyHouseBuild: "ofertas_portal_house_build_v1"
};

window.PortalLinks = {
  _getSaved() {
    try {
      return JSON.parse(localStorage.getItem(window.PORTAL_CONFIG.storageKeyConfig) || "{}");
    } catch (_) {
      return {};
    }
  },

  getTag() {
    const saved = this._getSaved();
    return (saved.amazonTag && saved.amazonTag.trim()) || window.PORTAL_CONFIG.amazonTag;
  },

  getMlEtiqueta() {
    const saved = this._getSaved();
    return (saved.mlEtiqueta && saved.mlEtiqueta.trim()) || window.PORTAL_CONFIG.mlEtiqueta;
  },

  getMlTool() {
    const saved = this._getSaved();
    return (saved.mlTool && saved.mlTool.trim()) || window.PORTAL_CONFIG.mlTool;
  },

  getSiteName() {
    const saved = this._getSaved();
    return (saved.siteName && saved.siteName.trim()) || window.PORTAL_CONFIG.siteName;
  },

  productUrl(asin) {
    const tag = encodeURIComponent(this.getTag());
    const cleanAsin = String(asin || "").trim().toUpperCase();
    return `${window.PORTAL_CONFIG.amazonDomain}/dp/${cleanAsin}?tag=${tag}&linkCode=ogi&th=1&psc=1`;
  },

  searchUrl(query, department) {
    const tag = encodeURIComponent(this.getTag());
    const q = encodeURIComponent(String(query || "").trim());
    let url = `${window.PORTAL_CONFIG.amazonDomain}/s?k=${q}&tag=${tag}`;
    if (department) {
      url += `&i=${encodeURIComponent(department)}`;
    }
    return url;
  },

  _appendMlParams(rawUrl) {
    const etiqueta = this.getMlEtiqueta();
    const tool = this.getMlTool();
    if (!etiqueta && !tool) return rawUrl;
    try {
      const u = new URL(rawUrl);
      if (etiqueta) u.searchParams.set("matt_word", etiqueta);
      if (tool) u.searchParams.set("matt_tool", tool);
      return u.toString();
    } catch (_) {
      return rawUrl;
    }
  },

  mlProductUrl(product) {
    const raw = String(product.affiliateUrl || product.mlUrl || "").trim();
    if (!raw) {
      return this.mlSearchUrl(product.title || "");
    }
    if (raw.includes("/sec/") || raw.includes("meli.la/")) {
      return raw;
    }
    return this._appendMlParams(raw);
  },

  mlSearchUrl(query) {
    const slug = encodeURIComponent(String(query || "").trim().replace(/\s+/g, "-"));
    const base = `https://lista.mercadolivre.com.br/${slug}`;
    return this._appendMlParams(base);
  },

  buyUrl(product) {
    if (product && product.store === "mercadolivre") {
      return this.mlProductUrl(product);
    }
    return this.productUrl(product.asin);
  },

  storeLabel(product) {
    return product && product.store === "mercadolivre" ? "Mercado Livre" : "Amazon Brasil";
  }
};

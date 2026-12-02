const App = {
  settings: null,
  currentView: "pos",
  _toastTimer: null,

  async init() {
    await DB.open();
    await DB.seedIfNeeded();
    this.settings = await DB.getSettings();
    this.updateHeaderUI();
    await this.updateLowStockBadge();
    this.bindNav();
    this.bindModal();
    this.bindShortcuts();
    this.navigate("pos");
  },

  updateHeaderUI() {
    const name = this.settings.storeName || "SmartPOS Pro";
    document.getElementById("sidebar-store-name").textContent = name;
    document.getElementById("mobile-store-name").textContent = name;
  },

  async updateLowStockBadge() {
    const products = await DB.getAll("products");
    const lowCount = products.filter((p) => Number(p.stock) <= Number(p.minStock)).length;
    const badge = document.getElementById("low-stock-badge");
    if (lowCount > 0) {
      badge.textContent = lowCount;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  },

  bindNav() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.navigate(btn.dataset.view));
    });
  },

  navigate(view) {
    this.currentView = view;
    document.querySelectorAll(".view-section").forEach((sec) => sec.classList.add("hidden"));
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.remove("hidden");

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });

    if (view === "pos" && window.POS) POS.render();
    if (view === "inventory" && window.Inventory) Inventory.render();
    if (view === "customers" && window.Customers) Customers.render();
    if (view === "reports" && window.Reports) Reports.render();
    if (view === "settings" && window.Settings) Settings.render();
  },

  bindModal() {
    document.getElementById("modal-close-btn").addEventListener("click", () => this.closeModal());
    document.getElementById("app-modal").addEventListener("click", (e) => {
      if (e.target.id === "app-modal") this.closeModal();
    });
  },

  openModal(title, htmlContent) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = htmlContent;
    document.getElementById("app-modal").classList.remove("hidden");
  },

  closeModal() {
    document.getElementById("app-modal").classList.add("hidden");
    document.getElementById("modal-body").innerHTML = "";
  },

  bindShortcuts() {
    document.addEventListener("keydown", (e) => {
      if (e.key === "F2") {
        e.preventDefault();
        if (this.currentView !== "pos") this.navigate("pos");
        setTimeout(() => document.getElementById("pos-search").focus(), 50);
      }
      if (e.key === "Escape") {
        this.closeModal();
      }
    });
  },

  toast(msg, type = "info") {
    const el = document.getElementById("app-toast");
    const styles = {
      success: "bg-emerald-950/95 border-emerald-500 text-emerald-200",
      error: "bg-rose-950/95 border-rose-500 text-rose-200",
      info: "bg-slate-900/95 border-indigo-500 text-white"
    };
    el.className = `no-print fixed top-5 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-xl text-sm font-bold shadow-2xl border ${styles[type] || styles.info}`;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
  },

  formatMoney(val) {
    const num = Number(val) || 0;
    return `${num.toLocaleString("ar-EG", { maximumFractionDigits: 2 })} ${this.settings?.currency || "ج.م"}`;
  },

  escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
};

document.addEventListener("DOMContentLoaded", () => App.init());
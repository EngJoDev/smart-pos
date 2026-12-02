const DB_NAME = "SmartPOS_Pro_DB";
const DB_VERSION = 1;

const DEFAULT_SETTINGS = {
  key: "storeSettings",
  storeName: "متجر النخبة الذكي",
  phone: "01000000000",
  address: "القاهرة - مصر",
  currency: "ج.م",
  taxRate: 0,
  receiptFooter: "شكراً لزيارتكم • البضاعة المباعة ترد وتستبدل خلال 14 يوماً بالفاتورة",
  seeded: false
};

const DB = {
  _db: null,

  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("products")) {
          const pStore = db.createObjectStore("products", { keyPath: "id", autoIncrement: true });
          pStore.createIndex("barcode", "barcode", { unique: false });
          pStore.createIndex("category", "category", { unique: false });
        }
        if (!db.objectStoreNames.contains("sales")) {
          const sStore = db.createObjectStore("sales", { keyPath: "id", autoIncrement: true });
          sStore.createIndex("date", "date", { unique: false });
          sStore.createIndex("customerId", "customerId", { unique: false });
        }
        if (!db.objectStoreNames.contains("customers")) {
          db.createObjectStore("customers", { keyPath: "id", autoIncrement: true });
        }
        if (!db.objectStoreNames.contains("expenses")) {
          db.createObjectStore("expenses", { keyPath: "id", autoIncrement: true });
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }
      };

      request.onsuccess = (e) => {
        this._db = e.target.result;
        resolve(this._db);
      };

      request.onerror = (e) => reject(e.target.error);
    });
  },

  async tx(storeName, mode, operation) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const req = operation(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  getAll(storeName) {
    return this.tx(storeName, "readonly", (s) => s.getAll());
  },

  get(storeName, key) {
    return this.tx(storeName, "readonly", (s) => s.get(key));
  },

  add(storeName, item) {
    return this.tx(storeName, "readwrite", (s) => s.add(item));
  },

  put(storeName, item) {
    return this.tx(storeName, "readwrite", (s) => s.put(item));
  },

  delete(storeName, key) {
    return this.tx(storeName, "readwrite", (s) => s.delete(key));
  },

  clear(storeName) {
    return this.tx(storeName, "readwrite", (s) => s.clear());
  },

  async getSettings() {
    const saved = await this.get("settings", "storeSettings");
    return { ...DEFAULT_SETTINGS, ...(saved || {}) };
  },

  async saveSettings(newSettings) {
    const current = await this.getSettings();
    const merged = { ...current, ...newSettings, key: "storeSettings" };
    await this.put("settings", merged);
    return merged;
  },

  async seedIfNeeded() {
    const settings = await this.getSettings();
    if (settings.seeded) return;

    const existingProducts = await this.getAll("products");
    if (existingProducts.length === 0) {
      const demoProducts = [
        { name: "سماعة بلوتوث برو", barcode: "1001", category: "إلكترونيات", costPrice: 280, sellPrice: 420, stock: 18, minStock: 5 },
        { name: "شاحن سريع 25 وات", barcode: "1002", category: "إلكترونيات", costPrice: 140, sellPrice: 230, stock: 25, minStock: 5 },
        { name: "كابل تايب سي أصلي", barcode: "1003", category: "إكسسوارات", costPrice: 45, sellPrice: 95, stock: 4, minStock: 8 },
        { name: "جراب سيليكون فخم", barcode: "1004", category: "إكسسوارات", costPrice: 35, sellPrice: 80, stock: 30, minStock: 6 },
        { name: "باور بانك 10000mAh", barcode: "1005", category: "إلكترونيات", costPrice: 390, sellPrice: 550, stock: 10, minStock: 3 },
        { name: "اسكرينة حماية زجاج", barcode: "1006", category: "إكسسوارات", costPrice: 15, sellPrice: 50, stock: 3, minStock: 10 },
        { name: "حامل موبايل للسيارة", barcode: "1007", category: "إكسسوارات", costPrice: 70, sellPrice: 135, stock: 14, minStock: 4 },
        { name: "ساعة سمارت الترا", barcode: "1008", category: "ساعات", costPrice: 520, sellPrice: 780, stock: 7, minStock: 3 }
      ];
      for (const p of demoProducts) {
        await this.add("products", p);
      }

      await this.add("customers", { name: "أحمد محمود", phone: "01012345678", debt: 350, totalSpent: 1200, notes: "عميل دائم" });
      await this.add("customers", { name: "كريم حسن", phone: "01198765432", debt: 0, totalSpent: 650, notes: "" });

      const now = new Date();
      const yesterday = new Date(now.getTime() - 86400000);
      await this.add("sales", {
        invoiceNo: "INV-1001",
        date: yesterday.toISOString(),
        items: [{ productId: 1, name: "سماعة بلوتوث برو", qty: 1, costPrice: 280, sellPrice: 420 }],
        subtotal: 420, discount: 0, tax: 0, total: 420, profit: 140,
        paymentMethod: "كاش", paidAmount: 420, customerId: null, customerName: "عميل نقدي"
      });
      await this.add("sales", {
        invoiceNo: "INV-1002",
        date: now.toISOString(),
        items: [{ productId: 2, name: "شاحن سريع 25 وات", qty: 2, costPrice: 140, sellPrice: 230 }],
        subtotal: 460, discount: 10, tax: 0, total: 450, profit: 170,
        paymentMethod: "فودافون كاش", paidAmount: 450, customerId: null, customerName: "عميل نقدي"
      });

      await this.add("expenses", {
        title: "فاتورة كهرباء المحل",
        amount: 250,
        date: now.toISOString().slice(0, 10),
        notes: "مصروف تشغيلي"
      });
    }

    await this.saveSettings({ seeded: true });
  },

  async exportAll() {
    const [products, sales, customers, expenses, settings] = await Promise.all([
      this.getAll("products"),
      this.getAll("sales"),
      this.getAll("customers"),
      this.getAll("expenses"),
      this.getSettings()
    ]);
    return {
      app: "SmartPOS Pro",
      exportedAt: new Date().toISOString(),
      data: { products, sales, customers, expenses, settings }
    };
  },

  async importAll(payload) {
    if (!payload || !payload.data || !Array.isArray(payload.data.products)) {
      throw new Error("ملف النسخة الاحتياطية غير صالح");
    }
    const { products, sales, customers, expenses, settings } = payload.data;
    await Promise.all([
      this.clear("products"),
      this.clear("sales"),
      this.clear("customers"),
      this.clear("expenses")
    ]);
    for (const p of products) await this.put("products", p);
    for (const s of (sales || [])) await this.put("sales", s);
    for (const c of (customers || [])) await this.put("customers", c);
    for (const ex of (expenses || [])) await this.put("expenses", ex);
    if (settings) await this.saveSettings({ ...settings, seeded: true });
  }
};
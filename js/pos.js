window.POS = {
  products: [],
  customers: [],
  cart: [],
  selectedCategory: "الكل",
  searchQuery: "",
  _bound: false,

  async render() {
    this.products = await DB.getAll("products");
    this.customers = await DB.getAll("customers");
    if (!this._bound) {
      this.bindEvents();
      this._bound = true;
    }
    this.renderCategories();
    this.renderProducts();
    this.renderCustomerSelect();
    this.renderCart();
  },

  bindEvents() {
    const searchInput = document.getElementById("pos-search");
    searchInput.addEventListener("input", (e) => {
      this.searchQuery = e.target.value.trim();
      this.renderProducts();
    });

    // Barcode Scanner / Enter key quick add
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && this.searchQuery) {
        const exact = this.products.find(
          (p) => String(p.barcode).toLowerCase() === this.searchQuery.toLowerCase()
        );
        if (exact) {
          this.addToCart(exact.id);
          this.searchQuery = "";
          searchInput.value = "";
          this.renderProducts();
        }
      }
    });

    document.getElementById("pos-discount-input").addEventListener("input", () => this.updateTotals());
    document.getElementById("pos-clear-cart-btn").addEventListener("click", () => {
      this.cart = [];
      this.renderCart();
    });
    document.getElementById("pos-checkout-print-btn").addEventListener("click", () => this.checkout(true));
    document.getElementById("pos-checkout-only-btn").addEventListener("click", () => this.checkout(false));
    document.getElementById("pos-reprint-last-btn").addEventListener("click", () => this.reprintLast());
  },

  renderCategories() {
    const cats = ["الكل", ...new Set(this.products.map((p) => p.category).filter(Boolean))];
    const container = document.getElementById("pos-categories");
    container.innerHTML = cats.map((cat) => {
      const active = this.selectedCategory === cat;
      return `<button type="button" data-cat="${App.escapeHtml(cat)}" class="pos-cat-btn px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
        active ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
      }">${App.escapeHtml(cat)}</button>`;
    }).join("");

    container.querySelectorAll(".pos-cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.selectedCategory = btn.dataset.cat;
        this.renderCategories();
        this.renderProducts();
      });
    });
  },

  renderProducts() {
    const grid = document.getElementById("pos-products-grid");
    const q = this.searchQuery.toLowerCase();
    const filtered = this.products.filter((p) => {
      const matchCat = this.selectedCategory === "الكل" || p.category === this.selectedCategory;
      const matchSearch = !q || p.name.toLowerCase().includes(q) || String(p.barcode).toLowerCase().includes(q);
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="col-span-full text-center py-12 text-slate-500 font-bold">لا توجد منتجات مطابقة</div>`;
      return;
    }

    grid.innerHTML = filtered.map((p) => {
      const outOfStock = Number(p.stock) <= 0;
      const isLow = Number(p.stock) <= Number(p.minStock) && !outOfStock;
      const stockClass = outOfStock ? "bg-rose-500/20 text-rose-400" : isLow ? "bg-amber-500/20 text-amber-300" : "bg-slate-800 text-slate-300";

      return `
        <button type="button" data-id="${p.id}" ${outOfStock ? "disabled" : ""}
          class="pos-product-card text-right p-3.5 rounded-2xl bg-[#111827] border border-slate-800 hover:border-indigo-500/70 transition flex flex-col justify-between gap-3 ${outOfStock ? "opacity-45 cursor-not-allowed" : "active:scale-[0.98]"}">
          <div>
            <div class="flex items-center justify-between gap-1 mb-2">
              <span class="text-[10px] px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 font-bold">${App.escapeHtml(p.category || "عام")}</span>
              <span class="text-[10px] px-2 py-0.5 rounded-md font-bold ${stockClass}">${outOfStock ? "نفذت" : `متاح: ${p.stock}`}</span>
            </div>
            <h4 class="font-extrabold text-sm text-white leading-snug">${App.escapeHtml(p.name)}</h4>
            <div class="text-[11px] text-slate-500 mt-0.5">#${App.escapeHtml(p.barcode)}</div>
          </div>
          <div class="pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <span class="text-base font-black text-emerald-400">${App.formatMoney(p.sellPrice)}</span>
            <span class="w-7 h-7 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black">+</span>
          </div>
        </button>
      `;
    }).join("");

    grid.querySelectorAll(".pos-product-card").forEach((card) => {
      card.addEventListener("click", () => this.addToCart(Number(card.dataset.id)));
    });
  },

  renderCustomerSelect() {
    const sel = document.getElementById("pos-customer-select");
    const prev = sel.value;
    sel.innerHTML = `<option value="">عميل نقدي (عادي)</option>` +
      this.customers.map((c) => `<option value="${c.id}">${App.escapeHtml(c.name)} (${c.phone})</option>`).join("");
    if (prev) sel.value = prev;
  },

  addToCart(productId) {
    const product = this.products.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return App.toast("المنتج غير متوفر بالمخزون", "error");

    const existing = this.cart.find((item) => item.productId === productId);
    if (existing) {
      if (existing.qty >= product.stock) {
        return App.toast(`الكمية المتاحة في المخزن ${product.stock} فقط`, "error");
      }
      existing.qty += 1;
    } else {
      this.cart.push({
        productId: product.id,
        name: product.name,
        costPrice: Number(product.costPrice),
        sellPrice: Number(product.sellPrice),
        maxStock: Number(product.stock),
        qty: 1
      });
    }
    this.renderCart();
  },

  updateQty(productId, delta) {
    const idx = this.cart.findIndex((i) => i.productId === productId);
    if (idx === -1) return;
    const item = this.cart[idx];
    const nextQty = item.qty + delta;
    if (nextQty <= 0) {
      this.cart.splice(idx, 1);
    } else if (nextQty > item.maxStock) {
      return App.toast(`الحد الأقصى بالمخزون ${item.maxStock}`, "error");
    } else {
      item.qty = nextQty;
    }
    this.renderCart();
  },

  renderCart() {
    const container = document.getElementById("pos-cart-items");
    const countBadge = document.getElementById("pos-cart-count");
    countBadge.textContent = this.cart.reduce((sum, i) => sum + i.qty, 0);

    if (this.cart.length === 0) {
      container.innerHTML = `<div class="text-center py-8 text-xs text-slate-500 font-bold">السلة فارغة — اضغط على أي منتج لإضافته</div>`;
      this.updateTotals();
      return;
    }

    container.innerHTML = this.cart.map((item) => `
      <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800">
        <div class="min-w-0 flex-1">
          <div class="font-bold text-xs text-white truncate">${App.escapeHtml(item.name)}</div>
          <div class="text-[11px] text-emerald-400 font-bold">${App.formatMoney(item.sellPrice * item.qty)}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-id="${item.productId}" data-delta="-1" class="cart-qty-btn w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black">-</button>
          <span class="w-6 text-center text-xs font-black">${item.qty}</span>
          <button type="button" data-id="${item.productId}" data-delta="1" class="cart-qty-btn w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black">+</button>
        </div>
      </div>
    `).join("");

    container.querySelectorAll(".cart-qty-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.updateQty(Number(btn.dataset.id), Number(btn.dataset.delta)));
    });

    this.updateTotals();
  },

  calculateTotals() {
    const subtotal = this.cart.reduce((s, i) => s + i.sellPrice * i.qty, 0);
    const totalCost = this.cart.reduce((s, i) => s + i.costPrice * i.qty, 0);
    const discount = Math.max(0, Number(document.getElementById("pos-discount-input").value) || 0);
    const afterDiscount = Math.max(0, subtotal - discount);
    const taxRate = Number(App.settings.taxRate) || 0;
    const tax = (afterDiscount * taxRate) / 100;
    const total = afterDiscount + tax;
    const profit = afterDiscount - totalCost;
    return { subtotal, discount, tax, total, profit };
  },

  updateTotals() {
    const { subtotal, tax, total } = this.calculateTotals();
    document.getElementById("pos-subtotal").textContent = App.formatMoney(subtotal);
    const taxRow = document.getElementById("pos-tax-row");
    if (tax > 0) {
      taxRow.classList.remove("hidden");
      document.getElementById("pos-tax").textContent = App.formatMoney(tax);
    } else {
      taxRow.classList.add("hidden");
    }
    document.getElementById("pos-total").textContent = App.formatMoney(total);
  },

  async checkout(shouldPrint) {
    if (this.cart.length === 0) return App.toast("السلة فارغة!", "error");

    const customerIdVal = document.getElementById("pos-customer-select").value;
    const customerId = customerIdVal ? Number(customerIdVal) : null;
    const paymentMethod = document.getElementById("pos-payment-method").value;

    if (paymentMethod === "آجل (على الحساب)" && !customerId) {
      return App.toast("⚠️ للبيع آجل يجب اختيار عميل مسجل أولاً", "error");
    }

    const { subtotal, discount, tax, total, profit } = this.calculateTotals();
    const allSales = await DB.getAll("sales");
    const invoiceNo = `INV-${1001 + allSales.length}`;
    const customerObj = customerId ? this.customers.find((c) => c.id === customerId) : null;

    const saleRecord = {
      invoiceNo,
      date: new Date().toISOString(),
      items: this.cart.map((i) => ({ ...i })),
      subtotal,
      discount,
      tax,
      total,
      profit,
      paymentMethod,
      paidAmount: paymentMethod === "آجل (على الحساب)" ? 0 : total,
      customerId,
      customerName: customerObj ? customerObj.name : "عميل نقدي"
    };

    // Deduct stock
    for (const item of this.cart) {
      const prod = await DB.get("products", item.productId);
      if (prod) {
        prod.stock = Math.max(0, Number(prod.stock) - item.qty);
        await DB.put("products", prod);
      }
    }

    // Update customer totals/debt
    if (customerObj) {
      customerObj.totalSpent = (Number(customerObj.totalSpent) || 0) + total;
      if (paymentMethod === "آجل (على الحساب)") {
        customerObj.debt = (Number(customerObj.debt) || 0) + total;
      }
      await DB.put("customers", customerObj);
    }

    await DB.add("sales", saleRecord);

    this.cart = [];
    document.getElementById("pos-discount-input").value = 0;
    await App.updateLowStockBadge();
    await this.render();
    App.toast(`تم حفظ الفاتورة ${invoiceNo} بنجاح ✓`, "success");

    if (shouldPrint) {
      this.printReceipt(saleRecord);
    }
  },

  async reprintLast() {
    const sales = await DB.getAll("sales");
    if (sales.length === 0) return App.toast("لا توجد فواتير مسجلة بعد", "error");
    this.printReceipt(sales[sales.length - 1]);
  },

  printReceipt(sale) {
    const s = App.settings;
    const area = document.getElementById("receipt-print-area");
    const dateStr = new Date(sale.date).toLocaleString("ar-EG");

    area.innerHTML = `
      <div style="text-align:center; border-bottom:1px dashed #000; padding-bottom:8px; margin-bottom:8px;">
        <h2 style="margin:0; font-size:18px; font-weight:900;">${App.escapeHtml(s.storeName)}</h2>
        <div style="font-size:11px;">${App.escapeHtml(s.address)} | ${App.escapeHtml(s.phone)}</div>
      </div>
      <div style="font-size:11px; margin-bottom:8px; line-height:1.6;">
        <div><strong>رقم الفاتورة:</strong> ${App.escapeHtml(sale.invoiceNo)}</div>
        <div><strong>التاريخ:</strong> ${App.escapeHtml(dateStr)}</div>
        <div><strong>العميل:</strong> ${App.escapeHtml(sale.customerName)}</div>
        <div><strong>الدفع:</strong> ${App.escapeHtml(sale.paymentMethod)}</div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:11px; border-top:1px dashed #000; border-bottom:1px dashed #000;">
        <thead>
          <tr style="border-bottom:1px solid #000;">
            <th style="text-align:right; padding:4px 0;">الصنف</th>
            <th style="text-align:center; padding:4px 0;">كمية</th>
            <th style="text-align:left; padding:4px 0;">إجمالي</th>
          </tr>
        </thead>
        <tbody>
          ${sale.items.map((it) => `
            <tr>
              <td style="padding:3px 0;">${App.escapeHtml(it.name)}</td>
              <td style="text-align:center;">${it.qty}</td>
              <td style="text-align:left;">${(it.sellPrice * it.qty).toFixed(0)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
      <div style="font-size:12px; margin-top:8px; line-height:1.7;">
        <div style="display:flex; justify-content:space-between;"><span>المجموع:</span><span>${sale.subtotal} ${s.currency}</span></div>
        ${sale.discount > 0 ? `<div style="display:flex; justify-content:space-between;"><span>الخصم:</span><span>-${sale.discount} ${s.currency}</span></div>` : ""}
        ${sale.tax > 0 ? `<div style="display:flex; justify-content:space-between;"><span>الضريبة:</span><span>${sale.tax} ${s.currency}</span></div>` : ""}
        <div style="display:flex; justify-content:space-between; font-weight:900; font-size:15px; border-top:1px dashed #000; padding-top:4px; margin-top:4px;">
          <span>الإجمالي:</span><span>${sale.total} ${s.currency}</span>
        </div>
      </div>
      <div style="text-align:center; font-size:10px; margin-top:12px; border-top:1px dashed #000; padding-top:6px;">
        ${App.escapeHtml(s.receiptFooter)}
      </div>
    `;
    window.print();
  }
};
window.Inventory = {
  products: [],
  searchQuery: "",
  onlyLowStock: false,

  async render() {
    this.products = await DB.getAll("products");
    const container = document.getElementById("view-inventory");

    const totalItems = this.products.length;
    const totalCostValue = this.products.reduce((s, p) => s + (Number(p.costPrice) * Number(p.stock)), 0);
    const totalSellValue = this.products.reduce((s, p) => s + (Number(p.sellPrice) * Number(p.stock)), 0);
    const lowStockList = this.products.filter((p) => Number(p.stock) <= Number(p.minStock));

    const q = this.searchQuery.toLowerCase();
    const filtered = this.products.filter((p) => {
      const matchSearch = !q || p.name.toLowerCase().includes(q) || String(p.barcode).toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q);
      const matchLow = !this.onlyLowStock || Number(p.stock) <= Number(p.minStock);
      return matchSearch && matchLow;
    });

    container.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 class="text-xl font-black text-white">إدارة المخزون والمنتجات</h2>
          <p class="text-xs text-slate-400">تابع الكميات، رأس المال، وتنبيهات النواقص لحظياً</p>
        </div>
        <button id="inv-add-btn" type="button" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black shadow-lg shadow-indigo-600/25 transition self-start sm:self-auto">
          + إضافة منتج جديد
        </button>
      </div>

      <!-- KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <div class="text-xs text-slate-400 font-bold">إجمالي الأصناف</div>
          <div class="text-2xl font-black text-white mt-1">${totalItems}</div>
        </div>
        <div class="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <div class="text-xs text-slate-400 font-bold">قيمة المخزون (تكلفة)</div>
          <div class="text-xl sm:text-2xl font-black text-indigo-400 mt-1">${App.formatMoney(totalCostValue)}</div>
        </div>
        <div class="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <div class="text-xs text-slate-400 font-bold">الربح المتوقع بالمخزن</div>
          <div class="text-xl sm:text-2xl font-black text-emerald-400 mt-1">${App.formatMoney(totalSellValue - totalCostValue)}</div>
        </div>
        <div class="p-4 rounded-2xl bg-[#111827] border ${lowStockList.length > 0 ? "border-rose-500/50" : "border-slate-800"}">
          <div class="text-xs text-slate-400 font-bold">تنبيهات النواقص</div>
          <div class="text-2xl font-black ${lowStockList.length > 0 ? "text-rose-400" : "text-slate-300"} mt-1">${lowStockList.length}</div>
        </div>
      </div>

      <!-- Filters -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row gap-3">
        <input id="inv-search-input" type="text" value="${App.escapeHtml(this.searchQuery)}" placeholder="ابحث باسم المنتج أو الباركود أو التصنيف..."
               class="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-indigo-500 outline-none text-sm text-white" />
        <button id="inv-low-filter-btn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-black border transition ${
          this.onlyLowStock ? "bg-rose-500/20 border-rose-500 text-rose-300" : "bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500"
        }">
          ⚠️ عرض النواقص فقط (${lowStockList.length})
        </button>
      </div>

      <!-- Table -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-right text-sm">
            <thead class="bg-slate-900/90 text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th class="p-3.5">المنتج</th>
                <th class="p-3.5">التصنيف</th>
                <th class="p-3.5">الشراء</th>
                <th class="p-3.5">البيع</th>
                <th class="p-3.5">المكسب/قطعة</th>
                <th class="p-3.5">المخزون</th>
                <th class="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${filtered.length === 0 ? `
                <tr><td colspan="7" class="p-8 text-center text-slate-500 font-bold">لا توجد منتجات مطابقة</td></tr>
              ` : filtered.map((p) => {
                const margin = Number(p.sellPrice) - Number(p.costPrice);
                const isLow = Number(p.stock) <= Number(p.minStock);
                return `
                  <tr class="hover:bg-slate-900/40 transition">
                    <td class="p-3.5">
                      <div class="font-bold text-white">${App.escapeHtml(p.name)}</div>
                      <div class="text-[11px] text-slate-500">#${App.escapeHtml(p.barcode)}</div>
                    </td>
                    <td class="p-3.5"><span class="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-xs">${App.escapeHtml(p.category || "عام")}</span></td>
                    <td class="p-3.5 text-slate-300">${App.formatMoney(p.costPrice)}</td>
                    <td class="p-3.5 font-bold text-white">${App.formatMoney(p.sellPrice)}</td>
                    <td class="p-3.5 font-bold text-emerald-400">+${App.formatMoney(margin)}</td>
                    <td class="p-3.5">
                      <span class="px-2.5 py-1 rounded-lg text-xs font-black ${isLow ? "bg-rose-500/20 text-rose-400" : "bg-emerald-500/15 text-emerald-400"}">
                        ${p.stock} ${isLow ? "⚠️" : ""}
                      </span>
                    </td>
                    <td class="p-3.5">
                      <div class="flex items-center justify-center gap-1.5">
                        <button type="button" data-id="${p.id}" class="inv-restock-btn px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-xs font-bold" title="إضافة 5 قطع">+5</button>
                        <button type="button" data-id="${p.id}" class="inv-edit-btn px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold">تعديل</button>
                        <button type="button" data-id="${p.id}" class="inv-del-btn px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 text-xs font-bold">حذف</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bind Events
    document.getElementById("inv-add-btn").addEventListener("click", () => this.openProductModal(null));
    const searchEl = document.getElementById("inv-search-input");
    searchEl.addEventListener("input", (e) => {
      this.searchQuery = e.target.value;
      this.render();
      setTimeout(() => {
        const inp = document.getElementById("inv-search-input");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }, 0);
    });
    document.getElementById("inv-low-filter-btn").addEventListener("click", () => {
      this.onlyLowStock = !this.onlyLowStock;
      this.render();
    });

    container.querySelectorAll(".inv-restock-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const prod = await DB.get("products", Number(btn.dataset.id));
        if (prod) {
          prod.stock = Number(prod.stock) + 5;
          await DB.put("products", prod);
          await App.updateLowStockBadge();
          App.toast(`تمت إضافة 5 قطع لـ ${prod.name}`, "success");
          this.render();
        }
      });
    });

    container.querySelectorAll(".inv-edit-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = this.products.find((p) => p.id === Number(btn.dataset.id));
        if (prod) this.openProductModal(prod);
      });
    });

    container.querySelectorAll(".inv-del-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (confirm("هل أنت متأكد من حذف هذا المنتج نهائياً؟")) {
          await DB.delete("products", Number(btn.dataset.id));
          await App.updateLowStockBadge();
          App.toast("تم حذف المنتج", "info");
          this.render();
        }
      });
    });
  },

  openProductModal(product) {
    const isEdit = Boolean(product);
    const p = product || { name: "", barcode: "", category: "", costPrice: "", sellPrice: "", stock: "", minStock: 5 };

    App.openModal(isEdit ? "تعديل منتج" : "إضافة منتج جديد", `
      <form id="inv-product-form" class="space-y-3.5 text-sm">
        <div>
          <label class="block text-xs text-slate-400 font-bold mb-1">اسم المنتج *</label>
          <input id="p-name" type="text" required value="${App.escapeHtml(p.name)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-indigo-500" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-400 font-bold mb-1">الباركود</label>
            <div class="flex gap-1.5">
              <input id="p-barcode" type="text" value="${App.escapeHtml(p.barcode)}" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
              <button id="p-gen-barcode" type="button" class="px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-indigo-300 shrink-0" title="توليد باركود عشوائي">🎲</button>
            </div>
          </div>
          <div>
            <label class="block text-xs text-slate-400 font-bold mb-1">التصنيف</label>
            <input id="p-category" type="text" placeholder="مثال: إلكترونيات" value="${App.escapeHtml(p.category)}" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-400 font-bold mb-1">سعر الشراء (التكلفة) *</label>
            <input id="p-cost" type="number" step="0.01" min="0" required value="${p.costPrice}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
          </div>
          <div>
            <label class="block text-xs text-slate-400 font-bold mb-1">سعر البيع *</label>
            <input id="p-sell" type="number" step="0.01" min="0" required value="${p.sellPrice}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-400 font-bold mb-1">الكمية الحالية *</label>
            <input id="p-stock" type="number" min="0" required value="${p.stock}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
          </div>
          <div>
            <label class="block text-xs text-slate-400 font-bold mb-1">حد التنبيه للنواقص</label>
            <input id="p-min" type="number" min="0" value="${p.minStock}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
          </div>
        </div>
        <button type="submit" class="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black transition">
          ${isEdit ? "حفظ التعديلات" : "إضافة للمخزون"}
        </button>
      </form>
    `);

    document.getElementById("p-gen-barcode").addEventListener("click", () => {
      document.getElementById("p-barcode").value = String(Math.floor(100000 + Math.random() * 900000));
    });

    document.getElementById("inv-product-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const record = {
        name: document.getElementById("p-name").value.trim(),
        barcode: document.getElementById("p-barcode").value.trim() || String(Math.floor(100000 + Math.random() * 900000)),
        category: document.getElementById("p-category").value.trim() || "عام",
        costPrice: Number(document.getElementById("p-cost").value) || 0,
        sellPrice: Number(document.getElementById("p-sell").value) || 0,
        stock: Number(document.getElementById("p-stock").value) || 0,
        minStock: Number(document.getElementById("p-min").value) || 5
      };

      if (isEdit) {
        record.id = p.id;
        await DB.put("products", record);
        App.toast("تم تحديث المنتج بنجاح ✓", "success");
      } else {
        await DB.add("products", record);
        App.toast("تمت إضافة المنتج بنجاح ✓", "success");
      }

      App.closeModal();
      await App.updateLowStockBadge();
      this.render();
    });
  }
};
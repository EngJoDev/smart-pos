window.Customers = {
  customers: [],
  searchQuery: "",
  onlyDebtors: false,

  formatEgyptWa(phone) {
    let clean = String(phone || "").replace(/[\s\-\+\(\)]/g, "");
    if (clean.startsWith("01")) clean = "20" + clean.slice(1);
    return clean;
  },

  async render() {
    this.customers = await DB.getAll("customers");
    const container = document.getElementById("view-customers");

    const totalCustomers = this.customers.length;
    const totalDebts = this.customers.reduce((s, c) => s + (Number(c.debt) || 0), 0);
    const totalSpentAll = this.customers.reduce((s, c) => s + (Number(c.totalSpent) || 0), 0);

    const q = this.searchQuery.toLowerCase();
    const filtered = this.customers.filter((c) => {
      const matchSearch = !q || c.name.toLowerCase().includes(q) || String(c.phone).includes(q);
      const matchDebt = !this.onlyDebtors || Number(c.debt) > 0;
      return matchSearch && matchDebt;
    });

    container.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 class="text-xl font-black text-white">إدارة العملاء وحسابات الآجل (الديون)</h2>
          <p class="text-xs text-slate-400">تابع المديونيات، سجل السداد، وابعت مطالبة واتساب بضغطة زرار</p>
        </div>
        <button id="cust-add-btn" type="button" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black shadow-lg shadow-indigo-600/25 transition self-start sm:self-auto">
          + إضافة عميل جديد
        </button>
      </div>

      <!-- KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <div class="text-xs text-slate-400 font-bold">عدد العملاء المسجلين</div>
          <div class="text-2xl font-black text-white mt-1">${totalCustomers}</div>
        </div>
        <div class="p-4 rounded-2xl bg-[#111827] border ${totalDebts > 0 ? "border-amber-500/40" : "border-slate-800"}">
          <div class="text-xs text-slate-400 font-bold">إجمالي الديون المستحقة (بره)</div>
          <div class="text-2xl font-black text-amber-400 mt-1">${App.formatMoney(totalDebts)}</div>
        </div>
        <div class="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <div class="text-xs text-slate-400 font-bold">إجمالي مشتريات العملاء</div>
          <div class="text-2xl font-black text-emerald-400 mt-1">${App.formatMoney(totalSpentAll)}</div>
        </div>
      </div>

      <!-- Filter -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row gap-3">
        <input id="cust-search-input" type="text" value="${App.escapeHtml(this.searchQuery)}" placeholder="ابحث باسم العميل أو رقم الموبايل..."
               class="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-indigo-500 outline-none text-sm text-white" />
        <button id="cust-debt-filter-btn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-black border transition ${
          this.onlyDebtors ? "bg-amber-500/20 border-amber-500 text-amber-300" : "bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500"
        }">
          💰 عرض أصحاب الديون فقط
        </button>
      </div>

      <!-- Customers Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        ${filtered.length === 0 ? `
          <div class="col-span-full bg-[#111827] border border-slate-800 rounded-2xl p-10 text-center text-slate-500 font-bold">لا يوجد عملاء مطابقين</div>
        ` : filtered.map((c) => {
          const hasDebt = Number(c.debt) > 0;
          const waPhone = this.formatEgyptWa(c.phone);
          const waMsg = encodeURIComponent(`أهلاً أستاذ ${c.name}، تحياتنا من ${App.settings.storeName}. حابين نذكركم بأن الرصيد المتبقي على حسابكم هو ${App.formatMoney(c.debt)}. شكراً لتعاملكم معنا.`);
          return `
            <div class="p-4 rounded-2xl bg-[#111827] border ${hasDebt ? "border-amber-500/40" : "border-slate-800"} flex flex-col justify-between gap-4">
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h4 class="font-black text-base text-white">${App.escapeHtml(c.name)}</h4>
                    <div class="text-xs text-slate-400 font-bold mt-0.5">📱 ${App.escapeHtml(c.phone)}</div>
                  </div>
                  <span class="px-2.5 py-1 rounded-lg text-xs font-black ${hasDebt ? "bg-rose-500/20 text-rose-400" : "bg-emerald-500/15 text-emerald-400"}">
                    ${hasDebt ? `عليه: ${App.formatMoney(c.debt)}` : "خالص ✓"}
                  </span>
                </div>
                <div class="text-xs text-slate-400">إجمالي المشتريات: <strong class="text-slate-200">${App.formatMoney(c.totalSpent)}</strong></div>
                ${c.notes ? `<div class="text-[11px] text-slate-500 bg-slate-950 p-2 rounded-lg">${App.escapeHtml(c.notes)}</div>` : ""}
              </div>

              <div class="flex flex-wrap gap-2 pt-3 border-t border-slate-800">
                ${hasDebt ? `
                  <button type="button" data-id="${c.id}" class="cust-pay-btn flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition">
                    💵 سداد دفعة
                  </button>
                  <a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank" rel="noopener noreferrer"
                     class="py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition">
                    💬 واتساب
                  </a>
                ` : ""}
                <button type="button" data-id="${c.id}" class="cust-edit-btn py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold">تعديل</button>
                <button type="button" data-id="${c.id}" class="cust-del-btn py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 text-xs font-bold">حذف</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    // Events
    document.getElementById("cust-add-btn").addEventListener("click", () => this.openCustomerModal(null));
    const searchEl = document.getElementById("cust-search-input");
    searchEl.addEventListener("input", (e) => {
      this.searchQuery = e.target.value;
      this.render();
      setTimeout(() => {
        const inp = document.getElementById("cust-search-input");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }, 0);
    });
    document.getElementById("cust-debt-filter-btn").addEventListener("click", () => {
      this.onlyDebtors = !this.onlyDebtors;
      this.render();
    });

    container.querySelectorAll(".cust-pay-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cust = this.customers.find((c) => c.id === Number(btn.dataset.id));
        if (cust) this.openPayModal(cust);
      });
    });

    container.querySelectorAll(".cust-edit-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cust = this.customers.find((c) => c.id === Number(btn.dataset.id));
        if (cust) this.openCustomerModal(cust);
      });
    });

    container.querySelectorAll(".cust-del-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (confirm("هل أنت متأكد من حذف هذا العميل؟")) {
          await DB.delete("customers", Number(btn.dataset.id));
          App.toast("تم حذف العميل", "info");
          this.render();
        }
      });
    });
  },

  openCustomerModal(customer) {
    const isEdit = Boolean(customer);
    const c = customer || { name: "", phone: "", debt: 0, totalSpent: 0, notes: "" };

    App.openModal(isEdit ? "تعديل بيانات عميل" : "إضافة عميل جديد", `
      <form id="cust-form" class="space-y-3.5 text-sm">
        <div>
          <label class="block text-xs text-slate-400 font-bold mb-1">اسم العميل *</label>
          <input id="c-name" type="text" required value="${App.escapeHtml(c.name)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
        </div>
        <div>
          <label class="block text-xs text-slate-400 font-bold mb-1">رقم الموبايل *</label>
          <input id="c-phone" type="text" required value="${App.escapeHtml(c.phone)}" placeholder="010xxxxxxxx" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
        </div>
        <div>
          <label class="block text-xs text-slate-400 font-bold mb-1">الرصيد المدين الحالي (الآجل)</label>
          <input id="c-debt" type="number" min="0" step="0.01" value="${c.debt}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
        </div>
        <div>
          <label class="block text-xs text-slate-400 font-bold mb-1">ملاحظات</label>
          <input id="c-notes" type="text" value="${App.escapeHtml(c.notes)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
        </div>
        <button type="submit" class="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black transition">
          ${isEdit ? "حفظ التعديلات" : "إضافة العميل"}
        </button>
      </form>
    `);

    document.getElementById("cust-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const record = {
        name: document.getElementById("c-name").value.trim(),
        phone: document.getElementById("c-phone").value.trim(),
        debt: Math.max(0, Number(document.getElementById("c-debt").value) || 0),
        totalSpent: isEdit ? (Number(c.totalSpent) || 0) : 0,
        notes: document.getElementById("c-notes").value.trim()
      };
      if (isEdit) {
        record.id = c.id;
        await DB.put("customers", record);
        App.toast("تم تحديث بيانات العميل ✓", "success");
      } else {
        await DB.add("customers", record);
        App.toast("تمت إضافة العميل ✓", "success");
      }
      App.closeModal();
      this.render();
    });
  },

  openPayModal(customer) {
    App.openModal(`سداد دفعة - ${customer.name}`, `
      <form id="cust-pay-form" class="space-y-4 text-sm">
        <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
          <span class="text-slate-400">الدين الحالي:</span>
          <span class="font-black text-amber-400">${App.formatMoney(customer.debt)}</span>
        </div>
        <div>
          <label class="block text-xs text-slate-400 font-bold mb-1">المبلغ المدفوع الآن</label>
          <div class="flex gap-2">
            <input id="pay-amount" type="number" step="0.01" min="1" max="${customer.debt}" value="${customer.debt}" required
                   class="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold outline-none" />
            <button id="pay-full-btn" type="button" class="px-3 rounded-xl bg-slate-800 text-xs font-bold text-emerald-400">سداد الكل</button>
          </div>
        </div>
        <button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black transition">
          تأكيد السداد ✓
        </button>
      </form>
    `);

    document.getElementById("pay-full-btn").addEventListener("click", () => {
      document.getElementById("pay-amount").value = customer.debt;
    });

    document.getElementById("cust-pay-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const amount = Math.min(Number(customer.debt), Math.max(0, Number(document.getElementById("pay-amount").value) || 0));
      customer.debt = Math.max(0, Number(customer.debt) - amount);
      await DB.put("customers", customer);
      App.closeModal();
      App.toast(`تم تسجيل سداد ${App.formatMoney(amount)} بنجاح ✓`, "success");
      this.render();
    });
  }
};
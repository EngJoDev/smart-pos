window.Settings = {
  async render() {
    const s = await DB.getSettings();
    const container = document.getElementById("view-settings");

    container.innerHTML = `
      <div>
        <h2 class="text-xl font-black text-white">إعدادات المتجر والنسخ الاحتياطي</h2>
        <p class="text-xs text-slate-400">خصص بيانات الفاتورة للمحل، واحفظ نسخة احتياطية لقاعدة البيانات</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Store Info Form -->
        <form id="settings-form" class="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-2xl p-5 space-y-4 text-sm">
          <h3 class="font-black text-base text-white border-b border-slate-800 pb-3">بيانات المحل والفاتورة</h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs text-slate-400 font-bold mb-1">اسم المحل *</label>
              <input id="set-name" type="text" required value="${App.escapeHtml(s.storeName)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label class="block text-xs text-slate-400 font-bold mb-1">رقم الهاتف</label>
              <input id="set-phone" type="text" value="${App.escapeHtml(s.phone)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div class="sm:col-span-1">
              <label class="block text-xs text-slate-400 font-bold mb-1">العملة</label>
              <input id="set-currency" type="text" value="${App.escapeHtml(s.currency)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
            </div>
            <div class="sm:col-span-1">
              <label class="block text-xs text-slate-400 font-bold mb-1">نسبة الضريبة (%)</label>
              <input id="set-tax" type="number" min="0" max="100" step="0.5" value="${s.taxRate}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
            </div>
            <div class="sm:col-span-1">
              <label class="block text-xs text-slate-400 font-bold mb-1">العنوان</label>
              <input id="set-address" type="text" value="${App.escapeHtml(s.address)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
            </div>
          </div>

          <div>
            <label class="block text-xs text-slate-400 font-bold mb-1">رسالة أسفل الفاتورة المطبوعة</label>
            <input id="set-footer" type="text" value="${App.escapeHtml(s.receiptFooter)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none" />
          </div>

          <button type="submit" class="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black transition">
            💾 حفظ الإعدادات
          </button>
        </form>

        <!-- Backup & Reset -->
        <div class="lg:col-span-5 space-y-4">
          <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 class="font-black text-base text-white">النسخ الاحتياطي والاسترجاع</h3>
            <p class="text-xs text-slate-400 leading-relaxed">
              احفظ نسخة كاملة من منتجاتك وفواتيرك وعملائك كملف JSON على جهازك، أو استرجعها في أي وقت.
            </p>
            <div class="flex flex-col gap-2.5 pt-1">
              <button id="set-export-btn" type="button" class="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition">
                ⬇️ تنزيل نسخة احتياطية كاملة (JSON)
              </button>
              <label class="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-black text-center cursor-pointer transition">
                ⬆️ استرجاع نسخة احتياطية من ملف
                <input id="set-import-input" type="file" accept=".json" class="hidden" />
              </label>
            </div>
          </div>

          <div class="bg-[#111827] border border-rose-500/30 rounded-2xl p-5 space-y-3">
            <h3 class="font-black text-base text-rose-400">بدء نظام نظيف لمحل جديد</h3>
            <p class="text-xs text-slate-400 leading-relaxed">
              عند تسليم النظام لمحل جديد، يمكنك مسح البيانات التجريبية كلها والبدء من الصفر.
            </p>
            <button id="set-reset-btn" type="button" class="w-full py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-black transition">
              🗑️ تصفير كافة البيانات (لبدء محل جديد)
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("settings-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const updated = await DB.saveSettings({
        storeName: document.getElementById("set-name").value.trim() || "SmartPOS Pro",
        phone: document.getElementById("set-phone").value.trim(),
        currency: document.getElementById("set-currency").value.trim() || "ج.م",
        taxRate: Math.max(0, Number(document.getElementById("set-tax").value) || 0),
        address: document.getElementById("set-address").value.trim(),
        receiptFooter: document.getElementById("set-footer").value.trim()
      });
      App.settings = updated;
      App.updateHeaderUI();
      App.toast("تم حفظ إعدادات المتجر بنجاح ✓", "success");
    });

    document.getElementById("set-export-btn").addEventListener("click", async () => {
      const payload = await DB.exportAll();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `smartpos-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      App.toast("تم تنزيل النسخة الاحتياطية ✓", "success");
    });

    document.getElementById("set-import-input").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        await DB.importAll(json);
        App.settings = await DB.getSettings();
        App.updateHeaderUI();
        await App.updateLowStockBadge();
        App.toast("تم استرجاع قاعدة البيانات بنجاح ✓", "success");
        this.render();
      } catch (err) {
        App.toast("الملف غير صالح أو تالف!", "error");
      }
    });

    document.getElementById("set-reset-btn").addEventListener("click", async () => {
      if (!confirm("⚠️ هل أنت متأكد؟ سيتم مسح كل المنتجات والفواتير والعملاء والمصروفات نهائياً!")) return;
      await Promise.all([
        DB.clear("products"),
        DB.clear("sales"),
        DB.clear("customers"),
        DB.clear("expenses")
      ]);
      await DB.saveSettings({ seeded: true });
      await App.updateLowStockBadge();
      App.toast("تم تصفير النظام وجاهز لإدخال بيانات المحل الجديد ✓", "info");
      this.render();
    });
  }
};
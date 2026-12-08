// Page 8: PENGATURAN (Store Info, Tax/Receipt, Quick Replies, Supabase & Demo Reset)
window.KasirPages = window.KasirPages || {};

window.KasirPages.pengaturan = (() => {
  const { escapeHtml, toast } = window.KasirUtils;
  const Icons = window.KasirIcons;

  function render(container) {
    const state = window.KasirStore.getState();
    const s = state.settings;

    container.innerHTML = `
      <div class="page-container" style="max-width:920px;">
        <!-- Profil Toko & Struk -->
        <div class="page-section" style="margin-bottom:16px;">
          <div class="section-header">
            <h2 class="section-title">Profil Toko, Pajak &amp; Struk</h2>
          </div>
          <form id="settings-store-form" style="padding:16px;display:flex;flex-direction:column;gap:14px;">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="set-name">Nama Toko</label>
                <input id="set-name" class="input" type="text" required value="${escapeHtml(s.storeName)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-phone">Nomor Telepon Toko</label>
                <input id="set-phone" class="input tabular-nums" type="text" value="${escapeHtml(s.storePhone)}" />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="set-wa">Nomor WhatsApp Toko (untuk Katalog &amp; Struk)</label>
                <input id="set-wa" class="input tabular-nums" type="text" value="${escapeHtml(s.storeWhatsapp)}" placeholder="0812..." />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-tax">Persentase Pajak (%)</label>
                <input id="set-tax" class="input tabular-nums" type="number" min="0" max="100" step="0.5" value="${s.taxRate}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="set-address">Alamat Toko</label>
              <input id="set-address" class="input" type="text" value="${escapeHtml(s.storeAddress)}" />
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="set-width">Lebar Kertas Struk Default</label>
                <select id="set-width" class="select">
                  <option value="58" ${s.receiptWidth === '58' ? 'selected' : ''}>58mm (Thermal Kecil)</option>
                  <option value="80" ${s.receiptWidth === '80' ? 'selected' : ''}>80mm (Thermal Standar)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="set-footer">Catatan Kaki Struk</label>
                <input id="set-footer" class="input" type="text" value="${escapeHtml(s.receiptFooter)}" />
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">Simpan Pengaturan Toko</button>
            </div>
          </form>
        </div>

        <!-- Template Balasan Cepat Chat -->
        <div class="page-section" style="margin-bottom:16px;">
          <div class="section-header">
            <h2 class="section-title">Template Balasan Cepat Chat</h2>
            <button type="button" class="btn btn-sm btn-primary" id="add-qr-btn">${Icons.plus(14)} Tambah Template</button>
          </div>
          <div class="table-wrap">
            ${
              s.quickReplies.length === 0
                ? `<div class="empty-state"><div class="empty-state-desc">Belum ada template balasan cepat.</div></div>`
                : `<table class="data-table">
                    <thead>
                      <tr>
                        <th style="width:180px;">Judul Singkat</th>
                        <th>Isi Pesan</th>
                        <th class="text-right" style="width:130px;">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${s.quickReplies
                        .map(
                          (qr) => `
                          <tr>
                            <td class="font-semibold">${escapeHtml(qr.title)}</td>
                            <td class="text-secondary">${escapeHtml(qr.text)}</td>
                            <td class="text-right" style="white-space:nowrap;">
                              <button type="button" class="btn btn-sm" data-edit-qr="${escapeHtml(qr.id)}">Edit</button>
                              <button type="button" class="btn btn-sm btn-danger" data-del-qr="${escapeHtml(qr.id)}">Hapus</button>
                            </td>
                          </tr>
                        `
                        )
                        .join('')}
                    </tbody>
                  </table>`
            }
          </div>
        </div>

        <!-- Koneksi Supabase Realtime & Data Demo -->
        <div class="page-section">
          <div class="section-header">
            <h2 class="section-title">Database &amp; Realtime (Supabase / Mode Demo)</h2>
          </div>
          <form id="settings-supabase-form" style="padding:16px;display:flex;flex-direction:column;gap:12px;">
            <div class="form-hint">
              Saat ini aplikasi berjalan penuh dengan penyimpanan <code>localStorage</code>. Jika ingin menyambungkan chat &amp; data ke Supabase Realtime, masukkan URL dan Anon Key proyek Supabase Anda (skema tabel tersedia di <code>supabase/schema.sql</code>).
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="set-sb-url">Supabase Project URL</label>
                <input id="set-sb-url" class="input" type="url" placeholder="https://xxxx.supabase.co" value="${escapeHtml(s.supabaseUrl || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-sb-key">Supabase Anon Key</label>
                <input id="set-sb-key" class="input" type="password" placeholder="eyJ..." value="${escapeHtml(s.supabaseAnonKey || '')}" />
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding-top:6px;">
              <button type="button" class="btn btn-danger" id="reset-demo-btn">Reset Data Contoh</button>
              <button type="submit" class="btn btn-primary">Simpan Konfigurasi Supabase</button>
            </div>
          </form>
        </div>
      </div>
    `;

    bindEvents(container);
  }

  function bindEvents(container) {
    const store = window.KasirStore;

    container.querySelector('#settings-store-form').addEventListener('submit', (e) => {
      e.preventDefault();
      store.updateSettings({
        storeName: container.querySelector('#set-name').value.trim(),
        storePhone: container.querySelector('#set-phone').value.trim(),
        storeWhatsapp: container.querySelector('#set-wa').value.trim(),
        taxRate: Number(container.querySelector('#set-tax').value) || 0,
        storeAddress: container.querySelector('#set-address').value.trim(),
        receiptWidth: container.querySelector('#set-width').value,
        receiptFooter: container.querySelector('#set-footer').value.trim(),
      });
      toast('Pengaturan toko disimpan', 'success');
    });

    container.querySelector('#add-qr-btn').addEventListener('click', () => openQuickReplyModal(null));

    container.querySelectorAll('[data-edit-qr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qr = store.getState().settings.quickReplies.find((q) => q.id === btn.dataset.editQr);
        if (qr) openQuickReplyModal(qr);
      });
    });

    container.querySelectorAll('[data-del-qr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.deleteQuickReply(btn.dataset.delQr);
        toast('Template balasan dihapus', 'info');
      });
    });

    container.querySelector('#settings-supabase-form').addEventListener('submit', (e) => {
      e.preventDefault();
      store.updateSettings({
        supabaseUrl: container.querySelector('#set-sb-url').value.trim(),
        supabaseAnonKey: container.querySelector('#set-sb-key').value.trim(),
      });
      toast('Konfigurasi koneksi disimpan', 'success');
    });

    container.querySelector('#reset-demo-btn').addEventListener('click', () => {
      const bodyHtml = `<p style="margin:0;">Semua data produk, stok, Open PO, transaksi, dan chat akan dikembalikan ke data contoh awal. Lanjutkan?</p>`;
      const footerHtml = `
        <button type="button" class="btn" id="rst-cancel">Batal</button>
        <button type="button" class="btn btn-danger-solid" id="rst-confirm">Ya, Reset Data</button>
      `;
      window.KasirApp.openModal('Reset Data Contoh', bodyHtml, footerHtml);
      const modal = document.getElementById('modal-dialog');
      modal.querySelector('#rst-cancel').addEventListener('click', () => window.KasirApp.closeModal());
      modal.querySelector('#rst-confirm').addEventListener('click', () => {
        store.resetDemoData();
        window.KasirApp.closeModal();
        toast('Data contoh berhasil dipulihkan', 'success');
      });
    });
  }

  function openQuickReplyModal(existing) {
    const qr = existing || { id: '', title: '', text: '' };
    const bodyHtml = `
      <form id="qr-form" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label class="form-label" for="qr-title">Judul Singkat</label>
          <input id="qr-title" class="input" type="text" required value="${escapeHtml(qr.title)}" placeholder="Contoh: Info Pengiriman" />
        </div>
        <div class="form-group">
          <label class="form-label" for="qr-text">Isi Pesan Template</label>
          <textarea id="qr-text" class="textarea" required placeholder="Tulis pesan balasan cepat...">${escapeHtml(qr.text)}</textarea>
        </div>
      </form>
    `;
    const footerHtml = `
      <button type="button" class="btn" id="qr-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="qr-save">Simpan Template</button>
    `;
    window.KasirApp.openModal(existing ? 'Edit Template Balasan' : 'Tambah Template Balasan', bodyHtml, footerHtml);
    const modal = document.getElementById('modal-dialog');
    modal.querySelector('#qr-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#qr-save').addEventListener('click', () => {
      const form = modal.querySelector('#qr-form');
      if (!form.reportValidity()) return;
      window.KasirStore.saveQuickReply({
        id: qr.id || undefined,
        title: modal.querySelector('#qr-title').value.trim(),
        text: modal.querySelector('#qr-text').value.trim(),
      });
      window.KasirApp.closeModal();
      toast('Template balasan disimpan', 'success');
    });
  }

  return { render };
})();

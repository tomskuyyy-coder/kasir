// Page 3: STOK (Inventory Management, Stok Masuk, Penyesuaian, Kartu Stok, CSV Export)
window.KasirPages = window.KasirPages || {};

window.KasirPages.stok = (() => {
  const { formatRupiah, formatDateTime, toInputDate, escapeHtml, exportToCSV, toast } = window.KasirUtils;
  const Icons = window.KasirIcons;

  let activeTab = 'daftar'; // 'daftar' | 'kartu'
  let searchQuery = '';
  let statusFilter = 'Semua';
  let movementProductFilter = 'Semua';

  function render(container) {
    const store = window.KasirStore;
    const state = store.getState();

    const totalTypes = state.products.length;
    const totalInventoryValue = state.products.reduce((s, p) => s + p.stock * p.buyPrice, 0);
    const lowCount = state.products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const emptyCount = state.products.filter((p) => p.stock <= 0).length;

    const filteredProducts = state.products.filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      const st = p.stock <= 0 ? 'Habis' : p.stock <= p.minStock ? 'Menipis' : 'Aman';
      const matchStatus = statusFilter === 'Semua' || statusFilter === st;
      return matchQ && matchStatus;
    });

    const movements = state.stockMovements.filter((m) => {
      return movementProductFilter === 'Semua' || m.productId === movementProductFilter;
    });

    container.innerHTML = `
      <div class="page-container">
        <!-- Ringkasan di atas -->
        <div class="metric-strip">
          <div class="metric-cell">
            <div class="metric-label">Total Jenis Produk</div>
            <div class="metric-value">${totalTypes}</div>
            <div class="metric-sub">SKU terdaftar aktif</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Total Nilai Stok</div>
            <div class="metric-value">${formatRupiah(totalInventoryValue)}</div>
            <div class="metric-sub">Berdasarkan harga beli</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Stok Menipis</div>
            <div class="metric-value" style="color:${lowCount > 0 ? 'var(--color-amber)' : 'var(--color-text)'};">${lowCount}</div>
            <div class="metric-sub">Di bawah batas minimum</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Stok Habis</div>
            <div class="metric-value" style="color:${emptyCount > 0 ? 'var(--color-red)' : 'var(--color-text)'};">${emptyCount}</div>
            <div class="metric-sub">Perlu segera restok</div>
          </div>
        </div>

        <!-- Action & Tabs Toolbar -->
        <div class="toolbar-row" style="margin-bottom:12px;">
          <div class="tabs-bar" style="border-bottom:none;">
            <button type="button" class="tab-btn ${activeTab === 'daftar' ? 'active' : ''}" data-stok-tab="daftar">Daftar Stok</button>
            <button type="button" class="tab-btn ${activeTab === 'kartu' ? 'active' : ''}" data-stok-tab="kartu">Kartu Stok (Riwayat)</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-stok-masuk">${Icons.arrowDownLeft(15)} Stok Masuk</button>
            <button type="button" class="btn" id="btn-penyesuaian-stok">${Icons.sliders(15)} Penyesuaian Stok</button>
            <button type="button" class="btn" id="btn-export-csv">${Icons.download(15)} Ekspor CSV</button>
          </div>
        </div>

        ${
          activeTab === 'daftar'
            ? `<div class="page-section">
                <div class="section-header">
                  <div class="toolbar-filters">
                    <div class="input-with-icon" style="min-width:220px;max-width:320px;flex:1;">
                      <span class="input-icon">${Icons.search(15)}</span>
                      <input id="stok-search" class="input input-sm" type="text" placeholder="Cari produk atau kode..." value="${escapeHtml(searchQuery)}" />
                    </div>
                    <select id="stok-status-filter" class="select input-sm" style="width:auto;min-width:140px;">
                      <option value="Semua" ${statusFilter === 'Semua' ? 'selected' : ''}>Semua Status</option>
                      <option value="Aman" ${statusFilter === 'Aman' ? 'selected' : ''}>Aman</option>
                      <option value="Menipis" ${statusFilter === 'Menipis' ? 'selected' : ''}>Menipis</option>
                      <option value="Habis" ${statusFilter === 'Habis' ? 'selected' : ''}>Habis</option>
                    </select>
                  </div>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Kode</th>
                        <th>Nama Produk</th>
                        <th class="text-right">Stok Saat Ini</th>
                        <th class="text-right">Stok Minimum</th>
                        <th>Satuan</th>
                        <th>Status</th>
                        <th class="text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${filteredProducts
                        .map((p) => {
                          const status = p.stock <= 0 ? 'Habis' : p.stock <= p.minStock ? 'Menipis' : 'Aman';
                          const badgeCls =
                            status === 'Habis' ? 'badge-red' : status === 'Menipis' ? 'badge-amber' : 'badge-green';
                          return `
                            <tr>
                              <td class="tabular-nums text-secondary" style="font-size:12.5px;">${escapeHtml(p.code)}</td>
                              <td class="font-medium">${escapeHtml(p.name)}</td>
                              <td class="text-right tabular-nums font-semibold">${p.stock}</td>
                              <td class="text-right tabular-nums">
                                <input
                                  type="number"
                                  min="0"
                                  class="summary-input-mini"
                                  data-min-stock-id="${escapeHtml(p.id)}"
                                  value="${p.minStock}"
                                  title="Ubah batas stok minimum"
                                />
                              </td>
                              <td>${escapeHtml(p.unit)}</td>
                              <td><span class="badge ${badgeCls}">${status}</span></td>
                              <td class="text-right">
                                <button type="button" class="btn btn-sm" data-view-kartu="${escapeHtml(p.id)}">Kartu Stok</button>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')}
                    </tbody>
                  </table>
                </div>
              </div>`
            : `<div class="page-section">
                <div class="section-header">
                  <h2 class="section-title">Kartu Stok — Riwayat Pergerakan</h2>
                  <select id="kartu-product-filter" class="select input-sm" style="width:auto;min-width:240px;">
                    <option value="Semua">Semua Produk</option>
                    ${state.products
                      .map(
                        (p) =>
                          `<option value="${escapeHtml(p.id)}" ${movementProductFilter === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div class="table-wrap">
                  ${
                    movements.length === 0
                      ? `<div class="empty-state">
                          <div class="empty-state-title">Belum ada riwayat pergerakan stok</div>
                        </div>`
                      : `<table class="data-table">
                          <thead>
                            <tr>
                              <th>Tanggal</th>
                              <th>Produk</th>
                              <th>Jenis</th>
                              <th class="text-right">Masuk / Keluar</th>
                              <th class="text-right">Sisa Stok</th>
                              <th>Keterangan / Supplier</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${movements
                              .map((m) => {
                                const prod = store.getProductById(m.productId);
                                const typeBadge =
                                  m.type === 'Stok Masuk' || m.type === 'PO'
                                    ? 'badge-green'
                                    : m.type === 'Penjualan'
                                    ? 'badge-blue'
                                    : 'badge-amber';
                                const sign = m.qty > 0 ? `+${m.qty}` : `${m.qty}`;
                                return `
                                  <tr>
                                    <td class="tabular-nums text-secondary" style="white-space:nowrap;">${formatDateTime(m.date)}</td>
                                    <td class="font-medium">${escapeHtml(prod ? prod.name : 'Produk dihapus')}</td>
                                    <td><span class="badge ${typeBadge}">${escapeHtml(m.type)}</span></td>
                                    <td class="text-right tabular-nums font-semibold ${m.qty >= 0 ? 'text-green' : 'text-red'}">${sign}</td>
                                    <td class="text-right tabular-nums">${m.balanceAfter}</td>
                                    <td class="text-secondary">${escapeHtml(m.supplier ? `${m.supplier} — ${m.note}` : m.note)}</td>
                                  </tr>
                                `;
                              })
                              .join('')}
                          </tbody>
                        </table>`
                  }
                </div>
              </div>`
        }
      </div>
    `;

    bindEvents(container);
  }

  function bindEvents(container) {
    const store = window.KasirStore;

    container.querySelectorAll('[data-stok-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.stokTab;
        render(container);
      });
    });

    const searchEl = container.querySelector('#stok-search');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render(container);
        const next = container.querySelector('#stok-search');
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }

    const statusEl = container.querySelector('#stok-status-filter');
    if (statusEl) {
      statusEl.addEventListener('change', (e) => {
        statusFilter = e.target.value;
        render(container);
      });
    }

    container.querySelectorAll('[data-min-stock-id]').forEach((input) => {
      input.addEventListener('change', (e) => {
        store.updateMinStock(input.dataset.minStockId, e.target.value);
        toast('Batas stok minimum diperbarui', 'success');
      });
    });

    container.querySelectorAll('[data-view-kartu]').forEach((btn) => {
      btn.addEventListener('click', () => {
        movementProductFilter = btn.dataset.viewKartu;
        activeTab = 'kartu';
        render(container);
      });
    });

    const kartuFilter = container.querySelector('#kartu-product-filter');
    if (kartuFilter) {
      kartuFilter.addEventListener('change', (e) => {
        movementProductFilter = e.target.value;
        render(container);
      });
    }

    container.querySelector('#btn-stok-masuk').addEventListener('click', () => openStockInModal());
    container.querySelector('#btn-penyesuaian-stok').addEventListener('click', () => openAdjustmentModal());
    container.querySelector('#btn-export-csv').addEventListener('click', () => {
      const products = store.getState().products;
      exportToCSV(
        `data-stok-${toInputDate(new Date())}.csv`,
        ['Kode', 'Nama Produk', 'Kategori', 'Harga Beli', 'Harga Jual', 'Stok Saat Ini', 'Stok Minimum', 'Satuan', 'Status', 'Nilai Stok'],
        products.map((p) => [
          p.code,
          p.name,
          p.category,
          p.buyPrice,
          p.sellPrice,
          p.stock,
          p.minStock,
          p.unit,
          p.stock <= 0 ? 'Habis' : p.stock <= p.minStock ? 'Menipis' : 'Aman',
          p.stock * p.buyPrice,
        ])
      );
      toast('Data stok diekspor ke CSV', 'success');
    });
  }

  function openStockInModal() {
    const products = window.KasirStore.getState().products;
    const first = products[0];
    const bodyHtml = `
      <form id="stock-in-form" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label class="form-label" for="si-product">Produk</label>
          <select id="si-product" class="select" required>
            ${products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (Stok: ${p.stock})</option>`).join('')}
          </select>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="si-qty">Jumlah Masuk</label>
            <input id="si-qty" class="input tabular-nums" type="number" min="1" value="10" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="si-buy-price">Harga Beli Satuan (Rp)</label>
            <input id="si-buy-price" class="input tabular-nums" type="number" min="0" value="${first ? first.buyPrice : 0}" required />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="si-supplier">Nama Supplier</label>
            <input id="si-supplier" class="input" type="text" required placeholder="PT / CV / Agen" />
          </div>
          <div class="form-group">
            <label class="form-label" for="si-date">Tanggal Masuk</label>
            <input id="si-date" class="input" type="date" value="${toInputDate(new Date())}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="si-note">Catatan</label>
          <input id="si-note" class="input" type="text" placeholder="Nomor faktur atau keterangan tambahan" />
        </div>
      </form>
    `;
    const footerHtml = `
      <button type="button" class="btn" id="si-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="si-save">Simpan Stok Masuk</button>
    `;

    window.KasirApp.openModal('Catat Stok Masuk', bodyHtml, footerHtml);
    const modal = document.getElementById('modal-dialog');
    const prodSelect = modal.querySelector('#si-product');
    const buyInput = modal.querySelector('#si-buy-price');
    prodSelect.addEventListener('change', () => {
      const prd = window.KasirStore.getProductById(prodSelect.value);
      if (prd) buyInput.value = prd.buyPrice;
    });
    modal.querySelector('#si-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#si-save').addEventListener('click', () => {
      const form = modal.querySelector('#stock-in-form');
      if (!form.reportValidity()) return;
      window.KasirStore.recordStockIn({
        productId: prodSelect.value,
        qty: Number(modal.querySelector('#si-qty').value),
        buyPrice: Number(buyInput.value),
        supplier: modal.querySelector('#si-supplier').value.trim(),
        date: modal.querySelector('#si-date').value,
        note: modal.querySelector('#si-note').value.trim(),
      });
      window.KasirApp.closeModal();
      toast('Stok masuk berhasil dicatat', 'success');
    });
  }

  function openAdjustmentModal() {
    const products = window.KasirStore.getState().products;
    const bodyHtml = `
      <form id="stock-adj-form" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label class="form-label" for="adj-product">Produk</label>
          <select id="adj-product" class="select" required>
            ${products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (Saat ini: ${p.stock} ${escapeHtml(p.unit)})</option>`).join('')}
          </select>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="adj-reason-type">Kategori Penyesuaian</label>
            <select id="adj-reason-type" class="select">
              <option value="Rusak">Barang Rusak</option>
              <option value="Hilang">Barang Hilang</option>
              <option value="Kedaluwarsa">Kedaluwarsa</option>
              <option value="Stock Opname">Hasil Stock Opname</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="adj-mode">Metode Input</label>
            <select id="adj-mode" class="select">
              <option value="delta">Selisih (+/-)</option>
              <option value="set">Atur Stok Fisik Baru</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="adj-amount" id="adj-amount-label">Selisih Jumlah (gunakan minus untuk pengurangan, mis. -2)</label>
          <input id="adj-amount" class="input tabular-nums" type="number" value="-1" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="adj-note">Alasan Wajib Diisi</label>
          <textarea id="adj-note" class="textarea" required placeholder="Jelaskan alasan penyesuaian stok..."></textarea>
        </div>
      </form>
    `;
    const footerHtml = `
      <button type="button" class="btn" id="adj-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="adj-save">Simpan Penyesuaian</button>
    `;

    window.KasirApp.openModal('Penyesuaian Stok', bodyHtml, footerHtml);
    const modal = document.getElementById('modal-dialog');
    const modeEl = modal.querySelector('#adj-mode');
    const labelEl = modal.querySelector('#adj-amount-label');
    const amountEl = modal.querySelector('#adj-amount');

    modeEl.addEventListener('change', () => {
      if (modeEl.value === 'set') {
        labelEl.textContent = 'Jumlah Stok Fisik Aktual';
        const prd = window.KasirStore.getProductById(modal.querySelector('#adj-product').value);
        amountEl.min = '0';
        amountEl.value = prd ? prd.stock : 0;
      } else {
        labelEl.textContent = 'Selisih Jumlah (gunakan minus untuk pengurangan, mis. -2)';
        amountEl.removeAttribute('min');
        amountEl.value = -1;
      }
    });

    modal.querySelector('#adj-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#adj-save').addEventListener('click', () => {
      const form = modal.querySelector('#stock-adj-form');
      if (!form.reportValidity()) return;
      const note = modal.querySelector('#adj-note').value.trim();
      if (!note) {
        toast('Alasan penyesuaian wajib diisi', 'error');
        return;
      }
      window.KasirStore.recordStockAdjustment({
        productId: modal.querySelector('#adj-product').value,
        mode: modeEl.value,
        amount: Number(amountEl.value),
        reasonCategory: modal.querySelector('#adj-reason-type').value,
        note,
      });
      window.KasirApp.closeModal();
      toast('Penyesuaian stok dicatat ke Kartu Stok', 'success');
    });
  }

  return { render };
})();
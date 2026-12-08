// Page 2: PRODUK (Catalog Table & Slide-over Drawer CRUD)
window.KasirPages = window.KasirPages || {};

window.KasirPages.produk = (() => {
  const { formatRupiah, escapeHtml, toast } = window.KasirUtils;
  const Icons = window.KasirIcons;

  let searchQuery = '';
  let categoryFilter = 'Semua';

  function render(container) {
    const store = window.KasirStore;
    const state = store.getState();
    const categories = ['Semua', ...Array.from(new Set(state.products.map((p) => p.category)))];

    const filtered = state.products.filter((p) => {
      const matchCat = categoryFilter === 'Semua' || p.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    container.innerHTML = `
      <div class="page-container">
        <div class="toolbar-row">
          <div class="toolbar-filters">
            <div class="input-with-icon" style="min-width:240px;max-width:340px;flex:1;">
              <span class="input-icon">${Icons.search(15)}</span>
              <input id="produk-search" class="input" type="text" placeholder="Cari kode atau nama produk..." value="${escapeHtml(searchQuery)}" />
            </div>
            <select id="produk-cat-filter" class="select" style="width:auto;min-width:160px;">
              ${categories.map((c) => `<option value="${escapeHtml(c)}" ${categoryFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="btn btn-primary" id="add-produk-btn">${Icons.plus(16)} Tambah Produk</button>
        </div>

        <div class="page-section">
          <div class="section-header">
            <h2 class="section-title">Daftar Produk (${filtered.length})</h2>
            <span class="form-hint">Klik produk untuk mengubah detail lewat panel samping</span>
          </div>
          <div class="table-wrap">
            ${
              filtered.length === 0
                ? `<div class="empty-state">
                    <div class="empty-state-icon">${Icons.produk(18)}</div>
                    <div class="empty-state-title">Belum ada produk yang cocok</div>
                    <div class="empty-state-desc">Ubah kata kunci pencarian atau tambah produk baru.</div>
                  </div>`
                : `<table class="data-table">
                    <thead>
                      <tr>
                        <th>Kode</th>
                        <th>Nama Produk</th>
                        <th>Kategori</th>
                        <th class="text-right">Harga Beli</th>
                        <th class="text-right">Harga Jual</th>
                        <th class="text-right">Stok</th>
                        <th>Status</th>
                        <th class="text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${filtered
                        .map((p) => {
                          const isOut = p.stock <= 0;
                          const isLow = p.stock > 0 && p.stock <= p.minStock;
                          const badge = isOut
                            ? `<span class="badge badge-red">Habis</span>`
                            : isLow
                            ? `<span class="badge badge-amber">Menipis</span>`
                            : `<span class="badge badge-green">Aman</span>`;
                          return `
                            <tr class="clickable" data-edit-produk="${escapeHtml(p.id)}">
                              <td class="tabular-nums text-secondary" style="font-size:12.5px;">${escapeHtml(p.code)}</td>
                              <td>
                                <div style="display:flex;align-items:center;gap:10px;">
                                  <div style="width:32px;height:32px;border-radius:4px;border:1px solid var(--color-border);background:var(--color-bg);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;">
                                    ${Icons.productThumb(p)}
                                  </div>
                                  <div>
                                    <div class="font-medium">${escapeHtml(p.name)}</div>
                                    <div class="form-hint">Min: ${p.minStock} ${escapeHtml(p.unit)}</div>
                                  </div>
                                </div>
                              </td>
                              <td>${escapeHtml(p.category)}</td>
                              <td class="text-right tabular-nums">${formatRupiah(p.buyPrice)}</td>
                              <td class="text-right tabular-nums font-semibold">${formatRupiah(p.sellPrice)}</td>
                              <td class="text-right tabular-nums font-medium">${p.stock} ${escapeHtml(p.unit)}</td>
                              <td>${badge}</td>
                              <td class="text-right">
                                <button type="button" class="btn btn-sm" data-edit-produk="${escapeHtml(p.id)}">Edit</button>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')}
                    </tbody>
                  </table>`
            }
          </div>
        </div>
      </div>
    `;

    bindEvents(container);
  }

  function bindEvents(container) {
    const searchEl = container.querySelector('#produk-search');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render(container);
        const next = container.querySelector('#produk-search');
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }

    const catEl = container.querySelector('#produk-cat-filter');
    if (catEl) {
      catEl.addEventListener('change', (e) => {
        categoryFilter = e.target.value;
        render(container);
      });
    }

    const addBtn = container.querySelector('#add-produk-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => openProductDrawer(null));
    }

    container.querySelectorAll('[data-edit-produk]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const prod = window.KasirStore.getProductById(el.dataset.editProduk);
        if (prod) openProductDrawer(prod);
      });
    });
  }

  function openProductDrawer(product) {
    const isEdit = Boolean(product);
    const p = product || {
      id: '',
      code: `899${Math.floor(1000000000 + Math.random() * 8999999999)}`,
      name: '',
      category: 'Minuman',
      buyPrice: '',
      sellPrice: '',
      stock: 0,
      minStock: 5,
      unit: 'pcs',
      accent: '#1D4ED8',
      image: '',
    };

    const bodyHtml = `
      <form id="produk-drawer-form" style="display:flex;flex-direction:column;gap:13px;">
        <div class="form-group">
          <label class="form-label" for="prd-code">Kode Barcode / SKU</label>
          <input id="prd-code" class="input tabular-nums" type="text" required value="${escapeHtml(p.code)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="prd-name">Nama Produk</label>
          <input id="prd-name" class="input" type="text" required placeholder="Contoh: Teh Botol Sosro 450ml" value="${escapeHtml(p.name)}" />
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="prd-category">Kategori</label>
            <select id="prd-category" class="select">
              ${['Minuman', 'Makanan Ringan', 'Kebutuhan Harian', 'Lainnya']
                .map((c) => `<option value="${c}" ${p.category === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="prd-unit">Satuan</label>
            <input id="prd-unit" class="input" type="text" required placeholder="pcs / botol / pack" value="${escapeHtml(p.unit)}" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="prd-buy">Harga Beli (Rp)</label>
            <input id="prd-buy" class="input tabular-nums" type="number" min="0" required value="${p.buyPrice}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="prd-sell">Harga Jual (Rp)</label>
            <input id="prd-sell" class="input tabular-nums" type="number" min="0" required value="${p.sellPrice}" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="prd-stock">${isEdit ? 'Stok Saat Ini' : 'Stok Awal'}</label>
            <input id="prd-stock" class="input tabular-nums" type="number" min="0" required value="${p.stock}" ${isEdit ? 'readonly style="background:var(--color-bg);"' : ''} />
            ${isEdit ? `<span class="form-hint">Ubah stok lewat menu Stok Masuk / Penyesuaian.</span>` : ''}
          </div>
          <div class="form-group">
            <label class="form-label" for="prd-min-stock">Stok Minimum</label>
            <input id="prd-min-stock" class="input tabular-nums" type="number" min="0" required value="${p.minStock}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="prd-image">URL Foto Produk (Opsional)</label>
          <input id="prd-image" class="input" type="url" placeholder="https://..." value="${escapeHtml(p.image || '')}" />
        </div>
      </form>
    `;

    const footerHtml = `
      ${
        isEdit
          ? `<button type="button" class="btn btn-danger" id="delete-produk-btn" style="margin-right:auto;">${Icons.trash(15)} Hapus</button>`
          : ''
      }
      <button type="button" class="btn" id="cancel-produk-btn">Batal</button>
      <button type="button" class="btn btn-primary" id="save-produk-btn">${isEdit ? 'Simpan Perubahan' : 'Simpan Produk'}</button>
    `;

    window.KasirApp.openDrawer(isEdit ? 'Edit Produk' : 'Tambah Produk Baru', bodyHtml, footerHtml);

    const drawer = document.getElementById('drawer-panel');
    drawer.querySelector('#cancel-produk-btn').addEventListener('click', () => window.KasirApp.closeDrawer());

    const deleteBtn = drawer.querySelector('#delete-produk-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        window.KasirStore.deleteProduct(p.id);
        window.KasirApp.closeDrawer();
        toast(`Produk "${p.name}" dihapus`, 'info');
      });
    }

    drawer.querySelector('#save-produk-btn').addEventListener('click', () => {
      const form = drawer.querySelector('#produk-drawer-form');
      if (!form.reportValidity()) return;
      const payload = {
        id: p.id || undefined,
        code: drawer.querySelector('#prd-code').value.trim(),
        name: drawer.querySelector('#prd-name').value.trim(),
        category: drawer.querySelector('#prd-category').value,
        unit: drawer.querySelector('#prd-unit').value.trim() || 'pcs',
        buyPrice: Number(drawer.querySelector('#prd-buy').value) || 0,
        sellPrice: Number(drawer.querySelector('#prd-sell').value) || 0,
        stock: Number(drawer.querySelector('#prd-stock').value) || 0,
        minStock: Number(drawer.querySelector('#prd-min-stock').value) || 0,
        image: drawer.querySelector('#prd-image').value.trim(),
      };
      window.KasirStore.saveProduct(payload);
      window.KasirApp.closeDrawer();
      toast(isEdit ? 'Perubahan produk disimpan' : 'Produk baru ditambahkan', 'success');
    });
  }

  return { render };
})();

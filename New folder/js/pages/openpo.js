
window.KasirPages = window.KasirPages || {};

window.KasirPages.openpo = (() => {
  const { formatRupiah, formatDate, toInputDate, escapeHtml, toast } = window.KasirUtils;
  const Icons = window.KasirIcons;

  let statusFilter = 'Semua';

  function render(container) {
    const store = window.KasirStore;
    const state = store.getState();

    // Summary across all POs
    let totalDp = 0;
    let totalRemaining = 0;
    let totalOrdersCount = 0;
    let activeCount = 0;

    state.openPOs.forEach((po) => {
      if (po.status === 'Dibuka' || po.status === 'Barang Datang') activeCount += 1;
      (po.orders || []).forEach((o) => {
        totalDp += Number(o.dpPaid) || 0;
        totalRemaining += Number(o.remaining) || 0;
        totalOrdersCount += 1;
      });
    });

    const filtered = state.openPOs.filter((po) => statusFilter === 'Semua' || po.status === statusFilter);

    container.innerHTML = `
      <div class="page-container">
        <div class="metric-strip">
          <div class="metric-cell">
            <div class="metric-label">Sesi PO Aktif</div>
            <div class="metric-value">${activeCount}</div>
            <div class="metric-sub">Dari total ${state.openPOs.length} sesi</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Total Pemesan</div>
            <div class="metric-value">${totalOrdersCount}</div>
            <div class="metric-sub">Pelanggan terdaftar</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Total DP Terkumpul</div>
            <div class="metric-value text-green">${formatRupiah(totalDp)}</div>
            <div class="metric-sub">Uang muka &amp; lunas</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Total Sisa Pelunasan</div>
            <div class="metric-value text-blue">${formatRupiah(totalRemaining)}</div>
            <div class="metric-sub">Menunggu pelunasan</div>
          </div>
        </div>

        <div class="toolbar-row">
          <div class="tabs-bar" style="border-bottom:none;">
            ${['Semua', 'Dibuka', 'Ditutup', 'Barang Datang', 'Selesai']
              .map(
                (st) =>
                  `<button type="button" class="tab-btn ${statusFilter === st ? 'active' : ''}" data-po-filter="${st}">${st}</button>`
              )
              .join('')}
          </div>
          <button type="button" class="btn btn-primary" id="add-po-btn">${Icons.plus(16)} Buat Sesi Open PO</button>
        </div>

        ${
          filtered.length === 0
            ? `<div class="page-section">
                <div class="empty-state">
                  <div class="empty-state-icon">${Icons.openpo(18)}</div>
                  <div class="empty-state-title">Belum ada sesi Open PO</div>
                  <div class="empty-state-desc">Buat sesi baru untuk produk pre-order yang akan datang.</div>
                </div>
              </div>`
            : `<div class="po-grid">
                ${filtered.map((po) => renderPoCard(po)).join('')}
              </div>`
        }
      </div>
    `;

    bindEvents(container);
  }

  function statusBadgeClass(status) {
    if (status === 'Dibuka') return 'badge-blue';
    if (status === 'Barang Datang') return 'badge-amber';
    if (status === 'Selesai') return 'badge-green';
    return 'badge-neutral';
  }

  function renderPoCard(po) {
    const orders = po.orders || [];
    const orderedQty = orders.reduce((s, o) => s + o.qty, 0);
    const pct = Math.min(100, Math.round((orderedQty / Math.max(1, po.quota)) * 100));
    const dpSum = orders.reduce((s, o) => s + o.dpPaid, 0);
    const remSum = orders.reduce((s, o) => s + o.remaining, 0);
    const dpLabel = po.dpType === 'percent' ? `${po.dpValue}%` : formatRupiah(po.dpValue);

    return `
      <div class="po-card">
        <div class="po-card-top">
          <div class="po-thumb">
            ${Icons.productThumb({ name: po.title, category: po.category, accent: po.accent, image: po.image })}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
              <div class="font-semibold" style="font-size:14.5px;line-height:1.3;">${escapeHtml(po.title)}</div>
              <span class="badge ${statusBadgeClass(po.status)}">${escapeHtml(po.status)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:12px;margin-top:4px;font-size:13px;">
              <span class="tabular-nums font-bold">${formatRupiah(po.price)}</span>
              <span class="text-secondary">DP min: ${dpLabel}</span>
            </div>
          </div>
        </div>

        <div class="po-card-body">
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px;">
              <span class="text-secondary">Kuota Terisi</span>
              <span class="tabular-nums font-semibold">${orderedQty} / ${po.quota} ${escapeHtml(po.unit)} (${pct}%)</span>
            </div>
            <div class="po-progress-track">
              <div class="po-progress-fill" style="width:${pct}%;"></div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;font-size:12.5px;padding-top:4px;border-top:1px solid var(--color-border);">
            <div>
              <div class="text-secondary">Tutup PO</div>
              <div class="font-medium">${formatDate(po.closeDate)}</div>
            </div>
            <div>
              <div class="text-secondary">Estimasi Datang</div>
              <div class="font-medium">${formatDate(po.etaDate)}</div>
            </div>
            <div>
              <div class="text-secondary">DP Terkumpul</div>
              <div class="tabular-nums font-semibold text-green">${formatRupiah(dpSum)}</div>
            </div>
            <div>
              <div class="text-secondary">Sisa Pelunasan</div>
              <div class="tabular-nums font-semibold">${formatRupiah(remSum)}</div>
            </div>
          </div>
        </div>

        <div class="po-card-footer">
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn btn-sm" data-po-detail="${escapeHtml(po.id)}">Pemesan (${orders.length})</button>
            ${
              po.status === 'Dibuka'
                ? `<button type="button" class="btn btn-sm" data-po-add-order="${escapeHtml(po.id)}">${Icons.plus(13)} Pemesan</button>`
                : ''
            }
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${
              po.status === 'Dibuka' || po.status === 'Ditutup'
                ? `<button type="button" class="btn btn-sm btn-primary" data-po-arrived="${escapeHtml(po.id)}">Tandai Barang Datang</button>`
                : ''
            }
            ${
              po.status === 'Barang Datang'
                ? `<button type="button" class="btn btn-sm btn-pay" data-po-detail="${escapeHtml(po.id)}">Proses Pelunasan</button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function bindEvents(container) {
    container.querySelectorAll('[data-po-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.poFilter;
        render(container);
      });
    });

    container.querySelector('#add-po-btn').addEventListener('click', () => openCreatePoDrawer());

    container.querySelectorAll('[data-po-detail]').forEach((btn) => {
      btn.addEventListener('click', () => openPoDetailDrawer(btn.dataset.poDetail));
    });

    container.querySelectorAll('[data-po-add-order]').forEach((btn) => {
      btn.addEventListener('click', () => openAddPoOrderModal(btn.dataset.poAddOrder));
    });

    container.querySelectorAll('[data-po-arrived]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const po = window.KasirStore.getState().openPOs.find((p) => p.id === btn.dataset.poArrived);
        if (!po) return;
        window.KasirStore.markPoArrived(po.id);
        toast(`Barang PO "${po.title}" ditandai datang dan masuk ke stok`, 'success');
      });
    });
  }

  function openCreatePoDrawer() {
    const bodyHtml = `
      <form id="po-create-form" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label class="form-label" for="po-title">Nama Produk PO</label>
          <input id="po-title" class="input" type="text" required placeholder="Contoh: Kurma Ajwa Madinah 500g" />
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="po-cat">Kategori</label>
            <select id="po-cat" class="select">
              <option value="Kebutuhan Harian">Kebutuhan Harian</option>
              <option value="Makanan Ringan">Makanan Ringan</option>
              <option value="Minuman">Minuman</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="po-unit">Satuan</label>
            <input id="po-unit" class="input" type="text" required value="pcs" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="po-buy">Harga Modal / Beli (Rp)</label>
            <input id="po-buy" class="input tabular-nums" type="number" min="0" required placeholder="50000" />
          </div>
          <div class="form-group">
            <label class="form-label" for="po-price">Harga Jual PO (Rp)</label>
            <input id="po-price" class="input tabular-nums" type="number" min="0" required placeholder="65000" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="po-dp-type">Tipe DP Minimal</label>
            <select id="po-dp-type" class="select">
              <option value="nominal">Nominal (Rp / unit)</option>
              <option value="percent">Persentase (%)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="po-dp-val">Nilai DP Minimal</label>
            <input id="po-dp-val" class="input tabular-nums" type="number" min="0" required value="20000" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="po-quota">Kuota Maksimal</label>
            <input id="po-quota" class="input tabular-nums" type="number" min="1" required value="20" />
          </div>
          <div class="form-group">
            <label class="form-label" for="po-close">Tanggal Tutup PO</label>
            <input id="po-close" class="input" type="date" required value="${toInputDate(new Date(Date.now() + 5 * 86400000))}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="po-eta">Estimasi Barang Datang</label>
          <input id="po-eta" class="input" type="date" required value="${toInputDate(new Date(Date.now() + 9 * 86400000))}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="po-image">URL Foto Produk (Opsional)</label>
          <input id="po-image" class="input" type="url" placeholder="https://..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="po-desc">Keterangan Singkat</label>
          <textarea id="po-desc" class="textarea" placeholder="Spesifikasi produk, berat, dll."></textarea>
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="btn" id="po-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="po-save">Buat Sesi PO</button>
    `;

    window.KasirApp.openDrawer('Buat Sesi Open PO', bodyHtml, footerHtml);
    const drawer = document.getElementById('drawer-panel');
    drawer.querySelector('#po-cancel').addEventListener('click', () => window.KasirApp.closeDrawer());
    drawer.querySelector('#po-save').addEventListener('click', () => {
      const form = drawer.querySelector('#po-create-form');
      if (!form.reportValidity()) return;
      window.KasirStore.saveOpenPO({
        title: drawer.querySelector('#po-title').value.trim(),
        category: drawer.querySelector('#po-cat').value,
        unit: drawer.querySelector('#po-unit').value.trim() || 'pcs',
        buyPrice: Number(drawer.querySelector('#po-buy').value),
        price: Number(drawer.querySelector('#po-price').value),
        dpType: drawer.querySelector('#po-dp-type').value,
        dpValue: Number(drawer.querySelector('#po-dp-val').value),
        quota: Number(drawer.querySelector('#po-quota').value),
        closeDate: drawer.querySelector('#po-close').value,
        etaDate: drawer.querySelector('#po-eta').value,
        image: drawer.querySelector('#po-image').value.trim(),
        description: drawer.querySelector('#po-desc').value.trim(),
      });
      window.KasirApp.closeDrawer();
      toast('Sesi Open PO baru berhasil dibuat', 'success');
    });
  }

  function openPoDetailDrawer(poId) {
    const store = window.KasirStore;
    const po = store.getState().openPOs.find((p) => p.id === poId);
    if (!po) return;

    const orders = po.orders || [];
    const totalOrdered = orders.reduce((s, o) => s + o.qty, 0);
    const dpSum = orders.reduce((s, o) => s + o.dpPaid, 0);
    const remSum = orders.reduce((s, o) => s + o.remaining, 0);

    const bodyHtml = `
      <div style="padding-bottom:12px;border-bottom:1px solid var(--color-border);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="badge ${statusBadgeClass(po.status)}">${escapeHtml(po.status)}</span>
          <span class="tabular-nums font-bold">${formatRupiah(po.price)} / ${escapeHtml(po.unit)}</span>
        </div>
        <div style="font-size:13px;color:var(--color-text-secondary);">${escapeHtml(po.description || 'Tidak ada deskripsi tambahan.')}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;padding:10px;background:var(--color-bg);border:1px solid var(--color-border);border-radius:var(--radius-md);font-size:12px;">
          <div>
            <div class="text-secondary">Terisi</div>
            <div class="font-semibold tabular-nums">${totalOrdered}/${po.quota}</div>
          </div>
          <div>
            <div class="text-secondary">Total DP</div>
            <div class="font-semibold tabular-nums text-green">${formatRupiah(dpSum)}</div>
          </div>
          <div>
            <div class="text-secondary">Sisa</div>
            <div class="font-semibold tabular-nums">${formatRupiah(remSum)}</div>
          </div>
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="label-upper">Daftar Pemesan (${orders.length})</span>
        ${
          po.status === 'Dibuka'
            ? `<button type="button" class="btn btn-sm btn-primary" id="drawer-add-po-order">${Icons.plus(13)} Tambah Pemesan</button>`
            : ''
        }
      </div>

      ${
        orders.length === 0
          ? `<div class="empty-state" style="padding:24px 10px;">
              <div class="empty-state-desc">Belum ada pemesan pada sesi PO ini.</div>
            </div>`
          : `<div style="display:flex;flex-direction:column;gap:8px;">
              ${orders
                .map((o) => {
                  const stCls =
                    o.status === 'Sudah Diambil'
                      ? 'badge-green'
                      : o.status === 'Lunas'
                      ? 'badge-blue'
                      : 'badge-amber';
                  return `
                    <div style="padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface);">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                        <div>
                          <div class="font-semibold">${escapeHtml(o.customerName)}</div>
                          <div class="form-hint">${escapeHtml(o.phone)} · ${o.qty} ${escapeHtml(po.unit)} (${escapeHtml(o.source)})</div>
                        </div>
                        <span class="badge ${stCls}">${escapeHtml(o.status)}</span>
                      </div>
                      <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-top:8px;padding-top:8px;border-top:1px solid var(--color-border);">
                        <span>DP: <strong class="tabular-nums text-green">${formatRupiah(o.dpPaid)}</strong></span>
                        <span>Sisa: <strong class="tabular-nums">${formatRupiah(o.remaining)}</strong></span>
                      </div>
                      <div style="display:flex;gap:6px;margin-top:8px;justify-content:flex-end;">
                        ${
                          o.remaining > 0
                            ? `<button type="button" class="btn btn-sm btn-pay" data-settle-order="${escapeHtml(o.id)}">Pelunasan di Kasir</button>`
                            : ''
                        }
                        ${
                          o.status === 'Lunas'
                            ? `<button type="button" class="btn btn-sm" data-pickup-order="${escapeHtml(o.id)}">Tandai Sudah Diambil</button>`
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    `;

    const footerHtml = `
      ${
        po.status === 'Dibuka'
          ? `<button type="button" class="btn" id="drawer-close-po-status">Tutup PO</button>`
          : ''
      }
      ${
        po.status === 'Dibuka' || po.status === 'Ditutup'
          ? `<button type="button" class="btn btn-primary" id="drawer-arrived-po">Tandai Barang Datang</button>`
          : ''
      }
      ${
        po.status === 'Barang Datang'
          ? `<button type="button" class="btn btn-primary" id="drawer-finish-po">Tandai Selesai</button>`
          : ''
      }
      <button type="button" class="btn" id="drawer-done-btn">Tutup Panel</button>
    `;

    window.KasirApp.openDrawer(po.title, bodyHtml, footerHtml);
    const drawer = document.getElementById('drawer-panel');

    const addBtn = drawer.querySelector('#drawer-add-po-order');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        window.KasirApp.closeDrawer();
        openAddPoOrderModal(po.id);
      });
    }

    drawer.querySelectorAll('[data-settle-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.KasirApp.closeDrawer();
        store.loadPoSettlementToCart(po.id, btn.dataset.settleOrder);
        window.KasirApp.navigate('kasir');
        toast('Sisa tagihan PO dimasukkan ke keranjang Kasir', 'info');
      });
    });

    drawer.querySelectorAll('[data-pickup-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.markPoOrderPickedUp(po.id, btn.dataset.pickupOrder);
        openPoDetailDrawer(po.id);
        toast('Status pemesan diperbarui menjadi Sudah Diambil', 'success');
      });
    });

    const closePoBtn = drawer.querySelector('#drawer-close-po-status');
    if (closePoBtn) {
      closePoBtn.addEventListener('click', () => {
        store.updatePoStatus(po.id, 'Ditutup');
        openPoDetailDrawer(po.id);
      });
    }

    const arrivedBtn = drawer.querySelector('#drawer-arrived-po');
    if (arrivedBtn) {
      arrivedBtn.addEventListener('click', () => {
        store.markPoArrived(po.id);
        openPoDetailDrawer(po.id);
        toast('Stok barang PO ditambahkan ke inventaris', 'success');
      });
    }

    const finishBtn = drawer.querySelector('#drawer-finish-po');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        store.updatePoStatus(po.id, 'Selesai');
        openPoDetailDrawer(po.id);
      });
    }

    drawer.querySelector('#drawer-done-btn').addEventListener('click', () => window.KasirApp.closeDrawer());
  }

  function openAddPoOrderModal(poId, prefill = {}) {
    const store = window.KasirStore;
    const po = store.getState().openPOs.find((p) => p.id === poId);
    if (!po) return;

    const orderedQty = (po.orders || []).reduce((s, o) => s + o.qty, 0);
    const remainingQuota = Math.max(0, po.quota - orderedQty);
    const defaultQty = Math.min(prefill.qty || 1, Math.max(1, remainingQuota));
    const minDp = store.computeMinDP(po, defaultQty);

    const bodyHtml = `
      <form id="po-order-form" style="display:flex;flex-direction:column;gap:12px;">
        <div style="padding:10px 12px;background:var(--color-bg);border:1px solid var(--color-border);border-radius:var(--radius-md);font-size:13px;">
          <div class="font-semibold">${escapeHtml(po.title)}</div>
          <div class="text-secondary">Harga: ${formatRupiah(po.price)} / ${escapeHtml(po.unit)} · Sisa kuota: ${remainingQuota}</div>
        </div>
        <div class="form-group">
          <label class="form-label" for="poo-name">Nama Pemesan</label>
          <input id="poo-name" class="input" type="text" required value="${escapeHtml(prefill.customerName || '')}" placeholder="Nama lengkap pelanggan" />
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="poo-phone">Nomor WhatsApp</label>
            <input id="poo-phone" class="input tabular-nums" type="text" required value="${escapeHtml(prefill.phone || '')}" placeholder="0812..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="poo-qty">Jumlah (${escapeHtml(po.unit)})</label>
            <input id="poo-qty" class="input tabular-nums" type="number" min="1" max="${Math.max(1, remainingQuota)}" value="${defaultQty}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="poo-dp">DP Dibayar (Rp)</label>
          <input id="poo-dp" class="input tabular-nums" type="number" min="0" value="${minDp}" required />
          <span class="form-hint" id="poo-calc-hint">Total: ${formatRupiah(po.price * defaultQty)} · Minimal DP: ${formatRupiah(minDp)}</span>
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="btn" id="poo-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="poo-save">Simpan Pemesan</button>
    `;

    window.KasirApp.openModal('Tambah Pemesan Open PO', bodyHtml, footerHtml);
    const modal = document.getElementById('modal-dialog');
    const qtyEl = modal.querySelector('#poo-qty');
    const dpEl = modal.querySelector('#poo-dp');
    const hintEl = modal.querySelector('#poo-calc-hint');

    qtyEl.addEventListener('input', () => {
      const q = Math.max(1, Number(qtyEl.value) || 1);
      const nextMinDp = store.computeMinDP(po, q);
      dpEl.value = nextMinDp;
      hintEl.textContent = `Total: ${formatRupiah(po.price * q)} · Minimal DP: ${formatRupiah(nextMinDp)}`;
    });

    modal.querySelector('#poo-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#poo-save').addEventListener('click', () => {
      const form = modal.querySelector('#po-order-form');
      if (!form.reportValidity()) return;
      store.addPoOrder(po.id, {
        customerName: modal.querySelector('#poo-name').value.trim(),
        phone: modal.querySelector('#poo-phone').value.trim(),
        qty: Number(qtyEl.value),
        dpPaid: Number(dpEl.value),
        source: prefill.source || 'Manual',
      });
      window.KasirApp.closeModal();
      toast('Pemesan ditambahkan ke sesi Open PO', 'success');
    });
  }

  return { render, openAddPoOrderModal };
})();

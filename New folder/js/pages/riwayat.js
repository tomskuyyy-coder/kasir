
window.KasirPages = window.KasirPages || {};

window.KasirPages.riwayat = (() => {
  const { formatRupiah, formatDateTime, toInputDate, escapeHtml } = window.KasirUtils;
  const Icons = window.KasirIcons;

  let searchQuery = '';
  let dateFrom = '';
  let dateTo = '';
  let methodFilter = 'Semua';
  let sourceFilter = 'Semua';

  function render(container) {
    const state = window.KasirStore.getState();

    const filtered = state.transactions.filter((t) => {
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        t.receiptNo.toLowerCase().includes(q) ||
        (t.customerName || '').toLowerCase().includes(q);
      const tDate = toInputDate(t.date);
      const matchFrom = !dateFrom || tDate >= dateFrom;
      const matchTo = !dateTo || tDate <= dateTo;
      const matchMethod = methodFilter === 'Semua' || t.paymentMethod === methodFilter;
      const matchSource = sourceFilter === 'Semua' || t.source === sourceFilter;
      return matchQ && matchFrom && matchTo && matchMethod && matchSource;
    });

    const totalOmzet = filtered.reduce((s, t) => s + t.total, 0);

    container.innerHTML = `
      <div class="page-container">
        <div class="toolbar-row">
          <div class="toolbar-filters">
            <div class="input-with-icon" style="min-width:200px;max-width:280px;flex:1;">
              <span class="input-icon">${Icons.search(15)}</span>
              <input id="riw-search" class="input" type="text" placeholder="Cari no. struk atau pelanggan..." value="${escapeHtml(searchQuery)}" />
            </div>
            <input id="riw-from" class="input" type="date" style="width:auto;" value="${escapeHtml(dateFrom)}" title="Dari tanggal" />
            <input id="riw-to" class="input" type="date" style="width:auto;" value="${escapeHtml(dateTo)}" title="Sampai tanggal" />
            <select id="riw-method" class="select" style="width:auto;min-width:130px;">
              ${['Semua', 'Tunai', 'QRIS', 'Transfer', 'Kartu']
                .map((m) => `<option value="${m}" ${methodFilter === m ? 'selected' : ''}>Metode: ${m}</option>`)
                .join('')}
            </select>
            <select id="riw-source" class="select" style="width:auto;min-width:130px;">
              ${['Semua', 'Kasir', 'Chat', 'Open PO']
                .map((s) => `<option value="${s}" ${sourceFilter === s ? 'selected' : ''}>Sumber: ${s}</option>`)
                .join('')}
            </select>
            ${
              dateFrom || dateTo || methodFilter !== 'Semua' || sourceFilter !== 'Semua' || searchQuery
                ? `<button type="button" class="btn btn-sm" id="riw-reset">Reset Filter</button>`
                : ''
            }
          </div>
          <div style="font-size:13px;color:var(--color-text-secondary);">
            ${filtered.length} transaksi · Total <strong class="tabular-nums" style="color:var(--color-text);">${formatRupiah(totalOmzet)}</strong>
          </div>
        </div>

        <div class="page-section">
          <div class="section-header">
            <h2 class="section-title">Riwayat Transaksi</h2>
            <span class="form-hint">Klik baris transaksi untuk melihat detail dan cetak ulang struk</span>
          </div>
          <div class="table-wrap">
            ${
              filtered.length === 0
                ? `<div class="empty-state">
                    <div class="empty-state-icon">${Icons.riwayat(18)}</div>
                    <div class="empty-state-title">Tidak ada transaksi ditemukan</div>
                    <div class="empty-state-desc">Ubah filter tanggal atau kata kunci pencarian.</div>
                  </div>`
                : `<table class="data-table">
                    <thead>
                      <tr>
                        <th>No. Struk</th>
                        <th>Waktu</th>
                        <th>Pelanggan</th>
                        <th>Sumber</th>
                        <th>Metode</th>
                        <th class="text-right">Item</th>
                        <th class="text-right">Total</th>
                        <th class="text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${filtered
                        .map((t) => {
                          const qtySum = t.items.reduce((s, i) => s + i.qty, 0);
                          const srcBadge =
                            t.source === 'Chat' ? 'badge-blue' : t.source === 'Open PO' ? 'badge-amber' : 'badge-neutral';
                          return `
                            <tr class="clickable" data-trx-id="${escapeHtml(t.id)}">
                              <td class="tabular-nums font-semibold">${escapeHtml(t.receiptNo)}</td>
                              <td class="tabular-nums text-secondary">${formatDateTime(t.date)}</td>
                              <td>${escapeHtml(t.customerName)}</td>
                              <td><span class="badge ${srcBadge}">${escapeHtml(t.source)}</span></td>
                              <td>${escapeHtml(t.paymentMethod)}</td>
                              <td class="text-right tabular-nums">${qtySum}</td>
                              <td class="text-right tabular-nums font-semibold">${formatRupiah(t.total)}</td>
                              <td class="text-right">
                                <button type="button" class="btn btn-sm" data-trx-id="${escapeHtml(t.id)}">Detail / Struk</button>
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
    const searchEl = container.querySelector('#riw-search');
    searchEl.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render(container);
      const next = container.querySelector('#riw-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    container.querySelector('#riw-from').addEventListener('change', (e) => {
      dateFrom = e.target.value;
      render(container);
    });
    container.querySelector('#riw-to').addEventListener('change', (e) => {
      dateTo = e.target.value;
      render(container);
    });
    container.querySelector('#riw-method').addEventListener('change', (e) => {
      methodFilter = e.target.value;
      render(container);
    });
    container.querySelector('#riw-source').addEventListener('change', (e) => {
      sourceFilter = e.target.value;
      render(container);
    });

    const resetBtn = container.querySelector('#riw-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        searchQuery = '';
        dateFrom = '';
        dateTo = '';
        methodFilter = 'Semua';
        sourceFilter = 'Semua';
        render(container);
      });
    }

    container.querySelectorAll('[data-trx-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const trx = window.KasirStore.getState().transactions.find((t) => t.id === el.dataset.trxId);
        if (trx) window.KasirPages.kasir.openReceiptModal(trx);
      });
    });
  }

  return { render };
})();

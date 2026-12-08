// Page 7: LAPORAN (Sales KPIs, 7-Day Bar Chart, Best Sellers, Low Stock Alerts, Active PO Recap)
window.KasirPages = window.KasirPages || {};

window.KasirPages.laporan = (() => {
  const { formatRupiah, isSameLocalDay, toInputDate, escapeHtml } = window.KasirUtils;
  const Icons = window.KasirIcons;

  function render(container) {
    const store = window.KasirStore;
    const state = store.getState();
    const today = new Date();

    const todayTrx = state.transactions.filter((t) => isSameLocalDay(t.date, today));
    const todaySales = todayTrx.reduce((s, t) => s + t.total, 0);
    const todayTxCount = todayTrx.length;

    // Gross profit today
    const todayGrossProfit = todayTrx.reduce((sum, t) => {
      const itemProfit = t.items.reduce((isum, i) => isum + (i.sellPrice - (i.buyPrice || 0)) * i.qty, 0);
      return sum + (itemProfit - (t.discountAmount || 0));
    }, 0);

    // Aggregate product sales across all transactions
    const productStatsMap = {};
    state.transactions.forEach((t) => {
      t.items.forEach((item) => {
        if (item.isPoSettlement) return;
        const key = item.productId || item.name;
        if (!productStatsMap[key]) {
          productStatsMap[key] = { name: item.name, qty: 0, revenue: 0, profit: 0 };
        }
        productStatsMap[key].qty += item.qty;
        productStatsMap[key].revenue += item.sellPrice * item.qty;
        productStatsMap[key].profit += (item.sellPrice - (item.buyPrice || 0)) * item.qty;
      });
    });
    const topProducts = Object.values(productStatsMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 7);
    const bestSeller = topProducts[0] || null;

    // Last 7 days bar chart data
    const days7 = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = toInputDate(d);
      const dayLabel = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
      const daySales = state.transactions
        .filter((t) => toInputDate(t.date) === dateStr)
        .reduce((s, t) => s + t.total, 0);
      days7.push({ dateStr, dayLabel, daySales });
    }
    const maxDaySales = Math.max(10000, ...days7.map((d) => d.daySales));

    // Low stock products
    const lowStock = store.getLowStockProducts().sort((a, b) => a.stock - b.stock);

    // Active Open PO summary
    const activePOs = state.openPOs.filter((po) => po.status === 'Dibuka' || po.status === 'Barang Datang');
    let poDpTotal = 0;
    let poRemTotal = 0;
    activePOs.forEach((po) => {
      (po.orders || []).forEach((o) => {
        poDpTotal += o.dpPaid;
        poRemTotal += o.remaining;
      });
    });

    container.innerHTML = `
      <div class="page-container">
        <!-- Ringkasan Angka di Atas -->
        <div class="metric-strip">
          <div class="metric-cell">
            <div class="metric-label">Penjualan Hari Ini</div>
            <div class="metric-value text-blue">${formatRupiah(todaySales)}</div>
            <div class="metric-sub">${todayTxCount} transaksi hari ini</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Jumlah Transaksi</div>
            <div class="metric-value">${todayTxCount}</div>
            <div class="metric-sub">Total keseluruhan: ${state.transactions.length}</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Produk Terlaris</div>
            <div class="metric-value" style="font-size:16px;line-height:1.35;">${escapeHtml(bestSeller ? bestSeller.name : '-')}</div>
            <div class="metric-sub">${bestSeller ? `${bestSeller.qty} terjual` : 'Belum ada data'}</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Laba Kotor Hari Ini</div>
            <div class="metric-value text-green">${formatRupiah(todayGrossProfit)}</div>
            <div class="metric-sub">Margin setelah diskon</div>
          </div>
        </div>

        <!-- Grafik Penjualan 7 Hari Terakhir -->
        <div class="page-section">
          <div class="section-header">
            <h2 class="section-title">Penjualan 7 Hari Terakhir</h2>
            <span class="tabular-nums font-semibold">${formatRupiah(days7.reduce((s, d) => s + d.daySales, 0))}</span>
          </div>
          <div class="bar-chart-wrap">
            <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:12px;align-items:end;height:210px;padding-top:24px;">
              ${days7
                .map((d) => {
                  const pct = Math.max(4, Math.round((d.daySales / maxDaySales) * 145));
                  const isToday = d.dateStr === toInputDate(today);
                  return `
                    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end;">
                      <div class="tabular-nums" style="font-size:11px;color:var(--color-text-secondary);text-align:center;">
                        ${d.daySales > 0 ? formatRupiah(d.daySales).replace('Rp ', '') : '0'}
                      </div>
                      <div
                        style="width:100%;max-width:44px;height:${pct}px;background:${isToday ? 'var(--color-blue)' : '#60A5FA'};border-radius:4px 4px 0 0;transition:height 150ms ease;"
                        title="${escapeHtml(d.dayLabel)}: ${formatRupiah(d.daySales)}"
                      ></div>
                      <div style="font-size:11.5px;color:${isToday ? 'var(--color-blue)' : 'var(--color-text-secondary)'};font-weight:${isToday ? '600' : '400'};text-align:center;">
                        ${escapeHtml(d.dayLabel)}
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>

        <div class="report-grid-2">
          <!-- Tabel Produk Terlaris -->
          <div class="page-section">
            <div class="section-header">
              <h2 class="section-title">Produk Terlaris</h2>
            </div>
            <div class="table-wrap">
              ${
                topProducts.length === 0
                  ? `<div class="empty-state"><div class="empty-state-desc">Belum ada penjualan tercatat.</div></div>`
                  : `<table class="data-table">
                      <thead>
                        <tr>
                          <th>Produk</th>
                          <th class="text-right">Terjual</th>
                          <th class="text-right">Omzet</th>
                          <th class="text-right">Laba</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${topProducts
                          .map(
                            (p) => `
                            <tr>
                              <td class="font-medium">${escapeHtml(p.name)}</td>
                              <td class="text-right tabular-nums">${p.qty}</td>
                              <td class="text-right tabular-nums">${formatRupiah(p.revenue)}</td>
                              <td class="text-right tabular-nums text-green">${formatRupiah(p.profit)}</td>
                            </tr>
                          `
                          )
                          .join('')}
                      </tbody>
                    </table>`
              }
            </div>
          </div>

          <!-- Peringatan Stok Menipis & Ringkasan Open PO -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="page-section">
              <div class="section-header">
                <h2 class="section-title">Peringatan Stok Menipis (${lowStock.length})</h2>
                <button type="button" class="btn btn-sm" id="laporan-goto-stok">Kelola Stok</button>
              </div>
              <div class="table-wrap">
                ${
                  lowStock.length === 0
                    ? `<div class="empty-state" style="padding:24px;"><div class="empty-state-desc">Semua stok produk dalam kondisi aman.</div></div>`
                    : `<table class="data-table">
                        <thead>
                          <tr>
                            <th>Produk</th>
                            <th class="text-right">Sisa</th>
                            <th class="text-right">Min</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${lowStock
                            .map(
                              (p) => `
                              <tr>
                                <td class="font-medium">${escapeHtml(p.name)}</td>
                                <td class="text-right tabular-nums font-semibold">${p.stock} ${escapeHtml(p.unit)}</td>
                                <td class="text-right tabular-nums text-secondary">${p.minStock}</td>
                                <td><span class="badge ${p.stock <= 0 ? 'badge-red' : 'badge-amber'}">${p.stock <= 0 ? 'Habis' : 'Menipis'}</span></td>
                              </tr>
                            `
                            )
                            .join('')}
                        </tbody>
                      </table>`
                }
              </div>
            </div>

            <div class="page-section">
              <div class="section-header">
                <h2 class="section-title">Ringkasan Open PO Aktif (${activePOs.length})</h2>
                <button type="button" class="btn btn-sm" id="laporan-goto-po">Lihat PO</button>
              </div>
              <div style="padding:14px 16px;display:grid;grid-template-columns:repeat(2,1fr);gap:12px;border-bottom:1px solid var(--color-border);">
                <div>
                  <div class="label-upper">Total DP Terkumpul</div>
                  <div class="tabular-nums font-bold text-green" style="font-size:18px;margin-top:2px;">${formatRupiah(poDpTotal)}</div>
                </div>
                <div>
                  <div class="label-upper">Sisa Pelunasan</div>
                  <div class="tabular-nums font-bold text-blue" style="font-size:18px;margin-top:2px;">${formatRupiah(poRemTotal)}</div>
                </div>
              </div>
              <div class="table-wrap">
                ${
                  activePOs.length === 0
                    ? `<div class="empty-state" style="padding:20px;"><div class="empty-state-desc">Tidak ada sesi Open PO aktif.</div></div>`
                    : `<table class="data-table">
                        <thead>
                          <tr>
                            <th>Produk PO</th>
                            <th class="text-right">Terisi</th>
                            <th class="text-right">DP Masuk</th>
                            <th class="text-right">Sisa</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${activePOs
                            .map((po) => {
                              const orders = po.orders || [];
                              const qty = orders.reduce((s, o) => s + o.qty, 0);
                              const dp = orders.reduce((s, o) => s + o.dpPaid, 0);
                              const rem = orders.reduce((s, o) => s + o.remaining, 0);
                              return `
                                <tr>
                                  <td class="font-medium">${escapeHtml(po.title)}</td>
                                  <td class="text-right tabular-nums">${qty}/${po.quota}</td>
                                  <td class="text-right tabular-nums text-green">${formatRupiah(dp)}</td>
                                  <td class="text-right tabular-nums">${formatRupiah(rem)}</td>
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
        </div>
      </div>
    `;

    container.querySelector('#laporan-goto-stok').addEventListener('click', () => window.KasirApp.navigate('stok'));
    container.querySelector('#laporan-goto-po').addEventListener('click', () => window.KasirApp.navigate('openpo'));
  }

  return { render };
})();
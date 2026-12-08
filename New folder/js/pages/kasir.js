
window.KasirPages = window.KasirPages || {};

window.KasirPages.kasir = (() => {
  const { formatRupiah, formatDateTime, escapeHtml, toast } = window.KasirUtils;
  const Icons = window.KasirIcons;

  function render(container) {
    const store = window.KasirStore;
    const state = store.getState();
    const ui = store.getUI();

    const categories = ['Semua', ...Array.from(new Set(state.products.map((p) => p.category)))];
    const query = (ui.kasirSearch || '').trim().toLowerCase();

    const filtered = state.products.filter((p) => {
      const matchCat = ui.kasirCategory === 'Semua' || p.category === ui.kasirCategory;
      const matchQuery =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.code.toLowerCase().includes(query);
      return matchCat && matchQuery;
    });

    const lowStockList = store.getLowStockProducts();
    const totals = store.computeCartTotals();
    const totalItems = ui.cart.reduce((s, c) => s + c.qty, 0);

    container.innerHTML = `
      <div class="pos-layout">
        <!-- Left Column (65%): Search, Category Tabs, Product Grid -->
        <section class="pos-left" aria-label="Daftar produk">
          <div class="pos-controls">
            <div class="pos-search-row">
              <div class="input-with-icon">
                <span class="input-icon">${Icons.search(16)}</span>
                <input
                  id="kasir-search-input"
                  class="input"
                  type="text"
                  placeholder="Cari nama produk atau scan / ketik kode barcode..."
                  value="${escapeHtml(ui.kasirSearch)}"
                  autocomplete="off"
                />
                <span class="input-kbd">F2</span>
              </div>
            </div>
            <div class="tabs-bar" role="tablist" aria-label="Kategori produk">
              ${categories
                .map(
                  (cat) => `
                  <button
                    type="button"
                    class="tab-btn ${ui.kasirCategory === cat ? 'active' : ''}"
                    data-cat="${escapeHtml(cat)}"
                    role="tab"
                    aria-selected="${ui.kasirCategory === cat ? 'true' : 'false'}"
                  >${escapeHtml(cat)}</button>
                `
                )
                .join('')}
            </div>
          </div>

          ${
            lowStockList.length > 0
              ? `<div class="pos-low-stock-strip">
                  <span>${Icons.alert(14)} <strong>${lowStockList.length} produk</strong> berada di bawah stok minimum.</span>
                  <button type="button" class="btn btn-sm" id="pos-goto-stok-btn">Lihat Stok</button>
                </div>`
              : ''
          }

          <div class="pos-grid-scroll">
            ${
              filtered.length === 0
                ? `<div class="empty-state">
                    <div class="empty-state-icon">${Icons.search(18)}</div>
                    <div class="empty-state-title">Produk tidak ditemukan</div>
                    <div class="empty-state-desc">Coba kata kunci lain atau ubah filter kategori.</div>
                  </div>`
                : `<div class="pos-grid">
                    ${filtered
                      .map((p) => {
                        const outOfStock = p.stock <= 0;
                        const isLow = p.stock > 0 && p.stock <= p.minStock;
                        const inCartItem = ui.cart.find((c) => c.productId === p.id && !c.isPoSettlement);
                        return `
                          <button
                            type="button"
                            class="pos-product-card ${outOfStock ? 'out-of-stock' : ''} ${inCartItem ? 'in-cart' : ''}"
                            data-product-id="${escapeHtml(p.id)}"
                            ${outOfStock ? 'disabled' : ''}
                            title="${outOfStock ? 'Stok habis' : 'Klik untuk tambah ke keranjang'}"
                          >
                            <div class="pos-product-thumb">
                              ${Icons.productThumb(p)}
                              ${inCartItem ? `<span class="pos-cart-qty-pill">${inCartItem.qty}</span>` : ''}
                            </div>
                            <div class="pos-product-name">${escapeHtml(p.name)}</div>
                            <div class="pos-product-meta">
                              <span class="pos-product-price">${formatRupiah(p.sellPrice)}</span>
                              <span class="pos-product-stock ${outOfStock ? 'empty' : isLow ? 'low' : ''}">
                                ${outOfStock ? 'Habis' : `${p.stock} ${escapeHtml(p.unit)}`}
                              </span>
                            </div>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        </section>

        <!-- Mobile Pull-Up Bar -->
        <div id="mobile-cart-bar" class="mobile-cart-bar" role="button" tabindex="0" aria-label="Buka keranjang belanja">
          <div>
            <div style="font-size:12px;color:rgba(255,255,255,0.68);">Keranjang (${totalItems} item)</div>
            <div class="tabular-nums" style="font-size:16px;font-weight:700;">${formatRupiah(totals.total)}</div>
          </div>
          <span class="btn btn-pay btn-sm">Lihat &amp; Bayar</span>
        </div>

        <!-- Right Column (35%): Cart & Checkout -->
        <aside id="pos-cart-panel" class="pos-right ${ui.mobileCartOpen ? 'mobile-open' : ''}" aria-label="Keranjang transaksi">
          <div id="mobile-cart-handle" class="mobile-cart-sheet-handle" title="Tutup keranjang">
            <div class="mobile-cart-sheet-pill"></div>
          </div>

          <div class="pos-cart-header">
            <div class="pos-cart-title">
              ${Icons.cart(17)}
              <span>Keranjang</span>
              <span class="badge badge-neutral tabular-nums">${totalItems}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              ${
                ui.cart.length > 0
                  ? `<button type="button" class="btn btn-sm btn-ghost text-red" id="clear-cart-btn">Kosongkan</button>`
                  : ''
              }
              <button type="button" class="icon-btn mobile-only-close ${ui.mobileCartOpen ? '' : 'hidden'}" id="close-mobile-cart-btn" aria-label="Tutup keranjang">${Icons.x(17)}</button>
            </div>
          </div>

          ${
            ui.cartContext
              ? `<div class="pos-context-banner">
                  <span>${escapeHtml(ui.cartContext.label)}</span>
                  <button type="button" class="icon-btn" id="clear-context-btn" title="Hapus referensi">${Icons.x(14)}</button>
                </div>`
              : ''
          }

          <div class="pos-cart-items">
            ${
              ui.cart.length === 0
                ? `<div class="empty-state" style="padding:56px 16px;">
                    <div class="empty-state-icon">${Icons.cart(18)}</div>
                    <div class="empty-state-desc">Keranjang masih kosong. Pilih produk di sebelah kiri.</div>
                  </div>`
                : ui.cart
                    .map(
                      (item, idx) => `
                    <div class="cart-item-row">
                      <div class="cart-item-info">
                        <div class="cart-item-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
                        <div class="cart-item-unit">${formatRupiah(item.sellPrice)} ${item.isPoSettlement ? '(Pelunasan PO)' : `x ${item.qty}`}</div>
                      </div>
                      ${
                        item.isPoSettlement
                          ? `<span class="badge badge-blue">PO</span>`
                          : `<div class="qty-stepper">
                              <button type="button" data-qty-idx="${idx}" data-delta="-1" aria-label="Kurangi jumlah">${Icons.minus(13)}</button>
                              <span>${item.qty}</span>
                              <button type="button" data-qty-idx="${idx}" data-delta="1" aria-label="Tambah jumlah">${Icons.plus(13)}</button>
                            </div>`
                      }
                      <div class="cart-item-subtotal">${formatRupiah(item.sellPrice * item.qty)}</div>
                      <button type="button" class="icon-btn text-red" data-remove-idx="${idx}" aria-label="Hapus item">${Icons.trash(14)}</button>
                    </div>
                  `
                    )
                    .join('')
            }
          </div>

          <div class="pos-cart-summary">
            <div class="summary-line">
              <span>Subtotal</span>
              <span class="tabular-nums font-medium" style="color:var(--color-text);">${formatRupiah(totals.subtotal)}</span>
            </div>

            <div class="summary-line">
              <span>Diskon</span>
              <div class="summary-line-control">
                <div class="discount-toggle">
                  <button type="button" id="disc-type-rp" class="${ui.cartDiscountType === 'nominal' ? 'active' : ''}">Rp</button>
                  <button type="button" id="disc-type-pct" class="${ui.cartDiscountType === 'percent' ? 'active' : ''}">%</button>
                </div>
                <input
                  id="cart-discount-input"
                  class="summary-input-mini"
                  type="number"
                  min="0"
                  value="${ui.cartDiscountInput || ''}"
                  placeholder="0"
                  aria-label="Nilai diskon"
                />
              </div>
            </div>

            ${
              totals.discountAmount > 0
                ? `<div class="summary-line">
                    <span>Potongan Diskon</span>
                    <span class="tabular-nums text-red">-${formatRupiah(totals.discountAmount)}</span>
                  </div>`
                : ''
            }

            <div class="summary-line">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" id="cart-tax-toggle" ${ui.cartTaxEnabled ? 'checked' : ''} />
                <span>Pajak (${totals.taxRate}%)</span>
              </label>
              <span class="tabular-nums">${formatRupiah(totals.taxAmount)}</span>
            </div>

            <div class="summary-total-row">
              <span class="label-upper">Total Bayar</span>
              <span class="summary-total-amount">${formatRupiah(totals.total)}</span>
            </div>

            <button
              type="button"
              id="kasir-pay-btn"
              class="btn btn-pay pay-btn-full"
              ${ui.cart.length === 0 ? 'disabled' : ''}
            >
              <span>Bayar</span>
              <span class="pay-kbd-hint">F9</span>
            </button>
          </div>
        </aside>
      </div>
    `;

    bindEvents(container);
  }

  function bindEvents(container) {
    const store = window.KasirStore;
    const ui = store.getUI();

    const searchInput = container.querySelector('#kasir-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        ui.kasirSearch = e.target.value;
        // Preserve cursor focus after re-render
        const caret = e.target.selectionStart;
        render(container);
        const nextInput = container.querySelector('#kasir-search-input');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(caret, caret);
        }
      });

      // Barcode scan / Enter quick add
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = searchInput.value.trim();
          if (!val) return;
          const exact = store.getProductByCode(val);
          if (exact) {
            if (exact.stock <= 0) {
              toast(`Stok ${exact.name} sedang habis`, 'error');
            } else {
              store.addToCart(exact.id, 1);
              ui.kasirSearch = '';
              toast(`${exact.name} ditambahkan`, 'success');
            }
            const nextInput = container.querySelector('#kasir-search-input');
            if (nextInput) nextInput.focus();
          } else {
            // If only 1 product matches search query, add it
            const state = store.getState();
            const q = val.toLowerCase();
            const matches = state.products.filter(
              (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
            );
            if (matches.length === 1 && matches[0].stock > 0) {
              store.addToCart(matches[0].id, 1);
              ui.kasirSearch = '';
              toast(`${matches[0].name} ditambahkan`, 'success');
            }
          }
        }
      });
    }

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.kasirCategory = btn.dataset.cat;
        render(container);
      });
    });

    const gotoStok = container.querySelector('#pos-goto-stok-btn');
    if (gotoStok) {
      gotoStok.addEventListener('click', () => window.KasirApp.navigate('stok'));
    }

    container.querySelectorAll('[data-product-id]').forEach((card) => {
      card.addEventListener('click', () => {
        store.addToCart(card.dataset.productId, 1);
      });
    });

    container.querySelectorAll('[data-qty-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.updateCartQty(Number(btn.dataset.qtyIdx), Number(btn.dataset.delta));
      });
    });

    container.querySelectorAll('[data-remove-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.removeCartItem(Number(btn.dataset.removeIdx));
      });
    });

    const clearBtn = container.querySelector('#clear-cart-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => store.clearCart());
    }

    const clearCtx = container.querySelector('#clear-context-btn');
    if (clearCtx) {
      clearCtx.addEventListener('click', () => {
        ui.cartContext = null;
        render(container);
      });
    }

    const discRp = container.querySelector('#disc-type-rp');
    const discPct = container.querySelector('#disc-type-pct');
    if (discRp) {
      discRp.addEventListener('click', () => {
        ui.cartDiscountType = 'nominal';
        render(container);
      });
    }
    if (discPct) {
      discPct.addEventListener('click', () => {
        ui.cartDiscountType = 'percent';
        render(container);
      });
    }

    const discInput = container.querySelector('#cart-discount-input');
    if (discInput) {
      discInput.addEventListener('input', (e) => {
        ui.cartDiscountInput = Math.max(0, Number(e.target.value) || 0);
        const caret = e.target.selectionStart;
        render(container);
        const nextDisc = container.querySelector('#cart-discount-input');
        if (nextDisc) {
          nextDisc.focus();
        }
      });
    }

    const taxToggle = container.querySelector('#cart-tax-toggle');
    if (taxToggle) {
      taxToggle.addEventListener('change', (e) => {
        ui.cartTaxEnabled = e.target.checked;
        render(container);
      });
    }

    const payBtn = container.querySelector('#kasir-pay-btn');
    if (payBtn) {
      payBtn.addEventListener('click', () => openPaymentModal());
    }

    // Mobile cart toggle
    const mobileBar = container.querySelector('#mobile-cart-bar');
    const mobileHandle = container.querySelector('#mobile-cart-handle');
    const mobileClose = container.querySelector('#close-mobile-cart-btn');
    if (mobileBar) {
      mobileBar.addEventListener('click', () => {
        ui.mobileCartOpen = true;
        render(container);
      });
    }
    if (mobileHandle) {
      mobileHandle.addEventListener('click', () => {
        ui.mobileCartOpen = false;
        render(container);
      });
    }
    if (mobileClose) {
      mobileClose.addEventListener('click', () => {
        ui.mobileCartOpen = false;
        render(container);
      });
    }
  }

  function openPaymentModal() {
    const store = window.KasirStore;
    const ui = store.getUI();
    if (ui.cart.length === 0) return;

    const totals = store.computeCartTotals();
    let selectedMethod = 'Tunai';
    let cashReceived = totals.total;

    function renderModalContent() {
      const change = selectedMethod === 'Tunai' ? cashReceived - totals.total : 0;
      const canConfirm = selectedMethod !== 'Tunai' || cashReceived >= totals.total;

      const bodyHtml = `
        <div class="payment-summary-box">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <span class="label-upper">Total Tagihan</span>
            <span class="tabular-nums" style="font-size:26px;font-weight:700;">${formatRupiah(totals.total)}</span>
          </div>
          <div style="font-size:12.5px;color:var(--color-text-secondary);margin-top:4px;">
            ${ui.cart.reduce((s, c) => s + c.qty, 0)} item${ui.cartContext ? ` · ${escapeHtml(ui.cartContext.customerName)}` : ''}
          </div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label class="form-label">Metode Pembayaran</label>
          <div class="payment-methods-grid">
            ${['Tunai', 'QRIS', 'Transfer', 'Kartu']
              .map(
                (m) => `
                <button type="button" class="method-option ${selectedMethod === m ? 'active' : ''}" data-pay-method="${m}">
                  ${m}
                </button>
              `
              )
              .join('')}
          </div>
        </div>

        ${
          selectedMethod === 'Tunai'
            ? `<div class="form-group" style="margin-bottom:14px;">
                <label class="form-label" for="cash-received-input">Uang Diterima (Rp)</label>
                <input id="cash-received-input" class="input tabular-nums" type="number" min="0" step="500" value="${cashReceived}" style="font-size:16px;font-weight:600;height:42px;" />
                <div class="quick-cash-row">
                  <button type="button" class="btn btn-sm" data-quick-cash="${totals.total}">Uang pas</button>
                  <button type="button" class="btn btn-sm tabular-nums" data-quick-cash="50000">50.000</button>
                  <button type="button" class="btn btn-sm tabular-nums" data-quick-cash="100000">100.000</button>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:${change >= 0 ? 'var(--color-green-soft)' : 'var(--color-red-soft)'};">
                <span class="font-medium">${change >= 0 ? 'Kembalian' : 'Kurang Bayar'}</span>
                <span class="tabular-nums font-bold" style="font-size:17px;color:${change >= 0 ? 'var(--color-green)' : 'var(--color-red)'};">
                  ${formatRupiah(Math.abs(change))}
                </span>
              </div>`
            : `<div style="padding:12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-bg);font-size:13px;color:var(--color-text-secondary);">
                Pembayaran non-tunai (${selectedMethod}) sebesar <strong style="color:var(--color-text);">${formatRupiah(totals.total)}</strong>. Pastikan dana sudah terkonfirmasi sebelum menyelesaikan transaksi.
              </div>`
        }

        ${
  selectedMethod === 'Tunai'
    ? `...kode Tunai yang sudah ada...`
    : ''
}
${
  selectedMethod === 'QRIS'
    ? `<div style="padding:12px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-bg);text-align:center;margin-bottom:14px;">
         <div class="form-hint" style="margin-bottom:8px;">
           Pembayaran non-tunai (QRIS) sebesar <strong class="tabular-nums">${formatRupiah(totals.total)}</strong>
         </div>
         <img src="images/qris.png" alt="QRIS Pembayaran" style="width:180px;height:180px;object-fit:contain;border:1px solid #E3E6EA;border-radius:8px;background:#fff;padding:6px;margin:0 auto;display:block;" />
         <div class="form-hint" style="margin-top:8px;">Pastikan dana sudah terkonfirmasi sebelum menyelesaikan transaksi.</div>
       </div>`
    : ''
}
      `;

      const footerHtml = `
        <button type="button" class="btn" id="cancel-pay-modal">Batal</button>
        <button type="button" class="btn btn-pay" id="confirm-pay-modal" ${canConfirm ? '' : 'disabled'}>
          ${Icons.check(16)} Selesaikan Pembayaran
        </button>
      `;

      window.KasirApp.openModal('Pembayaran', bodyHtml, footerHtml);

      const modalRoot = document.getElementById('modal-dialog');
      modalRoot.querySelectorAll('[data-pay-method]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedMethod = btn.dataset.payMethod;
          if (selectedMethod !== 'Tunai') cashReceived = totals.total;
          renderModalContent();
        });
      });

      const cashInput = modalRoot.querySelector('#cash-received-input');
      if (cashInput) {
        cashInput.focus();
        cashInput.select();
        cashInput.addEventListener('input', (e) => {
          cashReceived = Math.max(0, Number(e.target.value) || 0);
          const changeEl = modalRoot.querySelector('.payment-summary-box + .form-group + div');
          const confirmBtn = modalRoot.querySelector('#confirm-pay-modal');
          const diff = cashReceived - totals.total;
          if (changeEl) {
            changeEl.style.background = diff >= 0 ? 'var(--color-green-soft)' : 'var(--color-red-soft)';
            changeEl.children[0].textContent = diff >= 0 ? 'Kembalian' : 'Kurang Bayar';
            changeEl.children[1].style.color = diff >= 0 ? 'var(--color-green)' : 'var(--color-red)';
            changeEl.children[1].textContent = formatRupiah(Math.abs(diff));
          }
          if (confirmBtn) confirmBtn.disabled = diff < 0;
        });
      }

      modalRoot.querySelectorAll('[data-quick-cash]').forEach((btn) => {
        btn.addEventListener('click', () => {
          cashReceived = Number(btn.dataset.quickCash) || totals.total;
          renderModalContent();
        });
      });

      modalRoot.querySelector('#cancel-pay-modal').addEventListener('click', () => {
        window.KasirApp.closeModal();
      });

      modalRoot.querySelector('#confirm-pay-modal').addEventListener('click', () => {
        const trx = store.completeCheckout({
          paymentMethod: selectedMethod,
          paidAmount: selectedMethod === 'Tunai' ? cashReceived : totals.total,
        });
        toast(`Transaksi ${trx.receiptNo} berhasil`, 'success');
        openReceiptModal(trx);
      });
    }

    renderModalContent();
  }

  function buildReceiptInnerHtml(trx, settings) {
    return `
      <div class="receipt-center">
        <div style="font-weight:700;font-size:13px;">${escapeHtml(settings.storeName)}</div>
        <div>${escapeHtml(settings.storeAddress)}</div>
        <div>Telp/WA: ${escapeHtml(settings.storePhone)} / ${escapeHtml(settings.storeWhatsapp)}</div>
      </div>
      <div class="receipt-divider"></div>
      <div class="receipt-row"><span>No</span><span>${escapeHtml(trx.receiptNo)}</span></div>
      <div class="receipt-row"><span>Waktu</span><span>${formatDateTime(trx.date)}</span></div>
      <div class="receipt-row"><span>Sumber</span><span>${escapeHtml(trx.source)}</span></div>
      <div class="receipt-row"><span>Metode</span><span>${escapeHtml(trx.paymentMethod)}</span></div>
      ${
        trx.customerName && trx.customerName !== 'Pelanggan Umum'
          ? `<div class="receipt-row"><span>Pelanggan</span><span>${escapeHtml(trx.customerName)}</span></div>`
          : ''
      }
      <div class="receipt-divider"></div>
      ${trx.items
        .map(
          (item) => `
          <div style="margin-bottom:4px;">
            <div>${escapeHtml(item.name)}</div>
            <div class="receipt-row">
              <span>${item.qty} x ${formatRupiah(item.sellPrice)}</span>
              <span>${formatRupiah(item.qty * item.sellPrice)}</span>
            </div>
          </div>
        `
        )
        .join('')}
      <div class="receipt-divider"></div>
      <div class="receipt-row"><span>Subtotal</span><span>${formatRupiah(trx.subtotal)}</span></div>
      ${
        trx.discountAmount > 0
          ? `<div class="receipt-row"><span>Diskon</span><span>-${formatRupiah(trx.discountAmount)}</span></div>`
          : ''
      }
      ${
        trx.taxAmount > 0
          ? `<div class="receipt-row"><span>Pajak (${trx.taxRate}%)</span><span>${formatRupiah(trx.taxAmount)}</span></div>`
          : ''
      }
      <div class="receipt-row" style="font-weight:700;font-size:13px;margin-top:3px;">
        <span>TOTAL</span>
        <span>${formatRupiah(trx.total)}</span>
      </div>
      <div class="receipt-row"><span>Bayar (${escapeHtml(trx.paymentMethod)})</span><span>${formatRupiah(trx.paidAmount)}</span></div>
      ${
        trx.changeAmount > 0
          ? `<div class="receipt-row"><span>Kembali</span><span>${formatRupiah(trx.changeAmount)}</span></div>`
          : ''
      }
      <div class="receipt-divider"></div>
      <div class="receipt-center" style="font-size:11px;">${escapeHtml(settings.receiptFooter)}</div>
    `;
  }

  function openReceiptModal(trx) {
    const settings = window.KasirStore.getState().settings;
    let paperWidth = settings.receiptWidth || '58';

    function renderReceiptModal() {
      const inner = buildReceiptInnerHtml(trx, settings);
      const bodyHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <span class="badge badge-green">${Icons.check(13)} Pembayaran Berhasil</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="form-hint">Lebar struk:</span>
            <button type="button" class="btn btn-sm ${paperWidth === '58' ? 'btn-primary' : ''}" data-paper="58">58mm</button>
            <button type="button" class="btn btn-sm ${paperWidth === '80' ? 'btn-primary' : ''}" data-paper="80">80mm</button>
          </div>
        </div>
        <div class="receipt-paper-wrap">
          <div class="receipt-paper ${paperWidth === '80' ? 'width-80' : ''}">
            ${inner}
          </div>
        </div>
      `;
      const footerHtml = `
        <button type="button" class="btn" id="close-receipt-btn">Selesai</button>
        <button type="button" class="btn btn-primary" id="print-receipt-btn">${Icons.printer(15)} Cetak Struk</button>
      `;

      window.KasirApp.openModal(`Struk ${trx.receiptNo}`, bodyHtml, footerHtml);

      const modalRoot = document.getElementById('modal-dialog');
      modalRoot.querySelectorAll('[data-paper]').forEach((btn) => {
        btn.addEventListener('click', () => {
          paperWidth = btn.dataset.paper;
          renderReceiptModal();
        });
      });
      modalRoot.querySelector('#close-receipt-btn').addEventListener('click', () => {
        window.KasirApp.closeModal();
      });
      modalRoot.querySelector('#print-receipt-btn').addEventListener('click', () => {
        printReceipt(trx, paperWidth);
      });
    }

    renderReceiptModal();
  }

  function printReceipt(trx, paperWidth = '58') {
    const settings = window.KasirStore.getState().settings;
    const root = document.getElementById('print-receipt-root');
    if (!root) return;
    root.innerHTML = `<div class="print-receipt-sheet paper-${paperWidth}">${buildReceiptInnerHtml(trx, settings)}</div>`;
    window.print();
  }

  return { render, openPaymentModal, openReceiptModal, printReceipt };
})();
// Public Customer Catalog View (Katalog Pelanggan)
window.KasirPages = window.KasirPages || {};

window.KasirPages.katalog = (() => {
  const { formatRupiah, formatDate, escapeHtml, sanitizePhoneForWa, toast } = window.KasirUtils;
  const Icons = window.KasirIcons;

  let activeCat = 'Semua';

  function render(container) {
    const store = window.KasirStore;
    const state = store.getState();
    const ui = store.getUI();
    const settings = state.settings;

    const categories = ['Semua', ...Array.from(new Set(state.products.map((p) => p.category)))];
    const products = state.products.filter((p) => activeCat === 'Semua' || p.category === activeCat);
    const activePOs = state.openPOs.filter((po) => po.status === 'Dibuka');

    const cartTotal = ui.katalogCart.reduce((s, c) => s + c.price * c.qty, 0);
    const cartCount = ui.katalogCart.reduce((s, c) => s + c.qty, 0);

    container.innerHTML = `
      <header class="katalog-header">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="images/logo.png" alt="Logo toko" class="brand-logo" />
          <div>
            <div class="font-semibold" style="font-size:15px;">${escapeHtml(settings.storeName)}</div>
            <div class="form-hint">${escapeHtml(settings.storeAddress)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-sm" id="katalog-back-admin">
          ${store.isStaff() ? `${Icons.arrowLeft(14)} Kembali ke Kasir` : 'Login Admin'}
        </button>
      </header>

      <main class="katalog-main">
        ${
          activePOs.length > 0
            ? `<section style="margin-bottom:24px;">
                <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:10px;">
                  <h2 style="margin:0;font-size:16px;font-weight:600;">Open PO Sedang Dibuka</h2>
                  <span class="form-hint">Pesan sebelum kuota penuh atau batas waktu berakhir</span>
                </div>
                <div class="katalog-grid">
                  ${activePOs
                    .map((po) => {
                      const ordered = (po.orders || []).reduce((s, o) => s + o.qty, 0);
                      return `
                        <div class="katalog-card">
                          <div style="height:88px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-bg);display:flex;align-items:center;justify-content:center;overflow:hidden;">
                            ${Icons.productThumb({ name: po.title, category: po.category, accent: po.accent, image: po.image })}
                          </div>
                          <div>
                            <span class="badge badge-blue" style="margin-bottom:4px;">Open PO · Tutup ${formatDate(po.closeDate)}</span>
                            <div class="font-semibold" style="line-height:1.3;">${escapeHtml(po.title)}</div>
                            <div class="form-hint" style="margin-top:2px;">Sisa kuota: ${Math.max(0, po.quota - ordered)} ${escapeHtml(po.unit)}</div>
                          </div>
                          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:6px;">
                            <span class="tabular-nums font-bold">${formatRupiah(po.price)}</span>
                            <button type="button" class="btn btn-sm btn-primary" data-katalog-add-po="${escapeHtml(po.id)}">Ikut PO</button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              </section>`
            : ''
        }

        <section>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
            <h2 style="margin:0;font-size:16px;font-weight:600;">Katalog Produk</h2>
            <div class="tabs-bar" style="border-bottom:none;">
              ${categories
                .map(
                  (c) =>
                    `<button type="button" class="tab-btn ${activeCat === c ? 'active' : ''}" data-kat-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="katalog-grid">
            ${products
              .map((p) => {
                const out = p.stock <= 0;
                return `
                  <div class="katalog-card" style="${out ? 'opacity:0.55;' : ''}">
                    <div style="height:88px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-bg);display:flex;align-items:center;justify-content:center;overflow:hidden;">
                      ${Icons.productThumb(p)}
                    </div>
                    <div class="font-semibold" style="line-height:1.3;">${escapeHtml(p.name)}</div>
                    <div class="form-hint tabular-nums">${out ? 'Stok habis' : `Tersedia: ${p.stock} ${escapeHtml(p.unit)}`}</div>
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:6px;">
                      <span class="tabular-nums font-bold">${formatRupiah(p.sellPrice)}</span>
                      <button type="button" class="btn btn-sm" data-kat-add-prod="${escapeHtml(p.id)}" ${out ? 'disabled' : ''}>
                        ${Icons.plus(13)} Pilih
                      </button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      </main>

      <footer class="katalog-sticky-bar">
        <div>
          <div class="form-hint">Daftar Pesanan Anda (${cartCount} item)</div>
          <div class="tabular-nums font-bold" style="font-size:17px;">${formatRupiah(cartTotal)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${
            cartCount > 0
              ? `<button type="button" class="btn btn-sm btn-ghost text-red" id="kat-clear-btn">Kosongkan</button>`
              : ''
          }
          <button type="button" class="btn btn-primary" id="kat-order-chat-btn">${Icons.chat(15)} Pesan via Chat</button>
          <button type="button" class="btn btn-pay" id="kat-order-wa-btn">${Icons.externalLink(15)} Pesan via WhatsApp</button>
        </div>
      </footer>
    `;

    bindEvents(container);
  }

  function bindEvents(container) {
    const store = window.KasirStore;
    const ui = store.getUI();

    container.querySelector('#katalog-back-admin').addEventListener('click', () => {
      if (store.isStaff()) {
        window.KasirApp.toggleCatalogView(false);
      } else {
        openLoginModal();
      }
    });

    container.querySelectorAll('[data-kat-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.katCat;
        render(container);
      });
    });

    container.querySelectorAll('[data-kat-add-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = store.getProductById(btn.dataset.katAddProd);
        if (!prod || prod.stock <= 0) return;
        const existing = ui.katalogCart.find((c) => c.type === 'product' && c.refId === prod.id);
        if (existing) {
          existing.qty = Math.min(prod.stock, existing.qty + 1);
        } else {
          ui.katalogCart.push({ type: 'product', refId: prod.id, name: prod.name, price: prod.sellPrice, qty: 1, unit: prod.unit });
        }
        render(container);
        toast(`${prod.name} ditambahkan ke daftar pesanan`, 'success');
      });
    });

    container.querySelectorAll('[data-katalog-add-po]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const po = store.getState().openPOs.find((p) => p.id === btn.dataset.katalogAddPo);
        if (!po) return;
        const existing = ui.katalogCart.find((c) => c.type === 'po' && c.refId === po.id);
        if (existing) {
          existing.qty += 1;
        } else {
          ui.katalogCart.push({ type: 'po', refId: po.id, name: `[PO] ${po.title}`, price: po.price, qty: 1, unit: po.unit });
        }
        render(container);
        toast(`${po.title} ditambahkan`, 'success');
      });
    });

    const clearBtn = container.querySelector('#kat-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        ui.katalogCart = [];
        render(container);
      });
    }

    container.querySelector('#kat-order-chat-btn').addEventListener('click', () => {
      openSubmitOrderModal('chat');
    });

    container.querySelector('#kat-order-wa-btn').addEventListener('click', () => {
      openSubmitOrderModal('whatsapp');
    });
  }

  function openSubmitOrderModal(channel) {
    const store = window.KasirStore;
    const ui = store.getUI();
    const settings = store.getState().settings;

    if (ui.katalogCart.length === 0) {
      toast('Pilih minimal 1 produk atau PO terlebih dahulu', 'info');
      return;
    }

    const total = ui.katalogCart.reduce((s, c) => s + c.price * c.qty, 0);
    const bodyHtml = `
      <form id="kat-submit-form" style="display:flex;flex-direction:column;gap:12px;">
        <div style="padding:10px 12px;background:var(--color-bg);border:1px solid var(--color-border);border-radius:var(--radius-md);font-size:12.5px;">
          ${ui.katalogCart
            .map((c) => `<div style="display:flex;justify-content:space-between;"><span>${escapeHtml(c.name)} x${c.qty}</span><span class="tabular-nums">${formatRupiah(c.price * c.qty)}</span></div>`)
            .join('')}
          <div style="display:flex;justify-content:space-between;margin-top:6px;padding-top:6px;border-top:1px solid var(--color-border);font-weight:700;">
            <span>Estimasi Total</span>
            <span class="tabular-nums">${formatRupiah(total)}</span>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="kat-cust-name">Nama Lengkap</label>
          <input id="kat-cust-name" class="input" type="text" required placeholder="Nama Anda" />
        </div>
        <div class="form-group">
          <label class="form-label" for="kat-cust-phone">Nomor WhatsApp</label>
          <input id="kat-cust-phone" class="input tabular-nums" type="text" required placeholder="0812..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="kat-cust-addr">Alamat / Catatan Pengambilan</label>
          <input id="kat-cust-addr" class="input" type="text" placeholder="Ambil di toko atau alamat antar" />
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="btn" id="kat-mod-cancel">Batal</button>
      <button type="button" class="btn ${channel === 'whatsapp' ? 'btn-pay' : 'btn-primary'}" id="kat-mod-submit">
        ${channel === 'whatsapp' ? 'Buka WhatsApp Sekarang' : 'Kirim ke Chat Toko'}
      </button>
    `;

    window.KasirApp.openModal(
      channel === 'whatsapp' ? 'Pesan via WhatsApp' : 'Pesan via Chat Toko',
      bodyHtml,
      footerHtml
    );

    const modal = document.getElementById('modal-dialog');
    modal.querySelector('#kat-mod-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#kat-mod-submit').addEventListener('click', () => {
      const form = modal.querySelector('#kat-submit-form');
      if (!form.reportValidity()) return;

      const customerName = modal.querySelector('#kat-cust-name').value.trim();
      const phone = modal.querySelector('#kat-cust-phone').value.trim();
      const address = modal.querySelector('#kat-cust-addr').value.trim();

      if (channel === 'whatsapp') {
        const waStore = sanitizePhoneForWa(settings.storeWhatsapp);
        const lines = [
          `Halo ${settings.storeName}, saya *${customerName}* (${phone}) ingin memesan:`,
          ...ui.katalogCart.map((c) => `- ${c.name} x${c.qty} = ${formatRupiah(c.price * c.qty)}`),
          `Total: *${formatRupiah(total)}*`,
          address ? `Catatan/Alamat: ${address}` : '',
        ].filter(Boolean);
        const url = `https://wa.me/${waStore}?text=${encodeURIComponent(lines.join('\n'))}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        window.KasirApp.closeModal();
        toast('Mengarahkan ke WhatsApp toko', 'success');
       } else {
        const itemsCopy = [...ui.katalogCart];
        store.submitCatalogOrderViaChat({ customerName, phone, address, items: itemsCopy });
        window.KasirApp.openModal(
          'Pesanan Terkirim',
          `<div style="display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:1.5;">
             <p style="margin:0;">Terima kasih, <strong>${escapeHtml(customerName)}</strong>. Pesanan Anda sudah kami terima.</p>
             <p style="margin:0;color:#5B6470;">Toko akan segera menghubungi Anda di nomor <strong>${escapeHtml(phone)}</strong> untuk konfirmasi pesanan dan pembayaran.</p>
             <div style="margin-top:8px;padding-top:12px;border-top:1px solid #E3E6EA;text-align:center;">
               <div style="font-weight:600;margin-bottom:4px;">Pembayaran via QRIS</div>
               <div class="tabular-nums" style="font-size:18px;font-weight:700;margin-bottom:8px;">${formatRupiah(total)}</div>
               <img src="images/qris.png" alt="QRIS toko" style="width:100%;max-width:240px;border:1px solid #E3E6EA;border-radius:6px;" />
               <p style="margin:8px 0 0;font-size:12.5px;color:#5B6470;">Setelah pesanan dikonfirmasi toko, scan kode di atas, masukkan nominal sesuai total, lalu kirim bukti pembayaran ke WhatsApp toko.</p>
             </div>
           </div>`,
          `<button type="button" class="btn btn-primary" id="kat-done-btn">Kembali ke Katalog</button>`
        );
        document.getElementById('kat-done-btn').addEventListener('click', () => window.KasirApp.closeModal());
      }
    });
  }

    function openLoginModal() {
    window.KasirApp.openModal(
      'Login Admin',
      `
      <form id="login-form" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label class="form-label" for="login-email">Email</label>
          <input id="login-email" class="input" type="email" required autocomplete="username" />
        </div>
        <div class="form-group">
          <label class="form-label" for="login-password">Password</label>
          <input id="login-password" class="input" type="password" required autocomplete="current-password" />
        </div>
        <div id="login-error" class="form-hint text-red" style="display:none;"></div>
      </form>
      `,
      `
      <button type="button" class="btn" id="login-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="login-submit">Masuk</button>
      `
    );

    const modal = document.getElementById('modal-dialog');
    const submit = async () => {
      const form = modal.querySelector('#login-form');
      if (!form.reportValidity()) return;
      const btn = modal.querySelector('#login-submit');
      const errEl = modal.querySelector('#login-error');
      btn.disabled = true;
      btn.textContent = 'Memproses...';
      errEl.style.display = 'none';
      try {
        await window.KasirStore.signIn(
          modal.querySelector('#login-email').value.trim(),
          modal.querySelector('#login-password').value
        );
        window.KasirApp.closeModal();
        window.KasirApp.toggleCatalogView(false);
        toast('Berhasil masuk', 'success');
      } catch (err) {
        errEl.textContent = 'Email atau password salah.';
        errEl.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Masuk';
      }
    };

    modal.querySelector('#login-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#login-submit').addEventListener('click', submit);
    modal.querySelector('#login-password').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
  }

  return { render };
})();

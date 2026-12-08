// Page 5: CHAT PESANAN (3-pane Order Chat + Product Cards + Order Draft -> Kasir / Open PO)
window.KasirPages = window.KasirPages || {};

window.KasirPages.chat = (() => {
  const { formatRupiah, formatTime, escapeHtml, initials, sanitizePhoneForWa, toast } = window.KasirUtils;
  const Icons = window.KasirIcons;

  let chatSearch = '';
  let mobileDraftOpen = false;

  const ORDER_STATUSES = [
    { label: 'Pesanan Diterima', message: 'Status Pesanan: Pesanan Diterima. Kami sedang memeriksa ketersediaan item Anda.' },
    { label: 'Menunggu Pembayaran', message: 'Status Pesanan: Menunggu Pembayaran. Silakan lakukan pembayaran melalui QRIS atau Transfer agar pesanan segera kami proses.' },
    { label: 'Diproses', message: 'Status Pesanan: Sedang Diproses. Barang pesanan Anda sedang kami kemas.' },
    { label: 'Siap Diambil/Dikirim', message: 'Status Pesanan: Siap Diambil / Dikirim. Silakan datang ke toko atau tunggu kurir kami.' },
  ];

  function render(container) {
    const store = window.KasirStore;
    const state = store.getState();
    const ui = store.getUI();

    const q = chatSearch.trim().toLowerCase();
    const filteredChats = state.chats.filter(
      (c) => !q || c.customerName.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );

    const activeChat = state.chats.find((c) => c.id === ui.activeChatId) || state.chats[0] || null;

    container.innerHTML = `
      <div class="chat-layout ${ui.mobileChatThreadOpen ? 'mobile-thread-active' : ''}">
        <!-- Left Pane: Conversations List -->
        <aside class="chat-list-pane" aria-label="Daftar percakapan">
          <div class="chat-list-header">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span class="label-upper">Percakapan (${state.chats.length})</span>
              <button type="button" class="btn btn-sm btn-primary" id="new-chat-btn">${Icons.plus(13)} Baru</button>
            </div>
            <div class="input-with-icon">
              <span class="input-icon">${Icons.search(14)}</span>
              <input id="chat-search-input" class="input input-sm" type="text" placeholder="Cari pelanggan..." value="${escapeHtml(chatSearch)}" />
            </div>
          </div>

          <div class="chat-list-items">
            ${
              filteredChats.length === 0
                ? `<div class="empty-state" style="padding:32px 14px;">
                    <div class="empty-state-desc">Tidak ada percakapan yang cocok.</div>
                  </div>`
                : filteredChats
                    .map((c) => {
                      const lastMsg = c.messages[c.messages.length - 1];
                      const snippet = lastMsg
                        ? lastMsg.type === 'product'
                          ? 'Mengirim kartu produk'
                          : lastMsg.text
                        : 'Belum ada pesan';
                      const isActive = activeChat && activeChat.id === c.id;
                      return `
                        <button type="button" class="chat-conv-item ${isActive ? 'active' : ''}" data-select-chat="${escapeHtml(c.id)}">
                          <div class="chat-avatar">${escapeHtml(initials(c.customerName))}</div>
                          <div class="chat-conv-meta">
                            <div class="chat-conv-top">
                              <span class="chat-conv-name">${escapeHtml(c.customerName)}</span>
                              <span class="chat-conv-time tabular-nums">${formatTime(c.lastMessageAt)}</span>
                            </div>
                            <div class="chat-conv-preview">
                              <span class="chat-conv-snippet">${escapeHtml(snippet)}</span>
                              ${c.unreadCount > 0 ? `<span class="chat-unread-pill tabular-nums">${c.unreadCount}</span>` : ''}
                            </div>
                          </div>
                        </button>
                      `;
                    })
                    .join('')
            }
          </div>
        </aside>

        <!-- Middle Pane: Chat Thread -->
        <section class="chat-thread-pane" aria-label="Isi percakapan">
          ${
            !activeChat
              ? `<div class="empty-state" style="margin:auto;">
                  <div class="empty-state-icon">${Icons.chat(18)}</div>
                  <div class="empty-state-title">Pilih percakapan</div>
                  <div class="empty-state-desc">Pilih pelanggan di sebelah kiri untuk membalas pesanan.</div>
                </div>`
              : renderThreadPane(activeChat, state)
          }
        </section>

        <!-- Right Pane: Customer Info & Order Draft -->
        ${activeChat ? renderDraftPane(activeChat, state) : ''}
      </div>
    `;

    bindEvents(container, activeChat);
    const msgScroll = container.querySelector('#chat-messages-scroll');
    if (msgScroll) {
      msgScroll.scrollTop = msgScroll.scrollHeight;
    }
  }

  function renderThreadPane(chat, state) {
    const quickReplies = state.settings.quickReplies || [];
    return `
      <div class="chat-thread-header">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <button type="button" class="icon-btn chat-back-btn" id="chat-mobile-back" aria-label="Kembali ke daftar">${Icons.arrowLeft(18)}</button>
          <div class="chat-avatar" style="width:32px;height:32px;font-size:12px;">${escapeHtml(initials(chat.customerName))}</div>
          <div style="min-width:0;">
            <div class="font-semibold" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(chat.customerName)}</div>
            <div class="form-hint tabular-nums">${escapeHtml(chat.phone)}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="simulate-cust-reply-btn" title="Simulasikan balasan pelanggan di mode demo">Simulasi Pesan Masuk</button>
          <button type="button" class="btn btn-sm btn-primary" id="mobile-toggle-draft-btn" style="display:none;">Draf (${chat.draftItems.length})</button>
        </div>
      </div>

      <div id="chat-messages-scroll" class="chat-messages-scroll">
        ${
          chat.messages.length === 0
            ? `<div class="empty-state" style="margin:auto;">
                <div class="empty-state-desc">Belum ada pesan. Mulai percakapan atau kirim kartu produk.</div>
              </div>`
            : chat.messages.map((m) => renderMessageBubble(m)).join('')
        }
      </div>

      <!-- Status Pesanan Otomatis + Template Balasan Cepat -->
      <div class="chat-quick-bar" aria-label="Template dan status cepat">
        <select id="chat-status-select" class="select input-sm" style="width:auto;min-width:165px;height:28px;font-size:12px;">
          <option value="">Kirim status pesanan...</option>
          ${ORDER_STATUSES.map((s, idx) => `<option value="${idx}">${escapeHtml(s.label)}</option>`).join('')}
        </select>
        ${quickReplies
          .map(
            (qr) =>
              `<button type="button" class="chip-btn" data-quick-reply="${escapeHtml(qr.id)}">${escapeHtml(qr.title)}</button>`
          )
          .join('')}
      </div>

      <div class="chat-composer">
        <button type="button" class="btn btn-sm" id="chat-send-product-btn" title="Kirim kartu produk ke chat" style="height:38px;">
          ${Icons.produk(15)} Produk
        </button>
        <textarea id="chat-composer-input" rows="1" placeholder="Tulis balasan untuk pelanggan... (Enter untuk kirim)"></textarea>
        <button type="button" class="btn btn-primary" id="chat-send-btn" style="height:38px;">
          ${Icons.send(15)} Kirim
        </button>
      </div>
    `;
  }

  function renderMessageBubble(m) {
    if (m.type === 'system' || m.sender === 'system') {
      return `
        <div class="msg-row system">
          <div class="msg-system-pill">${escapeHtml(m.text)} · ${formatTime(m.time)}</div>
        </div>
      `;
    }
    if (m.type === 'product') {
      const prod = window.KasirStore.getProductById(m.productId);
      if (!prod) {
        return `<div class="msg-row ${m.sender}"><div class="msg-bubble">Produk tidak lagi tersedia</div></div>`;
      }
      return `
        <div class="msg-row ${m.sender}">
          <div class="msg-product-card">
            <div style="height:86px;background:var(--color-bg);border-bottom:1px solid var(--color-border);display:flex;align-items:center;justify-content:center;overflow:hidden;">
              ${Icons.productThumb(prod)}
            </div>
            <div class="msg-product-card-body">
              <div class="font-semibold" style="font-size:13px;line-height:1.3;">${escapeHtml(prod.name)}</div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;">
                <span class="tabular-nums font-bold text-blue">${formatRupiah(prod.sellPrice)}</span>
                <span class="form-hint tabular-nums">Stok: ${prod.stock}</span>
              </div>
              <button type="button" class="btn btn-sm" style="width:100%;margin-top:8px;" data-draft-add="${escapeHtml(prod.id)}">
                + Tambah ke Draf Pesanan
              </button>
            </div>
          </div>
          <div class="msg-time">${formatTime(m.time)}</div>
        </div>
      `;
    }
    return `
      <div class="msg-row ${m.sender}">
        <div class="msg-bubble">${escapeHtml(m.text)}</div>
        <div class="msg-time">${formatTime(m.time)}</div>
      </div>
    `;
  }

  function renderDraftPane(chat, state) {
    const draftTotal = chat.draftItems.reduce((s, d) => s + d.price * d.qty, 0);
    const waPhone = sanitizePhoneForWa(chat.phone);

    return `
      <aside class="chat-draft-pane ${mobileDraftOpen ? 'mobile-open' : ''}" aria-label="Info pelanggan dan draf pesanan">
        <div class="chat-draft-section">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <span class="label-upper">Info Pelanggan</span>
            <button type="button" class="icon-btn ${mobileDraftOpen ? '' : 'hidden'}" id="close-mobile-draft">${Icons.x(16)}</button>
          </div>
          <div class="font-semibold">${escapeHtml(chat.customerName)}</div>
          <div class="form-hint tabular-nums" style="margin-top:2px;">WA: ${escapeHtml(chat.phone)}</div>
          ${chat.address ? `<div class="form-hint" style="margin-top:2px;">Alamat: ${escapeHtml(chat.address)}</div>` : ''}
          ${
            waPhone
              ? `<a class="btn btn-sm" style="margin-top:10px;width:100%;" href="https://wa.me/${waPhone}" target="_blank" rel="noopener noreferrer">${Icons.externalLink(13)} Buka di WhatsApp</a>`
              : ''
          }
        </div>

        <div class="chat-draft-section" style="flex:1;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="label-upper">Draf Pesanan (${chat.draftItems.length})</span>
            <button type="button" class="btn btn-sm" id="add-draft-item-btn">${Icons.plus(13)} Item</button>
          </div>

          ${
            chat.draftItems.length === 0
              ? `<div class="empty-state" style="padding:24px 8px;">
                  <div class="empty-state-desc">Belum ada item di draf. Klik "Buat Pesanan dari Chat" atau "+ Item" untuk menyusun pesanan.</div>
                </div>`
              : `<div style="display:flex;flex-direction:column;gap:8px;">
                  ${chat.draftItems
                    .map(
                      (item, idx) => `
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;border:1px solid var(--color-border);border-radius:var(--radius-sm);">
                        <div style="min-width:0;flex:1;">
                          <div class="font-medium" style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.name)}</div>
                          <div class="form-hint tabular-nums">${formatRupiah(item.price)}</div>
                        </div>
                        <div class="qty-stepper">
                          <button type="button" data-draft-qty="${idx}" data-delta="-1">${Icons.minus(12)}</button>
                          <span>${item.qty}</span>
                          <button type="button" data-draft-qty="${idx}" data-delta="1">${Icons.plus(12)}</button>
                        </div>
                      </div>
                    `
                    )
                    .join('')}
                </div>`
          }

          <div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--color-border);display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:baseline;">
              <span class="text-secondary">Estimasi Total</span>
              <span class="tabular-nums font-bold" style="font-size:16px;">${formatRupiah(draftTotal)}</span>
            </div>
            <button type="button" class="btn btn-primary" id="create-order-from-chat-btn" style="width:100%;">
              Buat Pesanan dari Chat
            </button>
            <button type="button" class="btn btn-pay" id="forward-kasir-btn" style="width:100%;" ${chat.draftItems.length === 0 ? 'disabled' : ''}>
              Teruskan ke Kasir ${Icons.arrowRight(14)}
            </button>
            <button type="button" class="btn" id="forward-po-btn" style="width:100%;">
              Masukkan ke Open PO
            </button>
          </div>
        </div>
      </aside>
    `;
  }

  function bindEvents(container, activeChat) {
    const store = window.KasirStore;
    const ui = store.getUI();

    const searchEl = container.querySelector('#chat-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        chatSearch = e.target.value;
        const pos = e.target.selectionStart;
        render(container);
        const next = container.querySelector('#chat-search-input');
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }

    container.querySelector('#new-chat-btn').addEventListener('click', () => openNewChatModal());

    container.querySelectorAll('[data-select-chat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.activeChatId = btn.dataset.selectChat;
        ui.mobileChatThreadOpen = true;
        store.markChatRead(ui.activeChatId);
        render(container);
      });
    });

    if (!activeChat) return;

    const backBtn = container.querySelector('#chat-mobile-back');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        ui.mobileChatThreadOpen = false;
        render(container);
      });
    }

    // Show mobile draft button on small screens
    const mobileDraftBtn = container.querySelector('#mobile-toggle-draft-btn');
    if (mobileDraftBtn && window.innerWidth <= 767) {
      mobileDraftBtn.style.display = 'inline-flex';
      mobileDraftBtn.addEventListener('click', () => {
        mobileDraftOpen = true;
        render(container);
      });
    }
    const closeDraftBtn = container.querySelector('#close-mobile-draft');
    if (closeDraftBtn) {
      closeDraftBtn.addEventListener('click', () => {
        mobileDraftOpen = false;
        render(container);
      });
    }

    const composer = container.querySelector('#chat-composer-input');
    const sendBtn = container.querySelector('#chat-send-btn');

    function sendText() {
      const txt = composer.value.trim();
      if (!txt) return;
      store.sendChatMessage(activeChat.id, { sender: 'admin', type: 'text', text: txt });
      composer.value = '';
    }

    if (sendBtn) sendBtn.addEventListener('click', sendText);
    if (composer) {
      composer.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendText();
        }
      });
    }

    // Quick reply chips
    container.querySelectorAll('[data-quick-reply]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const qr = store.getState().settings.quickReplies.find((q) => q.id === chip.dataset.quickReply);
        if (qr && composer) {
          composer.value = qr.text;
          composer.focus();
        }
      });
    });

    // Status pesanan cepat
    const statusSel = container.querySelector('#chat-status-select');
    if (statusSel) {
      statusSel.addEventListener('change', () => {
        const idx = statusSel.value;
        if (idx === '') return;
        const chosen = ORDER_STATUSES[Number(idx)];
        if (chosen) {
          store.sendChatMessage(activeChat.id, { sender: 'admin', type: 'text', text: chosen.message });
        }
        statusSel.value = '';
      });
    }

    // Send product card
    container.querySelector('#chat-send-product-btn').addEventListener('click', () => {
      openPickProductModal((productId) => {
        store.sendChatMessage(activeChat.id, { sender: 'admin', type: 'product', productId });
      }, 'Kirim Kartu Produk ke Chat');
    });

    // Add to draft from product card in chat
    container.querySelectorAll('[data-draft-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.addDraftItemToChat(activeChat.id, btn.dataset.draftAdd, 1);
        toast('Produk ditambahkan ke draf pesanan', 'success');
      });
    });

    // Simulate incoming customer message
    container.querySelector('#simulate-cust-reply-btn').addEventListener('click', () => {
      const replies = [
        'Baik Kak, tolong diproses ya. Saya bayar lewat QRIS.',
        'Tambahkan 2 Aqua Air Mineral 600ml lagi ya Kak.',
        'Oke Kak, saya ambil sekitar jam 4 sore nanti.',
      ];
      const msg = replies[Math.floor(Math.random() * replies.length)];
      store.sendChatMessage(activeChat.id, { sender: 'customer', type: 'text', text: msg });
      toast(`Pesan baru dari ${activeChat.customerName}`, 'info');
    });

    // Draft item controls
    container.querySelector('#add-draft-item-btn').addEventListener('click', () => {
      openPickProductModal((productId) => {
        store.addDraftItemToChat(activeChat.id, productId, 1);
      }, 'Tambah Produk ke Draf Pesanan');
    });

    container.querySelector('#create-order-from-chat-btn').addEventListener('click', () => {
      openCreateOrderFromChatModal(activeChat);
    });

    container.querySelectorAll('[data-draft-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.updateChatDraftQty(activeChat.id, Number(btn.dataset.draftQty), Number(btn.dataset.delta));
      });
    });

    container.querySelector('#forward-kasir-btn').addEventListener('click', () => {
      mobileDraftOpen = false;
      if (store.forwardChatDraftToKasir(activeChat.id)) {
        window.KasirApp.navigate('kasir');
        toast(`Pesanan ${activeChat.customerName} dimuat ke Kasir`, 'success');
      }
    });

    container.querySelector('#forward-po-btn').addEventListener('click', () => {
      openForwardPoModal(activeChat);
    });
  }

  function openNewChatModal() {
    const bodyHtml = `
      <form id="new-chat-form" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label class="form-label" for="nc-name">Nama Pelanggan</label>
          <input id="nc-name" class="input" type="text" required placeholder="Contoh: Pak Budi Santoso" />
        </div>
        <div class="form-group">
          <label class="form-label" for="nc-phone">Nomor WhatsApp</label>
          <input id="nc-phone" class="input tabular-nums" type="text" required placeholder="0812..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="nc-address">Alamat (Opsional)</label>
          <input id="nc-address" class="input" type="text" placeholder="Alamat pengiriman" />
        </div>
      </form>
    `;
    const footerHtml = `
      <button type="button" class="btn" id="nc-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="nc-save">Mulai Chat</button>
    `;
    window.KasirApp.openModal('Percakapan Baru', bodyHtml, footerHtml);
    const modal = document.getElementById('modal-dialog');
    modal.querySelector('#nc-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#nc-save').addEventListener('click', () => {
      const form = modal.querySelector('#new-chat-form');
      if (!form.reportValidity()) return;
      const chat = window.KasirStore.createOrOpenChat({
        customerName: modal.querySelector('#nc-name').value.trim(),
        phone: modal.querySelector('#nc-phone').value.trim(),
        address: modal.querySelector('#nc-address').value.trim(),
      });
      window.KasirStore.getUI().mobileChatThreadOpen = true;
      window.KasirApp.closeModal();
      window.KasirStore.notify();
      toast(`Chat dengan ${chat.customerName} dibuka`, 'success');
    });
  }

  function openPickProductModal(onPick, title) {
    const products = window.KasirStore.getState().products;
    let q = '';

    function renderPicker() {
      const list = products.filter(
        (p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || p.code.toLowerCase().includes(q.toLowerCase())
      );
      const bodyHtml = `
        <div class="input-with-icon" style="margin-bottom:10px;">
          <span class="input-icon">${Icons.search(15)}</span>
          <input id="pick-prod-search" class="input" type="text" placeholder="Cari produk..." value="${escapeHtml(q)}" />
        </div>
        <div style="max-height:320px;overflow-y:auto;border:1px solid var(--color-border);border-radius:var(--radius-md);">
          ${list
            .map(
              (p) => `
              <button type="button" data-pick-id="${escapeHtml(p.id)}" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border:none;border-bottom:1px solid var(--color-border);background:var(--color-surface);text-align:left;">
                <div>
                  <div class="font-medium">${escapeHtml(p.name)}</div>
                  <div class="form-hint tabular-nums">Stok: ${p.stock} ${escapeHtml(p.unit)}</div>
                </div>
                <span class="tabular-nums font-semibold">${formatRupiah(p.sellPrice)}</span>
              </button>
            `
            )
            .join('')}
        </div>
      `;
      window.KasirApp.openModal(title, bodyHtml, '');
      const modal = document.getElementById('modal-dialog');
      const searchInput = modal.querySelector('#pick-prod-search');
      searchInput.focus();
      searchInput.addEventListener('input', (e) => {
        q = e.target.value;
        renderPicker();
      });
      modal.querySelectorAll('[data-pick-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onPick(btn.dataset.pickId);
          window.KasirApp.closeModal();
        });
      });
    }

    renderPicker();
  }

  function openCreateOrderFromChatModal(chat) {
    const products = window.KasirStore.getState().products.filter((p) => p.stock > 0);
    const bodyHtml = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-hint">Tambahkan item yang dipesan <strong>${escapeHtml(chat.customerName)}</strong> ke draf pesanan, lalu teruskan ke Kasir atau Open PO.</div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="co-prod">Pilih Produk</label>
            <select id="co-prod" class="select">
              ${products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${formatRupiah(p.sellPrice)} · Stok ${p.stock})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="co-qty">Jumlah</label>
            <input id="co-qty" class="input tabular-nums" type="number" min="1" value="1" />
          </div>
        </div>
      </div>
    `;
    const footerHtml = `
      <button type="button" class="btn" id="co-cancel">Tutup</button>
      <button type="button" class="btn btn-primary" id="co-add">Tambah ke Draf</button>
      <button type="button" class="btn btn-pay" id="co-add-and-kasir">Tambah &amp; Buka Kasir</button>
    `;
    window.KasirApp.openModal('Buat Pesanan dari Chat', bodyHtml, footerHtml);
    const modal = document.getElementById('modal-dialog');
    modal.querySelector('#co-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#co-add').addEventListener('click', () => {
      const pid = modal.querySelector('#co-prod').value;
      const qty = Math.max(1, Number(modal.querySelector('#co-qty').value) || 1);
      window.KasirStore.addDraftItemToChat(chat.id, pid, qty);
      window.KasirApp.closeModal();
      toast('Item dimasukkan ke draf pesanan', 'success');
    });
    modal.querySelector('#co-add-and-kasir').addEventListener('click', () => {
      const pid = modal.querySelector('#co-prod').value;
      const qty = Math.max(1, Number(modal.querySelector('#co-qty').value) || 1);
      window.KasirStore.addDraftItemToChat(chat.id, pid, qty);
      window.KasirApp.closeModal();
      if (window.KasirStore.forwardChatDraftToKasir(chat.id)) {
        window.KasirApp.navigate('kasir');
      }
    });
  }

  function openForwardPoModal(chat) {
    const openPOs = window.KasirStore.getState().openPOs.filter((po) => po.status === 'Dibuka');
    if (openPOs.length === 0) {
      toast('Tidak ada sesi Open PO yang sedang dibuka', 'info');
      return;
    }
    const bodyHtml = `
      <div class="form-group">
        <label class="form-label" for="fpo-select">Pilih Sesi Open PO Aktif</label>
        <select id="fpo-select" class="select">
          ${openPOs
            .map((po) => {
              const filled = (po.orders || []).reduce((s, o) => s + o.qty, 0);
              return `<option value="${escapeHtml(po.id)}">${escapeHtml(po.title)} (${filled}/${po.quota} terisi · ${formatRupiah(po.price)})</option>`;
            })
            .join('')}
        </select>
      </div>
    `;
    const footerHtml = `
      <button type="button" class="btn" id="fpo-cancel">Batal</button>
      <button type="button" class="btn btn-primary" id="fpo-next">Lanjut Isi Pesanan PO</button>
    `;
    window.KasirApp.openModal('Masukkan ke Open PO', bodyHtml, footerHtml);
    const modal = document.getElementById('modal-dialog');
    modal.querySelector('#fpo-cancel').addEventListener('click', () => window.KasirApp.closeModal());
    modal.querySelector('#fpo-next').addEventListener('click', () => {
      const poId = modal.querySelector('#fpo-select').value;
      window.KasirApp.closeModal();
      window.KasirPages.openpo.openAddPoOrderModal(poId, {
        customerName: chat.customerName,
        phone: chat.phone,
        source: 'Chat',
      });
    });
  }

  return { render };
})();

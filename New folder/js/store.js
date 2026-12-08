window.KasirStore = (() => {
  const STORAGE_KEY = 'kasir_retail_pos_v1';
  const listeners = new Set();

  let state = loadState();
  let supabaseClient = null;
  let supabaseChannel = null;

  // Ephemeral UI state (cart, active selections, contexts)
  const ui = {
    activePage: 'kasir',
    kasirSearch: '',
    kasirCategory: 'Semua',
    cart: [], // { productId?, name, buyPrice, sellPrice, qty, isPoSettlement?, poId?, poOrderId?, maxQty? }
    cartDiscountType: 'nominal', // 'nominal' | 'percent'
    cartDiscountInput: 0,
    cartTaxEnabled: false,
    cartContext: null, // { type: 'chat' | 'po', chatId?, poId?, poOrderId?, customerName?, label? }
    activeChatId: state.chats[0] ? state.chats[0].id : null,
    mobileChatThreadOpen: false,
    mobileCartOpen: false,
    katalogCart: [], // { type: 'product' | 'po', refId, name, price, qty, unit }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && parsed.settings) {
          return normalizePOStatuses(parsed);
        }
      }
    } catch (err) {
      console.warn('Gagal membaca localStorage, memuat data contoh:', err);
    }
    const fresh = window.KasirSeedData.createInitialState();
    saveRaw(fresh);
    return normalizePOStatuses(fresh);
  }

  function saveRaw(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.warn('Gagal menyimpan ke localStorage:', err);
    }
  }

  function normalizePOStatuses(data) {
    const todayStr = window.KasirUtils.toInputDate(new Date());
    if (Array.isArray(data.openPOs)) {
      data.openPOs.forEach((po) => {
        if (po.status === 'Dibuka') {
          const orderedQty = (po.orders || []).reduce((sum, o) => sum + (Number(o.qty) || 0), 0);
          if (orderedQty >= po.quota || (po.closeDate && po.closeDate < todayStr)) {
            po.status = 'Ditutup';
          }
        }
      });
    }
    return data;
  }

   function commit() {
    normalizePOStatuses(state);
    saveRaw(state);
    notify();
    schedulePush();
  }

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn(state, ui);
      } catch (e) {
        console.error(e);
      }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function getUI() {
    return ui;
  }

  function resetDemoData() {
    state = normalizePOStatuses(window.KasirSeedData.createInitialState());
    ui.cart = [];
    ui.cartDiscountInput = 0;
    ui.cartContext = null;
    ui.activeChatId = state.chats[0] ? state.chats[0].id : null;
    commit();
  }

  // ---- Product Helpers & CRUD ----
  function getProductById(id) {
    return state.products.find((p) => p.id === id) || null;
  }

  function getProductByCode(code) {
    const clean = String(code || '').trim().toLowerCase();
    if (!clean) return null;
    return state.products.find((p) => p.code.toLowerCase() === clean) || null;
  }

  function getLowStockProducts() {
    return state.products.filter((p) => p.stock <= p.minStock);
  }

  function getUnreadChatCount() {
    return state.chats.reduce((sum, c) => sum + (Number(c.unreadCount) || 0), 0);
  }

  function saveProduct(payload) {
    const { uid } = window.KasirUtils;
    if (payload.id) {
      const idx = state.products.findIndex((p) => p.id === payload.id);
      if (idx !== -1) {
        state.products[idx] = { ...state.products[idx], ...payload };
      }
    } else {
      const newProd = {
        id: uid('prd'),
        code: payload.code,
        name: payload.name,
        category: payload.category,
        buyPrice: Number(payload.buyPrice) || 0,
        sellPrice: Number(payload.sellPrice) || 0,
        stock: Number(payload.stock) || 0,
        minStock: Number(payload.minStock) || 0,
        unit: payload.unit || 'pcs',
        accent: payload.accent || '#1D4ED8',
        image: payload.image || '',
      };
      state.products.unshift(newProd);
      if (newProd.stock > 0) {
        state.stockMovements.unshift({
          id: uid('stk'),
          date: new Date().toISOString(),
          productId: newProd.id,
          type: 'Stok Masuk',
          qty: newProd.stock,
          balanceAfter: newProd.stock,
          unitCost: newProd.buyPrice,
          supplier: 'Stok Awal Produk Baru',
          note: 'Input awal produk',
        });
      }
    }
    commit();
  }

    function deleteProduct(productId) {
    state.products = state.products.filter((p) => p.id !== productId);
    ui.cart = ui.cart.filter((item) => item.productId !== productId);
    if (supabaseClient) {
      supabaseClient.from('products').delete().eq('id', productId).then(({ error }) => {
        if (error) console.error('Gagal hapus produk di Supabase:', error);
      });
    }
    commit();
  }

  // ---- Stock Management ----
  function recordStockIn({ productId, qty, buyPrice, supplier, date, note }) {
    const prod = getProductById(productId);
    if (!prod) return;
    const addQty = Math.max(1, Number(qty) || 0);
    prod.stock += addQty;
    if (buyPrice !== undefined && buyPrice !== '' && Number(buyPrice) > 0) {
      prod.buyPrice = Number(buyPrice);
    }
    state.stockMovements.unshift({
      id: window.KasirUtils.uid('stk'),
      date: date ? new Date(`${date}T12:00:00`).toISOString() : new Date().toISOString(),
      productId: prod.id,
      type: 'Stok Masuk',
      qty: addQty,
      balanceAfter: prod.stock,
      unitCost: prod.buyPrice,
      supplier: supplier || '-',
      note: note || 'Barang masuk dari supplier',
    });
    commit();
  }

  function recordStockAdjustment({ productId, mode, amount, reasonCategory, note }) {
    const prod = getProductById(productId);
    if (!prod) return;
    let delta = 0;
    if (mode === 'set') {
      const target = Math.max(0, Number(amount) || 0);
      delta = target - prod.stock;
      prod.stock = target;
    } else {
      delta = Number(amount) || 0;
      prod.stock = Math.max(0, prod.stock + delta);
    }
    state.stockMovements.unshift({
      id: window.KasirUtils.uid('stk'),
      date: new Date().toISOString(),
      productId: prod.id,
      type: 'Penyesuaian',
      qty: delta,
      balanceAfter: prod.stock,
      unitCost: prod.buyPrice,
      supplier: '',
      note: `${reasonCategory}: ${note}`,
    });
    commit();
  }

  function updateMinStock(productId, minStock) {
    const prod = getProductById(productId);
    if (!prod) return;
    prod.minStock = Math.max(0, Number(minStock) || 0);
    commit();
  }

  // ---- POS Cart & Checkout ----
  function addToCart(productId, qtyToAdd = 1) {
    const prod = getProductById(productId);
    if (!prod || prod.stock <= 0) return false;
    const existing = ui.cart.find((c) => c.productId === productId && !c.isPoSettlement);
    if (existing) {
      if (existing.qty + qtyToAdd > prod.stock) {
        existing.qty = prod.stock;
        window.KasirUtils.toast(`Stok ${prod.name} tersisa ${prod.stock} ${prod.unit}`, 'info');
      } else {
        existing.qty += qtyToAdd;
      }
    } else {
      ui.cart.push({
        productId: prod.id,
        name: prod.name,
        buyPrice: prod.buyPrice,
        sellPrice: prod.sellPrice,
        qty: Math.min(qtyToAdd, prod.stock),
        isPoSettlement: false,
      });
    }
    notify();
    return true;
  }

  function updateCartQty(index, delta) {
    const item = ui.cart[index];
    if (!item) return;
    if (item.isPoSettlement) return; // PO settlement amount is fixed
    const prod = getProductById(item.productId);
    const maxStock = prod ? prod.stock : item.qty;
    const nextQty = item.qty + delta;
    if (nextQty <= 0) {
      ui.cart.splice(index, 1);
    } else if (nextQty > maxStock) {
      item.qty = maxStock;
      window.KasirUtils.toast(`Stok maksimal ${maxStock}`, 'info');
    } else {
      item.qty = nextQty;
    }
    notify();
  }

  function removeCartItem(index) {
    ui.cart.splice(index, 1);
    if (ui.cart.length === 0) {
      ui.cartContext = null;
    }
    notify();
  }

  function clearCart() {
    ui.cart = [];
    ui.cartDiscountInput = 0;
    ui.cartContext = null;
    notify();
  }

  function computeCartTotals() {
    const subtotal = ui.cart.reduce((sum, item) => sum + item.sellPrice * item.qty, 0);
    let discountAmount = 0;
    const rawDisc = Math.max(0, Number(ui.cartDiscountInput) || 0);
    if (ui.cartDiscountType === 'percent') {
      discountAmount = Math.round((subtotal * Math.min(100, rawDisc)) / 100);
    } else {
      discountAmount = Math.min(subtotal, rawDisc);
    }
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const taxRate = Number(state.settings.taxRate) || 0;
    const taxAmount = ui.cartTaxEnabled ? Math.round((afterDiscount * taxRate) / 100) : 0;
    const total = afterDiscount + taxAmount;
    return { subtotal, discountAmount, taxRate, taxAmount, total };
  }

  function completeCheckout({ paymentMethod, paidAmount }) {
    const { uid } = window.KasirUtils;
    const totals = computeCartTotals();
    const now = new Date();
    const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const seq = String(state.transactions.length + 1).padStart(3, '0');
    const receiptNo = `INV-${datePart}-${seq}`;

    const source = ui.cartContext
      ? ui.cartContext.type === 'po'
        ? 'Open PO'
        : 'Chat'
      : 'Kasir';

    const customerName = (ui.cartContext && ui.cartContext.customerName) || 'Pelanggan Umum';

    const itemsCopy = ui.cart.map((c) => ({
      productId: c.productId || null,
      name: c.name,
      qty: c.qty,
      sellPrice: c.sellPrice,
      buyPrice: c.buyPrice || 0,
      isPoSettlement: !!c.isPoSettlement,
      poId: c.poId || null,
      poOrderId: c.poOrderId || null,
    }));

    // Deduct stock for regular items & record stock movement
    itemsCopy.forEach((item) => {
      if (item.isPoSettlement && item.poId && item.poOrderId) {
        const po = state.openPOs.find((p) => p.id === item.poId);
        if (po) {
          const order = (po.orders || []).find((o) => o.id === item.poOrderId);
          if (order) {
            order.remaining = 0;
            order.dpPaid = po.price * order.qty;
            order.status = 'Lunas';
          }
          // If PO product was converted to inventory when Barang Datang, deduct physical stock on pickup/settlement
          if (po.linkedProductId && order) {
            const linkedProd = getProductById(po.linkedProductId);
            if (linkedProd) {
              linkedProd.stock = Math.max(0, linkedProd.stock - order.qty);
              state.stockMovements.unshift({
                id: uid('stk'),
                date: now.toISOString(),
                productId: linkedProd.id,
                type: 'Penjualan',
                qty: -order.qty,
                balanceAfter: linkedProd.stock,
                unitCost: linkedProd.buyPrice,
                supplier: '',
                note: `Pelunasan PO ${receiptNo} (${order.customerName})`,
              });
            }
          }
        }
      } else if (item.productId) {
        const prod = getProductById(item.productId);
        if (prod) {
          prod.stock = Math.max(0, prod.stock - item.qty);
          state.stockMovements.unshift({
            id: uid('stk'),
            date: now.toISOString(),
            productId: prod.id,
            type: 'Penjualan',
            qty: -item.qty,
            balanceAfter: prod.stock,
            unitCost: prod.buyPrice,
            supplier: '',
            note: `Transaksi ${receiptNo}`,
          });
        }
      }
    });

    // If from Chat, append confirmation system message & clear draft
    if (ui.cartContext && ui.cartContext.type === 'chat' && ui.cartContext.chatId) {
      const chat = state.chats.find((c) => c.id === ui.cartContext.chatId);
      if (chat) {
        chat.messages.push({
          id: uid('msg'),
          sender: 'system',
          type: 'system',
          text: `Pesanan diproses di Kasir (${receiptNo}) - Total ${window.KasirUtils.formatRupiah(totals.total)}`,
          time: now.toISOString(),
        });
        chat.lastMessageAt = now.toISOString();
        chat.draftItems = [];
      }
    }

    const trx = {
      id: uid('trx'),
      receiptNo,
      date: now.toISOString(),
      source,
      paymentMethod,
      customerName,
      items: itemsCopy,
      subtotal: totals.subtotal,
      discountType: ui.cartDiscountType,
      discountInput: Number(ui.cartDiscountInput) || 0,
      discountAmount: totals.discountAmount,
      taxEnabled: ui.cartTaxEnabled,
      taxRate: totals.taxRate,
      taxAmount: totals.taxAmount,
      total: totals.total,
      paidAmount: Number(paidAmount) || totals.total,
      changeAmount: Math.max(0, (Number(paidAmount) || totals.total) - totals.total),
    };

    state.transactions.unshift(trx);
    ui.cart = [];
    ui.cartDiscountInput = 0;
    ui.cartContext = null;
    ui.mobileCartOpen = false;
    commit();
    return trx;
  }

  // ---- Open PO Operations ----
  function saveOpenPO(payload) {
    const { uid } = window.KasirUtils;
    if (payload.id) {
      const idx = state.openPOs.findIndex((p) => p.id === payload.id);
      if (idx !== -1) {
        state.openPOs[idx] = { ...state.openPOs[idx], ...payload };
      }
    } else {
      state.openPOs.unshift({
        id: uid('po'),
        title: payload.title,
        category: payload.category || 'Kebutuhan Harian',
        unit: payload.unit || 'pcs',
        buyPrice: Number(payload.buyPrice) || Math.round((Number(payload.price) || 0) * 0.8),
        price: Number(payload.price) || 0,
        dpType: payload.dpType || 'nominal',
        dpValue: Number(payload.dpValue) || 0,
        quota: Math.max(1, Number(payload.quota) || 10),
        closeDate: payload.closeDate,
        etaDate: payload.etaDate,
        status: 'Dibuka',
        description: payload.description || '',
        accent: payload.accent || '#1D4ED8',
        image: payload.image || '',
        linkedProductId: null,
        orders: [],
      });
    }
    commit();
  }

  function computeMinDP(po, qty) {
    const total = (Number(po.price) || 0) * qty;
    if (po.dpType === 'percent') {
      return Math.round((total * (Number(po.dpValue) || 0)) / 100);
    }
    return Math.min(total, (Number(po.dpValue) || 0) * qty);
  }

  function addPoOrder(poId, { customerName, phone, qty, dpPaid, source = 'Manual' }) {
    const po = state.openPOs.find((p) => p.id === poId);
    if (!po) return null;
    const count = Math.max(1, Number(qty) || 1);
    const totalPrice = po.price * count;
    const paid = Math.min(totalPrice, Math.max(0, Number(dpPaid) || 0));
    const remaining = Math.max(0, totalPrice - paid);
    const status = remaining === 0 ? 'Lunas' : 'DP';
    const order = {
      id: window.KasirUtils.uid('poo'),
      customerName,
      phone,
      qty: count,
      dpPaid: paid,
      remaining,
      status,
      source,
      createdAt: new Date().toISOString(),
    };
    po.orders.unshift(order);
    commit();
    return order;
  }

  function markPoArrived(poId) {
    const { uid } = window.KasirUtils;
    const po = state.openPOs.find((p) => p.id === poId);
    if (!po) return;

    const totalOrdered = (po.orders || []).reduce((s, o) => s + o.qty, 0);
    const stockToAdd = Math.max(totalOrdered, 1);

    let prod = po.linkedProductId ? getProductById(po.linkedProductId) : null;
    if (!prod) {
      prod = {
        id: uid('prd'),
        code: `PO-${Date.now().toString().slice(-6)}`,
        name: po.title,
        category: po.category || 'Kebutuhan Harian',
        buyPrice: Number(po.buyPrice) || Math.round(po.price * 0.8),
        sellPrice: po.price,
        stock: stockToAdd,
        minStock: 3,
        unit: po.unit || 'pcs',
        accent: po.accent || '#1D4ED8',
        image: po.image || '',
      };
      state.products.unshift(prod);
      po.linkedProductId = prod.id;
    } else {
      prod.stock += stockToAdd;
    }

    state.stockMovements.unshift({
      id: uid('stk'),
      date: new Date().toISOString(),
      productId: prod.id,
      type: 'PO',
      qty: stockToAdd,
      balanceAfter: prod.stock,
      unitCost: prod.buyPrice,
      supplier: `Open PO: ${po.title}`,
      note: `Barang PO datang (${totalOrdered} pesanan)`,
    });

    po.status = 'Barang Datang';
    commit();
  }

  function updatePoStatus(poId, nextStatus) {
    const po = state.openPOs.find((p) => p.id === poId);
    if (!po) return;
    po.status = nextStatus;
    commit();
  }

  function markPoOrderPickedUp(poId, orderId) {
    const po = state.openPOs.find((p) => p.id === poId);
    if (!po) return;
    const order = (po.orders || []).find((o) => o.id === orderId);
    if (!order) return;
    order.status = 'Sudah Diambil';
    // Check if all orders are picked up
    if (po.orders.length > 0 && po.orders.every((o) => o.status === 'Sudah Diambil')) {
      po.status = 'Selesai';
    }
    commit();
  }

  function loadPoSettlementToCart(poId, orderId) {
    const po = state.openPOs.find((p) => p.id === poId);
    if (!po) return;
    const order = (po.orders || []).find((o) => o.id === orderId);
    if (!order || order.remaining <= 0) return;

    ui.cart = [
      {
        productId: po.linkedProductId || null,
        name: `Pelunasan PO: ${po.title} (${order.qty} ${po.unit})`,
        buyPrice: Math.round(((po.buyPrice || po.price * 0.8) / po.price) * order.remaining),
        sellPrice: order.remaining,
        qty: 1,
        isPoSettlement: true,
        poId: po.id,
        poOrderId: order.id,
      },
    ];
    ui.cartDiscountInput = 0;
    ui.cartTaxEnabled = false;
    ui.cartContext = {
      type: 'po',
      poId: po.id,
      poOrderId: order.id,
      customerName: order.customerName,
      label: `Pelunasan Open PO · ${order.customerName} (DP ${window.KasirUtils.formatRupiah(order.dpPaid)})`,
    };
    ui.activePage = 'kasir';
    notify();
  }

  // ---- Chat Pesanan Operations ----
  function markChatRead(chatId) {
    const chat = state.chats.find((c) => c.id === chatId);
    if (chat && chat.unreadCount > 0) {
      chat.unreadCount = 0;
      commit();
    }
  }

  function createOrOpenChat({ customerName, phone, address = '' }) {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    let existing = state.chats.find(
      (c) => (cleanPhone && c.phone.replace(/\D/g, '') === cleanPhone) || c.customerName.toLowerCase() === customerName.toLowerCase()
    );
    if (!existing) {
      existing = {
        id: window.KasirUtils.uid('cht'),
        customerName: customerName || 'Pelanggan Baru',
        phone: phone || '-',
        address,
        unreadCount: 0,
        lastMessageAt: new Date().toISOString(),
        draftItems: [],
        messages: [],
      };
      state.chats.unshift(existing);
      commit();
    }
    ui.activeChatId = existing.id;
    return existing;
  }

  function sendChatMessage(chatId, { sender = 'admin', type = 'text', text = '', productId = null }) {
    const chat = state.chats.find((c) => c.id === chatId);
    if (!chat) return;
    const now = new Date().toISOString();
    const msg = {
      id: window.KasirUtils.uid('msg'),
      sender,
      type,
      text,
      productId,
      time: now,
    };
    chat.messages.push(msg);
    chat.lastMessageAt = now;
    if (sender === 'customer' && (ui.activePage !== 'chat' || ui.activeChatId !== chatId)) {
      chat.unreadCount = (chat.unreadCount || 0) + 1;
    }
    // Sort chats with latest at top
    state.chats.sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
    commit();
  }

  function addDraftItemToChat(chatId, productId, qty = 1) {
    const chat = state.chats.find((c) => c.id === chatId);
    const prod = getProductById(productId);
    if (!chat || !prod) return;
    const existing = chat.draftItems.find((d) => d.productId === productId);
    if (existing) {
      existing.qty = Math.min(prod.stock || 99, existing.qty + qty);
    } else {
      chat.draftItems.push({
        type: 'product',
        productId: prod.id,
        name: prod.name,
        price: prod.sellPrice,
        qty,
      });
    }
    commit();
  }

  function updateChatDraftQty(chatId, index, delta) {
    const chat = state.chats.find((c) => c.id === chatId);
    if (!chat || !chat.draftItems[index]) return;
    const next = chat.draftItems[index].qty + delta;
    if (next <= 0) {
      chat.draftItems.splice(index, 1);
    } else {
      chat.draftItems[index].qty = next;
    }
    commit();
  }

  function forwardChatDraftToKasir(chatId) {
    const chat = state.chats.find((c) => c.id === chatId);
    if (!chat || chat.draftItems.length === 0) return false;

    const loaded = [];
    const skipped = [];
    chat.draftItems.forEach((d) => {
      const prod = getProductById(d.productId);
      if (!prod || prod.stock <= 0) {
        skipped.push(d.name);
        return;
      }
      loaded.push({
        productId: prod.id,
        name: prod.name,
        buyPrice: prod.buyPrice,
        sellPrice: prod.sellPrice,
        qty: Math.min(d.qty, prod.stock),
        isPoSettlement: false,
      });
    });

    if (loaded.length === 0) {
      window.KasirUtils.toast('Stok item di draf sedang habis', 'error');
      return false;
    }

    ui.cart = loaded;
    ui.cartDiscountInput = 0;
    ui.cartContext = {
      type: 'chat',
      chatId: chat.id,
      customerName: chat.customerName,
      label: `Dari Chat Pesanan · ${chat.customerName}`,
    };
    ui.activePage = 'kasir';
    if (skipped.length > 0) {
      window.KasirUtils.toast(`Beberapa item dilewati karena stok habis: ${skipped.join(', ')}`, 'info');
    }
    notify();
    return true;
  }

  function submitCatalogOrderViaChat({ customerName, phone, address, items }) {
    const chat = createOrOpenChat({ customerName, phone, address });
    const lines = ['Halo, saya ingin memesan dari Katalog Toko:'];
    items.forEach((item) => {
      lines.push(`- ${item.name} x${item.qty} (${window.KasirUtils.formatRupiah(item.price * item.qty)})`);
      if (item.type === 'product') {
        const existing = chat.draftItems.find((d) => d.productId === item.refId);
        if (existing) {
          existing.qty += item.qty;
        } else {
          chat.draftItems.push({
            type: 'product',
            productId: item.refId,
            name: item.name,
            price: item.price,
            qty: item.qty,
          });
        }
      }
    });
    if (address) {
      chat.address = address;
      lines.push(`Alamat: ${address}`);
    }
    sendChatMessage(chat.id, {
      sender: 'customer',
      type: 'text',
      text: lines.join('\n'),
    });
    chat.unreadCount = (chat.unreadCount || 0) + 1;
    ui.katalogCart = [];
    commit();
    return chat;
  }

  // ---- Settings & Quick Replies ----
  function updateSettings(partial) {
    state.settings = { ...state.settings, ...partial };
    commit();
    initSupabaseIfConfigured();
  }

  function saveQuickReply(payload) {
    if (payload.id) {
      const idx = state.settings.quickReplies.findIndex((q) => q.id === payload.id);
      if (idx !== -1) state.settings.quickReplies[idx] = payload;
    } else {
      state.settings.quickReplies.push({
        id: window.KasirUtils.uid('qr'),
        title: payload.title,
        text: payload.text,
      });
    }
    commit();
  }

  function deleteQuickReply(id) {
    state.settings.quickReplies = state.settings.quickReplies.filter((q) => q.id !== id);
    commit();
  }

   // ---- Supabase Sync Adapter ----
  let pushTimer = null;
  let pullTimer = null;
  let pushing = false;
  let pullRequested = false;
  let ready = false;
  let session = null;
  let supabaseConfigured = false;
  let authChecked = false;
  let connectedUrl = null;
  

  function getSupabaseConfig() {
    let url = (state.settings.supabaseUrl || '').trim();
    let key = (state.settings.supabaseAnonKey || '').trim();
    if (!url || !key) {
      const seed = window.KasirSeedData.createInitialState().settings || {};
      url = url || (seed.supabaseUrl || '').trim();
      key = key || (seed.supabaseAnonKey || '').trim();
    }
    return { url, key };
  }

   function initSupabaseIfConfigured() {
    const { url, key } = getSupabaseConfig();
    supabaseConfigured = !!(url && key);
    if (!supabaseConfigured) {
      if (supabaseChannel && supabaseClient) supabaseClient.removeChannel(supabaseChannel);
      supabaseClient = null;
      supabaseChannel = null;
      connectedUrl = null;
      ready = false;
      updateSyncBadge(false);
      return;
    }
    if (window.supabase && window.supabase.createClient) {
      connectSupabase(url, key);
    } else {
      console.warn('Library supabase-js belum dimuat. Cek tag <script> di index.html.');
      authChecked = true;
      updateSyncBadge(false);
      notify();
    }
  }

  async function connectSupabase(url, key) {
    if (supabaseClient && connectedUrl === url) return;
    try {
      supabaseClient = window.supabase.createClient(url, key);
      connectedUrl = url;
      const { data } = await supabaseClient.auth.getSession();
      session = data.session;
      authChecked = true;

      supabaseClient.auth.onAuthStateChange((event, newSession) => {
        const wasStaff = !!session;
        session = newSession;
        if (!!newSession !== wasStaff) {
          // Status login berubah, muat ulang data sesuai mode
          setTimeout(startSync, 0);
        }
      });

      await startSync();
    } catch (err) {
      console.error('Gagal terhubung ke Supabase:', err);
      supabaseClient = null;
      connectedUrl = null;
      authChecked = true;
      updateSyncBadge(false);
      notify();
    }
  }

  async function startSync() {
    ready = false;
    if (supabaseChannel && supabaseClient) {
      supabaseClient.removeChannel(supabaseChannel);
      supabaseChannel = null;
    }
    try {
      if (session) {
        // Mode admin: sinkron semua data
        const { data, error } = await supabaseClient.from('products').select('id').limit(1);
        if (error) throw error;
        if (!data || data.length === 0) {
          await pushAll();
        } else {
          await pullAll();
        }
        ready = true;
        supabaseChannel = supabaseClient
          .channel('kasir-realtime')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, schedulePull)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_conversations' }, schedulePull)
          .subscribe((status) => updateSyncBadge(status === 'SUBSCRIBED'));
      } else {
        // Mode pelanggan: hanya data katalog
        await pullCatalog();
        ready = true;
        updateSyncBadge(false);
      }
    } catch (err) {
      console.error('Gagal sinkron dengan Supabase:', err);
      updateSyncBadge(false);
    }
    notify();
  }

  async function pullCatalog() {
    await pullSettings();
    const [prd, po] = await Promise.all([
      supabaseClient.from('katalog_products').select('*'),
      supabaseClient.from('katalog_open_pos').select('*'),
    ]);
    if (prd.error) throw prd.error;
    if (po.error) throw po.error;
    const newestFirst = (a, b) => new Date(b.created_at) - new Date(a.created_at);

    state.products = (prd.data || []).sort(newestFirst).map(fromProductRow);
    state.openPOs = (po.data || []).sort(newestFirst).map((r) => ({
      ...fromPoRow(r),
      orders: [{ id: 'katalog', qty: Number(r.ordered_qty) || 0 }],
    }));
    // Hapus data admin yang mungkin tersimpan di perangkat ini
    state.transactions = [];
    state.stockMovements = [];
    state.chats = [];
    ui.activeChatId = null;

    normalizePOStatuses(state);
    saveRaw(state);
  }

  const sentConvIds = new Set();
  const sentMsgIds = new Set();

  async function pushCustomerChats() {
    pushTimer = null;
    pushing = true;
    try {
      const newConvs = state.chats.filter((c) => !sentConvIds.has(c.id));
      const newMsgs = state.chats.flatMap((c) =>
        (c.messages || [])
          .filter((m) => m.sender === 'customer' && !sentMsgIds.has(m.id))
          .map((m) => toMessageRow(c.id, m))
      );

      if (newConvs.length) {
        const { error } = await supabaseClient.from('chat_conversations').insert(newConvs.map(toChatRow));
        if (error) {
          console.error('Gagal mengirim percakapan:', error);
          return;
        }
        newConvs.forEach((c) => sentConvIds.add(c.id));
      }

      if (newMsgs.length) {
        const { error } = await supabaseClient.from('chat_messages').insert(newMsgs);
        if (error) {
          console.error('Gagal mengirim pesan:', error);
          return;
        }
        newMsgs.forEach((m) => sentMsgIds.add(m.id));
      }
    } finally {
      pushing = false;
    }
  }
  function isStaff() {
    if (!supabaseConfigured) return true; // mode demo lokal tanpa Supabase
    return authChecked && !!session;
  }

  function isAuthChecked() {
    return !supabaseConfigured || authChecked;
  }

  async function signIn(email, password) {
    if (!supabaseClient) throw new Error('Supabase belum terhubung');
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async function signOut() {
    if (supabaseClient) await supabaseClient.auth.signOut();
  }

  // ---- Mapper: data aplikasi <-> baris tabel ----
  const toProductRow = (p) => ({
    id: p.id, code: p.code, name: p.name, category: p.category,
    buy_price: p.buyPrice, sell_price: p.sellPrice, stock: p.stock, min_stock: p.minStock,
    unit: p.unit, image: p.image || '', accent: p.accent || '#1D4ED8',
  });
  const fromProductRow = (r) => ({
    id: r.id, code: r.code, name: r.name, category: r.category,
    buyPrice: Number(r.buy_price) || 0, sellPrice: Number(r.sell_price) || 0,
    stock: Number(r.stock) || 0, minStock: Number(r.min_stock) || 0,
    unit: r.unit || 'pcs', image: r.image || '', accent: r.accent || '#1D4ED8',
  });

  const toMovementRow = (m) => ({
    id: m.id, product_id: m.productId, movement_type: m.type, qty: m.qty,
    balance_after: m.balanceAfter, unit_cost: m.unitCost || 0,
    supplier: m.supplier || '', note: m.note || '', created_at: m.date,
  });
  const fromMovementRow = (r) => ({
    id: r.id, date: r.created_at, productId: r.product_id, type: r.movement_type,
    qty: Number(r.qty) || 0, balanceAfter: Number(r.balance_after) || 0,
    unitCost: Number(r.unit_cost) || 0, supplier: r.supplier || '', note: r.note || '',
  });

  const toTrxRow = (t) => ({
    id: t.id, receipt_no: t.receiptNo, source: t.source, payment_method: t.paymentMethod,
    customer_name: t.customerName, items: t.items || [], subtotal: t.subtotal,
    discount_type: t.discountType || 'nominal', discount_input: t.discountInput || 0,
    discount_amount: t.discountAmount, tax_enabled: !!t.taxEnabled, tax_rate: t.taxRate || 0,
    tax_amount: t.taxAmount, total: t.total, paid_amount: t.paidAmount,
    change_amount: t.changeAmount, created_at: t.date,
  });
  const fromTrxRow = (r) => ({
    id: r.id, receiptNo: r.receipt_no, date: r.created_at, source: r.source,
    paymentMethod: r.payment_method, customerName: r.customer_name, items: r.items || [],
    subtotal: Number(r.subtotal) || 0, discountType: r.discount_type || 'nominal',
    discountInput: Number(r.discount_input) || 0, discountAmount: Number(r.discount_amount) || 0,
    taxEnabled: !!r.tax_enabled, taxRate: Number(r.tax_rate) || 0, taxAmount: Number(r.tax_amount) || 0,
    total: Number(r.total) || 0, paidAmount: Number(r.paid_amount) || 0, changeAmount: Number(r.change_amount) || 0,
  });

  const toPoRow = (p) => ({
    id: p.id, title: p.title, category: p.category, unit: p.unit,
    buy_price: p.buyPrice || 0, price: p.price, dp_type: p.dpType, dp_value: p.dpValue,
    quota: p.quota, close_date: p.closeDate || null, eta_date: p.etaDate || null,
    status: p.status, description: p.description || '', orders: p.orders || [],
    image: p.image || '', accent: p.accent || '#1D4ED8', linked_product_id: p.linkedProductId || null,
  });
  const fromPoRow = (r) => ({
    id: r.id, title: r.title, category: r.category, unit: r.unit || 'pcs',
    buyPrice: Number(r.buy_price) || 0, price: Number(r.price) || 0,
    dpType: r.dp_type || 'nominal', dpValue: Number(r.dp_value) || 0, quota: Number(r.quota) || 1,
    closeDate: r.close_date || '', etaDate: r.eta_date || '', status: r.status,
    description: r.description || '', orders: r.orders || [], image: r.image || '',
    accent: r.accent || '#1D4ED8', linkedProductId: r.linked_product_id || null,
  });

  const toChatRow = (c) => ({
    id: c.id, customer_name: c.customerName, phone: c.phone || '', address: c.address || '',
    unread_count: c.unreadCount || 0, draft_items: c.draftItems || [], last_message_at: c.lastMessageAt,
  });
  const toMessageRow = (chatId, m) => ({
    id: m.id, conversation_id: chatId, sender: m.sender, msg_type: m.type || 'text',
    text: m.text || '', product_id: m.productId || null, created_at: m.time,
  });

    // ---- Pengaturan toko ----
  const LOCAL_ONLY_SETTINGS = ['supabaseUrl', 'supabaseAnonKey'];

  function settingsToRow() {
    const data = { ...state.settings };
    LOCAL_ONLY_SETTINGS.forEach((k) => delete data[k]);
    return { id: 'utama', data, updated_at: new Date().toISOString() };
  }

  async function pullSettings() {
    const { data, error } = await supabaseClient
      .from('store_settings')
      .select('data')
      .eq('id', 'utama')
      .maybeSingle();
    if (error) throw error;
    if (data && data.data) {
      state.settings = { ...state.settings, ...data.data };
    }
  }

  // ---- Kirim semua data lokal ke Supabase ----
  function schedulePush() {
    if (!supabaseClient || !ready) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushAll, 600);
  }

   async function pushAll() {
    if (!supabaseClient) return;
    if (!isStaff()) return pushCustomerChats();
    pushTimer = null;
    pushing = true;
    try {
      const productIds = new Set(state.products.map((p) => p.id));
      const steps = [
        ['products', state.products.map(toProductRow)],
        ['stock_movements', state.stockMovements.filter((m) => productIds.has(m.productId)).map(toMovementRow)],
        ['transactions', state.transactions.map(toTrxRow)],
        ['open_pos', state.openPOs.map(toPoRow)],
        ['chat_conversations', state.chats.map(toChatRow)],
        ['chat_messages', state.chats.flatMap((c) => (c.messages || []).map((m) => toMessageRow(c.id, m)))],
        ['store_settings', [settingsToRow()]],
      ];
      for (const [table, rows] of steps) {
        if (!rows.length) continue;
        const { error } = await supabaseClient.from(table).upsert(rows);
        if (error) console.error(`Gagal sinkron tabel ${table}:`, error);
      }
    } catch (err) {
      console.error('Gagal sinkron ke Supabase:', err);
    } finally {
      pushing = false;
      if (pullRequested) {
        pullRequested = false;
        schedulePull();
      }
    }
  }

  // ---- Ambil semua data dari Supabase ----
  function schedulePull() {
    if (!supabaseClient || !ready) return;
    if (pushing || pushTimer) {
      pullRequested = true;
      return;
    }
    clearTimeout(pullTimer);
    pullTimer = setTimeout(() => {
      pullAll().catch((err) => console.error('Gagal memuat data dari Supabase:', err));
    }, 800);
  }

  async function pullAll() {
     await pullSettings();
    const tables = ['products', 'stock_movements', 'transactions', 'open_pos', 'chat_conversations', 'chat_messages'];
    const results = await Promise.all(tables.map((t) => supabaseClient.from(t).select('*')));
    const failed = results.find((r) => r.error);
    if (failed) throw failed.error;

    const [prd, stk, trx, po, conv, msg] = results.map((r) => r.data || []);
    const newestFirst = (a, b) => new Date(b.created_at) - new Date(a.created_at);

    state.products = prd.sort(newestFirst).map(fromProductRow);
    state.stockMovements = stk.sort(newestFirst).map(fromMovementRow);
    state.transactions = trx.sort(newestFirst).map(fromTrxRow);
    state.openPOs = po.sort(newestFirst).map(fromPoRow);

    const messagesByChat = {};
    msg
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .forEach((r) => {
        (messagesByChat[r.conversation_id] = messagesByChat[r.conversation_id] || []).push({
          id: r.id, sender: r.sender, type: r.msg_type || 'text', text: r.text || '',
          productId: r.product_id || null, time: r.created_at,
        });
      });

    state.chats = conv
      .sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at))
      .map((r) => ({
        id: r.id, customerName: r.customer_name, phone: r.phone || '-', address: r.address || '',
        unreadCount: Number(r.unread_count) || 0, draftItems: r.draft_items || [],
        lastMessageAt: r.last_message_at, messages: messagesByChat[r.id] || [],
      }));

    if (!state.chats.some((c) => c.id === ui.activeChatId)) {
      ui.activeChatId = state.chats[0] ? state.chats[0].id : null;
    }

    normalizePOStatuses(state);
    saveRaw(state);
    notify();
  }

  function updateSyncBadge(connected) {
    const dot = document.getElementById('sync-status-dot');
    const label = document.getElementById('sync-status-label');
    if (dot && label) {
      if (connected) {
        dot.classList.add('supabase');
        label.textContent = 'Supabase Realtime';
      } else {
        dot.classList.remove('supabase');
        label.textContent = 'Mode Demo Lokal';
      }
    }
  }

  return {
    subscribe,
    getState,
    getUI,
    notify,
    commit,
    resetDemoData,
    getProductById,
    getProductByCode,
    getLowStockProducts,
    getUnreadChatCount,
    saveProduct,
    deleteProduct,
    recordStockIn,
    recordStockAdjustment,
    updateMinStock,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
    computeCartTotals,
    completeCheckout,
    saveOpenPO,
    computeMinDP,
    addPoOrder,
    markPoArrived,
    updatePoStatus,
    markPoOrderPickedUp,
    loadPoSettlementToCart,
    markChatRead,
    createOrOpenChat,
    sendChatMessage,
    addDraftItemToChat,
    updateChatDraftQty,
    forwardChatDraftToKasir,
    submitCatalogOrderViaChat,
    updateSettings,
    saveQuickReply,
    deleteQuickReply,
    initSupabaseIfConfigured,
    isStaff,
    isAuthChecked,
    signIn,
    signOut,
  };
})();

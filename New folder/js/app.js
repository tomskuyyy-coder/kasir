
  window.KasirApp = (function () {
    const Icons = window.KasirIcons;

  const MENU_ITEMS = [
    { id: 'kasir', label: 'Kasir', subtitle: 'Penjualan cepat & struk', icon: 'kasir' },
    { id: 'produk', label: 'Produk', subtitle: 'Katalog barang & harga', icon: 'produk' },
    { id: 'stok', label: 'Stok', subtitle: 'Inventaris, stok masuk & opname', icon: 'stok' },
    { id: 'openpo', label: 'Open PO', subtitle: 'Sesi pre-order & pelunasan', icon: 'openpo' },
    { id: 'chat', label: 'Chat Pesanan', subtitle: 'Pesan pelanggan & draf order', icon: 'chat', hasUnread: true },
    { id: 'riwayat', label: 'Riwayat Transaksi', subtitle: 'Log penjualan & cetak ulang', icon: 'riwayat' },
    { id: 'laporan', label: 'Laporan', subtitle: 'Omzet, laba kotor & stok menipis', icon: 'laporan' },
    { id: 'pengaturan', label: 'Pengaturan', subtitle: 'Profil toko, struk & template', icon: 'pengaturan' },
  ];

  let catalogMode = false;

  function init() {
    const store = window.KasirStore;

    // Static icons in shell
    document.getElementById('mobile-menu-btn').innerHTML = Icons.menu(20);
    document.getElementById('sidebar-close-btn').innerHTML = Icons.x(18);
    document.getElementById('drawer-close-btn').innerHTML = Icons.x(18);
    document.getElementById('modal-close-btn').innerHTML = Icons.x(18);
    document.getElementById('katalog-btn-icon').innerHTML = Icons.store(17);

    // Sidebar mobile toggles
    document.getElementById('mobile-menu-btn').addEventListener('click', () => toggleMobileSidebar(true));
    document.getElementById('sidebar-close-btn').addEventListener('click', () => toggleMobileSidebar(false));
    document.getElementById('sidebar-backdrop').addEventListener('click', () => toggleMobileSidebar(false));

    // Katalog Publik toggle
    document.getElementById('open-katalog-btn').addEventListener('click', () => {
      toggleMobileSidebar(false);
      toggleCatalogView(true);
    });

    // Drawer & Modal close handlers
    document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
    document.getElementById('drawer-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'drawer-overlay') closeDrawer();
    });
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') closeModal();
    });

    // Keyboard shortcuts: F2 focus search, F9 open pay modal, Esc close modal/drawer
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('modal-overlay').classList.contains('hidden')) {
          closeModal();
        } else if (!document.getElementById('drawer-overlay').classList.contains('hidden')) {
          closeDrawer();
        }
        return;
      }

     if (catalogMode || !store.isStaff()) return;
      const activePage = store.getUI().activePage;

      if (e.key === 'F2') {
        e.preventDefault();
        if (activePage !== 'kasir') navigate('kasir');
        const input = document.getElementById('kasir-search-input');
        if (input) {
          input.focus();
          input.select();
        }
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (activePage === 'kasir' && store.getUI().cart.length > 0) {
          window.KasirPages.kasir.openPaymentModal();
        }
      }
    });

    // URL hash support (#katalog)
    if (window.location.hash === '#katalog') {
      catalogMode = true;
    }

    store.subscribe(() => renderApp());
    store.initSupabaseIfConfigured();
    renderApp();
  }

  function toggleMobileSidebar(open) {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    if (open) {
      sb.classList.add('open');
      bd.classList.remove('hidden');
    } else {
      sb.classList.remove('open');
      bd.classList.add('hidden');
    }
  }

  function toggleCatalogView(show) {
    catalogMode = show;
    window.location.hash = show ? '#katalog' : '';
    renderApp();
  }

  function navigate(pageId) {
    const ui = window.KasirStore.getUI();
    ui.activePage = pageId;
    if (pageId === 'chat' && ui.activeChatId) {
      window.KasirStore.markChatRead(ui.activeChatId);
    }
    toggleMobileSidebar(false);
    renderApp();
  }

  function renderApp() {
    const store = window.KasirStore;
    const state = store.getState();
    const ui = store.getUI();

    const appShell = document.getElementById('app-shell');
    const katalogShell = document.getElementById('katalog-shell');

    if (!store.isAuthChecked()) {
      appShell.classList.add('hidden');
      katalogShell.classList.add('hidden');
      return;
    }

    if (catalogMode || !store.isStaff()) {
      appShell.classList.add('hidden');
      katalogShell.classList.remove('hidden');
      window.KasirPages.katalog.render(katalogShell);
      return;
    }

    appShell.classList.remove('hidden');
    katalogShell.classList.add('hidden');

    // Update store name in sidebar
    document.getElementById('sidebar-store-name').textContent = state.settings.storeName || 'Kasir POS';

    // Render sidebar navigation
    const unreadCount = store.getUnreadChatCount();
    const navEl = document.getElementById('sidebar-nav');
    navEl.innerHTML = MENU_ITEMS.map(
      (item) => `
      <button
        type="button"
        class="nav-item ${ui.activePage === item.id ? 'active' : ''}"
        data-nav-page="${item.id}"
      >
        <span class="nav-icon">${Icons[item.icon](18)}</span>
        <span class="nav-label">${item.label}</span>
        ${item.hasUnread && unreadCount > 0 ? `<span class="nav-badge">${unreadCount}</span>` : ''}
      </button>
    `
    ).join('');

    navEl.querySelectorAll('[data-nav-page]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.navPage));
    });

    // Update Topbar title & actions
    const currentMeta = MENU_ITEMS.find((m) => m.id === ui.activePage) || MENU_ITEMS[0];
    document.getElementById('page-title').textContent = currentMeta.label;
    document.getElementById('page-subtitle').textContent = currentMeta.subtitle;
    const topbarActions = document.getElementById('topbar-actions');
    topbarActions.innerHTML = `
      <button type="button" class="btn btn-sm" id="topbar-katalog-btn">
        ${Icons.externalLink(14)} Katalog Publik
      </button>
      <button type="button" class="btn btn-sm" id="topbar-logout-btn">Keluar</button>
    `;
    document.getElementById('topbar-katalog-btn').addEventListener('click', () => toggleCatalogView(true));
    document.getElementById('topbar-logout-btn').addEventListener('click', async () => {
      await store.signOut();
      toggleCatalogView(true);
    });
    // Render active page
    const main = document.getElementById('main-content');
    if (ui.activePage === 'kasir' || ui.activePage === 'chat') {
      main.classList.add('no-scroll');
    } else {
      main.classList.remove('no-scroll');
    }

    const pageModule = window.KasirPages[ui.activePage];
    if (pageModule && pageModule.render) {
      pageModule.render(main);
    }
  }

  function openDrawer(title, bodyHtml, footerHtml = '') {
    document.getElementById('drawer-title').textContent = title;
    document.getElementById('drawer-body').innerHTML = bodyHtml;
    const footer = document.getElementById('drawer-footer');
    if (footerHtml) {
      footer.innerHTML = footerHtml;
      footer.classList.remove('hidden');
    } else {
      footer.innerHTML = '';
      footer.classList.add('hidden');
    }
    document.getElementById('drawer-overlay').classList.remove('hidden');
  }

  function closeDrawer() {
    document.getElementById('drawer-overlay').classList.add('hidden');
  }

  function openModal(title, bodyHtml, footerHtml = '') {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    const footer = document.getElementById('modal-footer');
    if (footerHtml) {
      footer.innerHTML = footerHtml;
      footer.classList.remove('hidden');
    } else {
      footer.innerHTML = '';
      footer.classList.add('hidden');
    }
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    navigate,
    toggleCatalogView,
    openDrawer,
    closeDrawer,
    openModal,
    closeModal,
  };
})();

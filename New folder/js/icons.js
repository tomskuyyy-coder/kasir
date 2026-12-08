// Crisp outline SVG icons (Lucide-style, no emojis) and clean product vector thumbnails
window.KasirIcons = (() => {
  function svg(paths, size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  const icons = {
    kasir: (s = 18) => svg('<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>', s),
    produk: (s = 18) => svg('<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>', s),
    stok: (s = 18) => svg('<path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z"/><path d="m3 9 2.45-4.9A2 2 0 0 1 7.24 3h9.52a2 2 0 0 1 1.8 1.1L21 9"/><path d="M12 3v6"/>', s),
    openpo: (s = 18) => svg('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/>', s),
    chat: (s = 18) => svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', s),
    riwayat: (s = 18) => svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>', s),
    laporan: (s = 18) => svg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>', s),
    pengaturan: (s = 18) => svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', s),
    store: (s = 18) => svg('<path d="M3 9l2-4h14l2 4"/><path d="M3 9v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9"/><path d="M9 21V13h6v8"/>', s),
    search: (s = 16) => svg('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', s),
    plus: (s = 16) => svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', s),
    minus: (s = 16) => svg('<line x1="5" y1="12" x2="19" y2="12"/>', s),
    trash: (s = 16) => svg('<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>', s),
    edit: (s = 16) => svg('<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>', s),
    x: (s = 18) => svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', s),
    menu: (s = 20) => svg('<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>', s),
    cart: (s = 18) => svg('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>', s),
    printer: (s = 16) => svg('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>', s),
    download: (s = 16) => svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', s),
    arrowDownLeft: (s = 16) => svg('<line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/>', s),
    sliders: (s = 16) => svg('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>', s),
    send: (s = 16) => svg('<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>', s),
    arrowLeft: (s = 18) => svg('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', s),
    arrowRight: (s = 16) => svg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', s),
    alert: (s = 16) => svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>', s),
    check: (s = 16) => svg('<polyline points="20 6 9 17 4 12"/>', s),
    barcode: (s = 16) => svg('<path d="M3 5v14"/><path d="M8 5v14"/><path d="M12 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/>', s),
    externalLink: (s = 15) => svg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>', s),
    clipboard: (s = 16) => svg('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>', s),
    user: (s = 16) => svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', s),
  };

  // Generate clean minimal SVG product illustration by category & code
  function productThumb(product) {
    if (product && product.image && (product.image.startsWith('http') || product.image.startsWith('data:'))) {
      return `<img src="${product.image}" alt="${(product.name || '').replace(/"/g, '&quot;')}" />`;
    }
    const cat = (product && product.category) || 'Lainnya';
    const accent = product && product.accent ? product.accent : '#1D4ED8';
    const initials = ((product && product.name) || 'PR')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase();

    if (cat === 'Minuman') {
      return `<svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="17" y="6" width="14" height="5" rx="1.5" fill="${accent}" opacity="0.22" stroke="${accent}" stroke-width="1.6"/>
        <path d="M16 14.5C16 12.8 17.3 11.5 19 11.5H29C30.7 11.5 32 12.8 32 14.5V39C32 40.7 30.7 42 29 42H19C17.3 42 16 40.7 16 39V14.5Z" fill="#FFFFFF" stroke="#0F1419" stroke-width="1.6"/>
        <rect x="18" y="21" width="12" height="11" rx="1" fill="${accent}" opacity="0.16"/>
        <text x="24" y="29" text-anchor="middle" font-family="Inter, sans-serif" font-size="8" font-weight="700" fill="${accent}">${initials}</text>
      </svg>`;
    }
    if (cat === 'Makanan Ringan') {
      return `<svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M12 10L15 7H33L36 10L34 38L36 41H12L14 38L12 10Z" fill="#FFFFFF" stroke="#0F1419" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="16" y="16" width="16" height="15" rx="2" fill="${accent}" opacity="0.16"/>
        <text x="24" y="26.5" text-anchor="middle" font-family="Inter, sans-serif" font-size="8" font-weight="700" fill="${accent}">${initials}</text>
      </svg>`;
    }
    return `<svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="11" y="10" width="26" height="29" rx="3" fill="#FFFFFF" stroke="#0F1419" stroke-width="1.6"/>
      <path d="M11 18H37" stroke="#E3E6EA" stroke-width="1.5"/>
      <rect x="15" y="22" width="18" height="12" rx="1.5" fill="${accent}" opacity="0.15"/>
      <text x="24" y="31" text-anchor="middle" font-family="Inter, sans-serif" font-size="8" font-weight="700" fill="${accent}">${initials}</text>
    </svg>`;
  }

  return { ...icons, productThumb };
})();
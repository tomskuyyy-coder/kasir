// Realistic Indonesian retail seed data (zero emojis)
window.KasirSeedData = (() => {
  function daysAgoIso(days, hour = 10, minute = 15) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }

  function daysAheadDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createInitialState() {
    const products = [
      // Minuman (7)
      { id: 'prd_01', code: '8996001301011', name: 'Aqua Air Mineral 600ml', category: 'Minuman', buyPrice: 2800, sellPrice: 4000, stock: 48, minStock: 12, unit: 'botol', accent: '#1D4ED8' },
      { id: 'prd_02', code: '8992761110028', name: 'Teh Pucuk Harum 350ml', category: 'Minuman', buyPrice: 2900, sellPrice: 4500, stock: 34, minStock: 10, unit: 'botol', accent: '#15803D' },
      { id: 'prd_03', code: '8992761139012', name: 'Pocari Sweat 500ml', category: 'Minuman', buyPrice: 5800, sellPrice: 8000, stock: 22, minStock: 8, unit: 'botol', accent: '#1D4ED8' },
      { id: 'prd_04', code: '8991002101119', name: 'Kopi Good Day Cappuccino 250ml', category: 'Minuman', buyPrice: 4600, sellPrice: 6500, stock: 7, minStock: 10, unit: 'botol', accent: '#B45309' },
      { id: 'prd_05', code: '8992753281018', name: 'Ultra Milk Full Cream 250ml', category: 'Minuman', buyPrice: 4900, sellPrice: 7000, stock: 26, minStock: 8, unit: 'kotak', accent: '#1D4ED8' },
      { id: 'prd_06', code: '8998899110045', name: 'Le Minerale 1500ml', category: 'Minuman', buyPrice: 4500, sellPrice: 6500, stock: 18, minStock: 6, unit: 'botol', accent: '#1D4ED8' },
      { id: 'prd_07', code: '8992761144023', name: 'Floridina Orange 350ml', category: 'Minuman', buyPrice: 2700, sellPrice: 4000, stock: 0, minStock: 10, unit: 'botol', accent: '#B45309' },

      // Makanan Ringan (7)
      { id: 'prd_08', code: '8990800100112', name: 'Indomie Goreng Original 85g', category: 'Makanan Ringan', buyPrice: 2700, sellPrice: 3500, stock: 64, minStock: 20, unit: 'bungkus', accent: '#DC2626' },
      { id: 'prd_09', code: '8996001600206', name: 'Beng-Beng Wafer Caramel 25g', category: 'Makanan Ringan', buyPrice: 1800, sellPrice: 2500, stock: 42, minStock: 12, unit: 'pcs', accent: '#B45309' },
      { id: 'prd_10', code: '8992745120036', name: 'Chitato Sapi Panggang 68g', category: 'Makanan Ringan', buyPrice: 8900, sellPrice: 12000, stock: 15, minStock: 6, unit: 'bungkus', accent: '#DC2626' },
      { id: 'prd_11', code: '8992760221015', name: 'Oreo Original 119g', category: 'Makanan Ringan', buyPrice: 7800, sellPrice: 10500, stock: 19, minStock: 6, unit: 'pack', accent: '#1D4ED8' },
      { id: 'prd_12', code: '8996001305026', name: 'Roma Malkist Crackers 135g', category: 'Makanan Ringan', buyPrice: 6500, sellPrice: 9000, stock: 5, minStock: 8, unit: 'bungkus', accent: '#B45309' },
      { id: 'prd_13', code: '8992775210019', name: 'SilverQueen Chunky Bar 95g', category: 'Makanan Ringan', buyPrice: 19500, sellPrice: 25000, stock: 11, minStock: 5, unit: 'pcs', accent: '#B45309' },
      { id: 'prd_14', code: '8992761151090', name: 'Kusuka Keripik Singkong Balado 60g', category: 'Makanan Ringan', buyPrice: 4800, sellPrice: 7000, stock: 21, minStock: 6, unit: 'bungkus', accent: '#DC2626' },

      // Kebutuhan Harian (6)
      { id: 'prd_15', code: '8998866200317', name: 'Minyak Goreng Bimoli 1L', category: 'Kebutuhan Harian', buyPrice: 16200, sellPrice: 19500, stock: 24, minStock: 8, unit: 'pouch', accent: '#B45309' },
      { id: 'prd_16', code: '8991906101015', name: 'Gula Pasir Gulaku Premium 1kg', category: 'Kebutuhan Harian', buyPrice: 15500, sellPrice: 18500, stock: 20, minStock: 8, unit: 'pack', accent: '#15803D' },
      { id: 'prd_17', code: '8999999520114', name: 'Sabun Lifebuoy Total 10 110g', category: 'Kebutuhan Harian', buyPrice: 3600, sellPrice: 5000, stock: 30, minStock: 10, unit: 'pcs', accent: '#DC2626' },
      { id: 'prd_18', code: '8999999041121', name: 'Pasta Gigi Pepsodent 190g', category: 'Kebutuhan Harian', buyPrice: 11500, sellPrice: 15000, stock: 6, minStock: 8, unit: 'tube', accent: '#1D4ED8' },
      { id: 'prd_19', code: '8993175530016', name: 'Sunlight Jeruk Nipis 650ml', category: 'Kebutuhan Harian', buyPrice: 12800, sellPrice: 16500, stock: 16, minStock: 6, unit: 'pouch', accent: '#15803D' },
      { id: 'prd_20', code: '8992696401112', name: 'Tisu Wajah Paseo Smart 250s', category: 'Kebutuhan Harian', buyPrice: 11000, sellPrice: 14500, stock: 14, minStock: 5, unit: 'pack', accent: '#1D4ED8' },
    ];

    const stockMovements = [
      { id: 'stk_01', date: daysAgoIso(14, 9, 10), productId: 'prd_01', type: 'Stok Masuk', qty: 48, balanceAfter: 60, unitCost: 2800, supplier: 'PT Tirta Investama Distribusi', note: 'Restok mingguan galon & botol' },
      { id: 'stk_02', date: daysAgoIso(13, 10, 30), productId: 'prd_08', type: 'Stok Masuk', qty: 80, balanceAfter: 80, unitCost: 2700, supplier: 'PT Indomarco Adi Prima', note: 'Pengiriman 2 dus Indomie' },
      { id: 'stk_03', date: daysAgoIso(11, 14, 20), productId: 'prd_15', type: 'Stok Masuk', qty: 24, balanceAfter: 30, unitCost: 16200, supplier: 'CV Sumber Makmur Sembako', note: 'Faktur #SM-2041' },
      { id: 'stk_04', date: daysAgoIso(10, 11, 5), productId: 'prd_16', type: 'Stok Masuk', qty: 24, balanceAfter: 24, unitCost: 15500, supplier: 'CV Sumber Makmur Sembako', note: 'Pengiriman gula 1 dus' },
      { id: 'stk_05', date: daysAgoIso(9, 15, 45), productId: 'prd_02', type: 'Stok Masuk', qty: 36, balanceAfter: 42, unitCost: 2900, supplier: 'PT Mayora Distributor', note: 'Restok minuman dingin' },
      { id: 'stk_06', date: daysAgoIso(8, 13, 15), productId: 'prd_09', type: 'Stok Masuk', qty: 48, balanceAfter: 50, unitCost: 1800, supplier: 'PT Mayora Distributor', note: '2 box Beng-Beng' },
      { id: 'stk_07', date: daysAgoIso(6, 16, 40), productId: 'prd_19', type: 'Stok Masuk', qty: 18, balanceAfter: 20, unitCost: 12800, supplier: 'PT Unilever Indonesia Tbk', note: 'Kiriman rutin mingguan' },
      { id: 'stk_08', date: daysAgoIso(5, 11, 20), productId: 'prd_07', type: 'Penyesuaian', qty: -2, balanceAfter: 0, unitCost: 2700, supplier: '', note: 'Rusak: tutup botol penyok saat bongkar muat' },
      { id: 'stk_09', date: daysAgoIso(4, 9, 45), productId: 'prd_13', type: 'Stok Masuk', qty: 12, balanceAfter: 14, unitCost: 19500, supplier: 'PT Ceres Distributor', note: 'Stok cokelat akhir pekan' },
      { id: 'stk_10', date: daysAgoIso(2, 10, 15), productId: 'prd_20', type: 'Stok Masuk', qty: 18, balanceAfter: 18, unitCost: 11000, supplier: 'CV Kertas Bersih', note: 'Restok tisu Paseo' },
      { id: 'stk_11', date: daysAgoIso(1, 17, 10), productId: 'prd_12', type: 'Penyesuaian', qty: -1, balanceAfter: 5, unitCost: 6500, supplier: '', note: 'Kedaluwarsa: 1 bungkus ditarik dari rak' },
    ];

    const transactions = [
      {
        id: 'trx_01',
        receiptNo: 'INV-20261202-001',
        date: daysAgoIso(6, 10, 22),
        source: 'Kasir',
        paymentMethod: 'Tunai',
        customerName: 'Pelanggan Umum',
        items: [
          { productId: 'prd_15', name: 'Minyak Goreng Bimoli 1L', qty: 2, sellPrice: 19500, buyPrice: 16200 },
          { productId: 'prd_16', name: 'Gula Pasir Gulaku Premium 1kg', qty: 2, sellPrice: 18500, buyPrice: 15500 },
          { productId: 'prd_08', name: 'Indomie Goreng Original 85g', qty: 5, sellPrice: 3500, buyPrice: 2700 },
        ],
        subtotal: 93500,
        discountType: 'nominal',
        discountInput: 0,
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 93500,
        paidAmount: 100000,
        changeAmount: 6500,
      },
      {
        id: 'trx_02',
        receiptNo: 'INV-20261203-002',
        date: daysAgoIso(5, 14, 15),
        source: 'Kasir',
        paymentMethod: 'QRIS',
        customerName: 'Pelanggan Umum',
        items: [
          { productId: 'prd_03', name: 'Pocari Sweat 500ml', qty: 4, sellPrice: 8000, buyPrice: 5800 },
          { productId: 'prd_10', name: 'Chitato Sapi Panggang 68g', qty: 3, sellPrice: 12000, buyPrice: 8900 },
          { productId: 'prd_13', name: 'SilverQueen Chunky Bar 95g', qty: 2, sellPrice: 25000, buyPrice: 19500 },
        ],
        subtotal: 118000,
        discountType: 'nominal',
        discountInput: 0,
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 118000,
        paidAmount: 118000,
        changeAmount: 0,
      },
      {
        id: 'trx_03',
        receiptNo: 'INV-20261204-003',
        date: daysAgoIso(4, 16, 48),
        source: 'Chat',
        paymentMethod: 'Transfer',
        customerName: 'Ibu Ratna Dewi',
        items: [
          { productId: 'prd_19', name: 'Sunlight Jeruk Nipis 650ml', qty: 2, sellPrice: 16500, buyPrice: 12800 },
          { productId: 'prd_20', name: 'Tisu Wajah Paseo Smart 250s', qty: 3, sellPrice: 14500, buyPrice: 11000 },
          { productId: 'prd_17', name: 'Sabun Lifebuoy Total 10 110g', qty: 4, sellPrice: 5000, buyPrice: 3600 },
        ],
        subtotal: 96500,
        discountType: 'nominal',
        discountInput: 0,
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 96500,
        paidAmount: 96500,
        changeAmount: 0,
      },
      {
        id: 'trx_04',
        receiptNo: 'INV-20261205-004',
        date: daysAgoIso(3, 11, 35),
        source: 'Kasir',
        paymentMethod: 'Tunai',
        customerName: 'Pelanggan Umum',
        items: [
          { productId: 'prd_01', name: 'Aqua Air Mineral 600ml', qty: 12, sellPrice: 4000, buyPrice: 2800 },
          { productId: 'prd_02', name: 'Teh Pucuk Harum 350ml', qty: 6, sellPrice: 4500, buyPrice: 2900 },
          { productId: 'prd_09', name: 'Beng-Beng Wafer Caramel 25g', qty: 10, sellPrice: 2500, buyPrice: 1800 },
        ],
        subtotal: 100000,
        discountType: 'nominal',
        discountInput: 0,
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 100000,
        paidAmount: 100000,
        changeAmount: 0,
      },
      {
        id: 'trx_05',
        receiptNo: 'INV-20261206-005',
        date: daysAgoIso(2, 15, 20),
        source: 'Kasir',
        paymentMethod: 'Kartu',
        customerName: 'Pelanggan Umum',
        items: [
          { productId: 'prd_15', name: 'Minyak Goreng Bimoli 1L', qty: 3, sellPrice: 19500, buyPrice: 16200 },
          { productId: 'prd_18', name: 'Pasta Gigi Pepsodent 190g', qty: 2, sellPrice: 15000, buyPrice: 11500 },
          { productId: 'prd_11', name: 'Oreo Original 119g', qty: 4, sellPrice: 10500, buyPrice: 7800 },
        ],
        subtotal: 130500,
        discountType: 'nominal',
        discountInput: 5000,
        discountAmount: 5000,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 125500,
        paidAmount: 125500,
        changeAmount: 0,
      },
      {
        id: 'trx_06',
        receiptNo: 'INV-20261207-006',
        date: daysAgoIso(1, 18, 5),
        source: 'Kasir',
        paymentMethod: 'QRIS',
        customerName: 'Pelanggan Umum',
        items: [
          { productId: 'prd_05', name: 'Ultra Milk Full Cream 250ml', qty: 6, sellPrice: 7000, buyPrice: 4900 },
          { productId: 'prd_08', name: 'Indomie Goreng Original 85g', qty: 10, sellPrice: 3500, buyPrice: 2700 },
          { productId: 'prd_14', name: 'Kusuka Keripik Singkong Balado 60g', qty: 4, sellPrice: 7000, buyPrice: 4800 },
        ],
        subtotal: 105000,
        discountType: 'nominal',
        discountInput: 0,
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 105000,
        paidAmount: 105000,
        changeAmount: 0,
      },
      {
        id: 'trx_07',
        receiptNo: 'INV-20261208-007',
        date: daysAgoIso(0, 9, 12),
        source: 'Kasir',
        paymentMethod: 'Tunai',
        customerName: 'Pelanggan Umum',
        items: [
          { productId: 'prd_01', name: 'Aqua Air Mineral 600ml', qty: 4, sellPrice: 4000, buyPrice: 2800 },
          { productId: 'prd_04', name: 'Kopi Good Day Cappuccino 250ml', qty: 3, sellPrice: 6500, buyPrice: 4600 },
          { productId: 'prd_08', name: 'Indomie Goreng Original 85g', qty: 6, sellPrice: 3500, buyPrice: 2700 },
        ],
        subtotal: 56500,
        discountType: 'nominal',
        discountInput: 0,
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 56500,
        paidAmount: 60000,
        changeAmount: 3500,
      },
      {
        id: 'trx_08',
        receiptNo: 'INV-20261208-008',
        date: daysAgoIso(0, 11, 40),
        source: 'Kasir',
        paymentMethod: 'QRIS',
        customerName: 'Pelanggan Umum',
        items: [
          { productId: 'prd_15', name: 'Minyak Goreng Bimoli 1L', qty: 2, sellPrice: 19500, buyPrice: 16200 },
          { productId: 'prd_16', name: 'Gula Pasir Gulaku Premium 1kg', qty: 1, sellPrice: 18500, buyPrice: 15500 },
          { productId: 'prd_13', name: 'SilverQueen Chunky Bar 95g', qty: 1, sellPrice: 25000, buyPrice: 19500 },
        ],
        subtotal: 82500,
        discountType: 'nominal',
        discountInput: 0,
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 11,
        taxAmount: 0,
        total: 82500,
        paidAmount: 82500,
        changeAmount: 0,
      },
    ];

    const openPOs = [
      {
        id: 'po_01',
        title: 'Beras Pandan Wangi Cianjur 5kg (Panen Baru)',
        category: 'Kebutuhan Harian',
        unit: 'karung',
        buyPrice: 66000,
        price: 78000,
        dpType: 'nominal',
        dpValue: 25000,
        quota: 25,
        closeDate: daysAheadDate(5),
        etaDate: daysAheadDate(8),
        status: 'Dibuka',
        description: 'Beras pulen wangi langsung dari penggilingan Cianjur, kemasan karung 5kg.',
        accent: '#15803D',
        image: '',
        linkedProductId: null,
        orders: [
          { id: 'poo_01', customerName: 'Ibu Siti Aminah', phone: '081234567801', qty: 3, dpPaid: 75000, remaining: 159000, status: 'DP', source: 'Chat', createdAt: daysAgoIso(2, 13, 20) },
          { id: 'poo_02', customerName: 'Pak Hendra Wijaya', phone: '081398765432', qty: 2, dpPaid: 156000, remaining: 0, status: 'Lunas', source: 'Manual', createdAt: daysAgoIso(1, 10, 5) },
          { id: 'poo_03', customerName: 'Bu Nadia Kusuma', phone: '085611223344', qty: 4, dpPaid: 100000, remaining: 212000, status: 'DP', source: 'Manual', createdAt: daysAgoIso(1, 16, 40) },
          { id: 'poo_04', customerName: 'Pak Bagus Santoso', phone: '081288990011', qty: 5, dpPaid: 125000, remaining: 265000, status: 'DP', source: 'Chat', createdAt: daysAgoIso(0, 9, 50) },
        ],
      },
      {
        id: 'po_02',
        title: 'Paket Sirup Marjan & Biskuit Kaleng Khong Guan',
        category: 'Makanan Ringan',
        unit: 'paket',
        buyPrice: 74000,
        price: 89000,
        dpType: 'percent',
        dpValue: 30,
        quota: 15,
        closeDate: daysAheadDate(7),
        etaDate: daysAheadDate(11),
        status: 'Dibuka',
        description: 'Paket hemat 1 botol Sirup Marjan Cocopandan + 1 kaleng Khong Guan Assorted 650g.',
        accent: '#DC2626',
        image: '',
        linkedProductId: null,
        orders: [
          { id: 'poo_05', customerName: 'Ibu Rina Marlina', phone: '081900112233', qty: 2, dpPaid: 53400, remaining: 124600, status: 'DP', source: 'Manual', createdAt: daysAgoIso(2, 15, 10) },
          { id: 'poo_06', customerName: 'Mas Dimas Pratama', phone: '082133445566', qty: 3, dpPaid: 80100, remaining: 186900, status: 'DP', source: 'Chat', createdAt: daysAgoIso(0, 10, 15) },
        ],
      },
    ];

    const chats = [
      {
        id: 'cht_01',
        customerName: 'Ibu Siti Aminah',
        phone: '081234567801',
        address: 'Jl. Melati No. 14, RT 03',
        unreadCount: 2,
        lastMessageAt: daysAgoIso(0, 12, 32),
        draftItems: [
          { type: 'product', productId: 'prd_15', name: 'Minyak Goreng Bimoli 1L', price: 19500, qty: 2 },
          { type: 'product', productId: 'prd_16', name: 'Gula Pasir Gulaku Premium 1kg', price: 18500, qty: 2 },
        ],
        messages: [
          { id: 'msg_01', sender: 'customer', type: 'text', text: 'Selamat siang Mbak, Minyak Bimoli 1L dan Gulaku 1kg masih ready?', time: daysAgoIso(0, 12, 20) },
          { id: 'msg_02', sender: 'admin', type: 'text', text: 'Siang Bu Siti, keduanya masih ready ya Bu. Berikut detail produknya:', time: daysAgoIso(0, 12, 24) },
          { id: 'msg_03', sender: 'admin', type: 'product', productId: 'prd_15', time: daysAgoIso(0, 12, 24) },
          { id: 'msg_04', sender: 'customer', type: 'text', text: 'Oke saya pesan Bimoli 1L 2 pouch sama Gulaku 1kg 2 pack ya.', time: daysAgoIso(0, 12, 30) },
          { id: 'msg_05', sender: 'customer', type: 'text', text: 'Nanti saya ambil jam 3 sore, bisa disiapkan dulu?', time: daysAgoIso(0, 12, 32) },
        ],
      },
      {
        id: 'cht_02',
        customerName: 'Mas Dimas Pratama',
        phone: '082133445566',
        address: 'Komplek Griya Asri Blok C2',
        unreadCount: 1,
        lastMessageAt: daysAgoIso(0, 11, 55),
        draftItems: [
          { type: 'product', productId: 'prd_03', name: 'Pocari Sweat 500ml', price: 8000, qty: 3 },
          { type: 'product', productId: 'prd_08', name: 'Indomie Goreng Original 85g', price: 3500, qty: 10 },
        ],
        messages: [
          { id: 'msg_06', sender: 'customer', type: 'text', text: 'Halo kak, mau order Pocari 500ml 3 botol + Indomie Goreng 10 bungkus. Ada ongkir ke Griya Asri?', time: daysAgoIso(0, 11, 55) },
        ],
      },
      {
        id: 'cht_03',
        customerName: 'Ibu Rina Marlina',
        phone: '081900112233',
        address: 'Jl. Kenanga Barat No. 8',
        unreadCount: 0,
        lastMessageAt: daysAgoIso(1, 16, 15),
        draftItems: [],
        messages: [
          { id: 'msg_07', sender: 'customer', type: 'text', text: 'Kak, untuk Open PO Beras Pandan Wangi 5kg estimasi datang kapan ya?', time: daysAgoIso(1, 16, 5) },
          { id: 'msg_08', sender: 'admin', type: 'text', text: 'Halo Bu Rina, estimasi beras datang sekitar 8 hari lagi. DP minimal Rp 25.000 per karung. Mau ikut PO berapa karung Bu?', time: daysAgoIso(1, 16, 12) },
          { id: 'msg_09', sender: 'customer', type: 'text', text: 'Siap kak, saya kabari lagi nanti malam jumlah pastinya ya.', time: daysAgoIso(1, 16, 15) },
        ],
      },
    ];

    const settings = {
      storeName: 'Toko Sembako Maju',
      storeAddress: 'Jl. Merdeka No. 48, Kec. Sukajadi, Bandung',
      storePhone: '022-7204411',
      storeWhatsapp: '081234567890',
      taxRate: 11,
      receiptFooter: 'Terima kasih telah berbelanja. Barang yang sudah dibeli tidak dapat ditukar.',
      receiptWidth: '58',
      quickReplies: [
        { id: 'qr_01', title: 'Salam Pembuka', text: 'Halo Kak, terima kasih sudah menghubungi Toko Sembako Maju. Ada yang bisa kami bantu?' },
        { id: 'qr_02', title: 'Info Rekening', text: 'Untuk pembayaran transfer silakan ke BCA 1234567890 a.n. Toko Sembako Maju atau QRIS toko. Mohon kirim bukti transfer ya Kak.' },
        { id: 'qr_03', title: 'Info Ongkir', text: 'Pengiriman area dalam kota Rp 5.000 (gratis ongkir minimal belanja Rp 100.000). Bisa juga ambil langsung di toko.' },
        { id: 'qr_04', title: 'Pesanan Siap', text: 'Pesanan Kakak sudah kami siapkan dan siap diambil di kasir atau dikirim kurir.' },
      ],
      supabaseUrl: 'https://vwqkzeltbddzbxmbtflf.supabase.co',
      supabaseAnonKey: 'sb_publishable_blsLUozpT1l41JCaY6ujVw_XJjdXbzs',
    };

    return {
      products,
      stockMovements,
      transactions,
      openPOs,
      chats,
      settings,
    };
  }

  return { createInitialState };
})();

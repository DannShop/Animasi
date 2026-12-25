/**
 * ============================================================
 *  DS DIGITAL STUDIO — SUMBER DATA TERPUSAT (SINGLE SOURCE)
 *  Disinkronkan 100% dengan ANIMASI.xlsx (18 Reguler + 6 AJP)
 *  Kode Akun: 3 digit kebijakan perusahaan (111 - 516)
 * ============================================================
 */

window.DS_DATA = {
  meta: {
    brandShort: "DS Studio",
    brandTop: "DS Digital",
    brandBottom: "Studio",
    period: "Desember 2026",
    course: "Pengantar Akuntansi",
    entityType: "Jasa Photography",
    team: [
      { name: "Anggota 1 (Wildan)", role: "Project Lead · Accounting Engine & Web" },
      { name: "Anggota 2 (Ratu)", role: "Scriptwriter & Storyboarder" },
      { name: "Anggota 3 (Lasiyani)", role: "Visual Architect (Canva)" },
      { name: "Anggota 4 (Fatir)", role: "Audio Producer & Video Editor" }
    ]
  },

  // Bagan Akun (Chart of Accounts) — 18 Akun (Kode 3 Digit sesuai ANIMASI.xlsx)
  coa: [
    { code: "111", name: "Kas", group: "Aset", normal: "D", desc: "Uang tunai di tangan dan rekening operasional studio." },
    { code: "112", name: "Piutang Usaha", group: "Aset", normal: "D", desc: "Tagihan kepada klien atas jasa fotografi yang sudah selesai." },
    { code: "113", name: "Perlengkapan Studio", group: "Aset", normal: "D", desc: "Kertas foto, bingkai, properti wisuda, dan tinta printer." },
    { code: "114", name: "Sewa Dibayar di Muka", group: "Aset", normal: "D", desc: "Pembayaran sewa ruko studio untuk masa 6 bulan." },
    { code: "121", name: "Peralatan Studio", group: "Aset", normal: "D", desc: "Kamera, lensa, lighting, softbox, dan stand backdrop." },
    { code: "122", name: "Akumulasi Penyusutan Peralatan", group: "Aset", normal: "K", desc: "Akun kontra-aset pengurang nilai buku peralatan (umur 4 tahun)." },
    { code: "211", name: "Utang Usaha", group: "Liabilitas", normal: "K", desc: "Kewajiban atas pembelian peralatan dan perlengkapan kredit." },
    { code: "212", name: "Pendapatan Diterima di Muka", group: "Liabilitas", normal: "K", desc: "Uang muka paket pre-wedding dan liputan wisuda dari pelanggan." },
    { code: "213", name: "Utang Gaji", group: "Liabilitas", normal: "K", desc: "Gaji fotografer dan asisten yang masih harus dibayar." },
    { code: "311", name: "Modal", group: "Ekuitas", normal: "K", desc: "Modal pemilik DS Digital Studio." },
    { code: "312", name: "Prive", group: "Ekuitas", normal: "D", desc: "Penarikan kas oleh pemilik untuk keperluan pribadi." },
    { code: "411", name: "Pendapatan Jasa", group: "Pendapatan", normal: "K", desc: "Hasil jasa foto keluarga, wisuda, katalog produk, dan kostum." },
    { code: "511", name: "Beban Gaji", group: "Beban", normal: "D", desc: "Gaji fotografer dan asisten studio." },
    { code: "512", name: "Beban Iklan", group: "Beban", normal: "D", desc: "Biaya iklan paket foto wisuda di media sosial." },
    { code: "513", name: "Beban Utility", group: "Beban", normal: "D", desc: "Beban listrik, air, dan internet bulan berjalan." },
    { code: "514", name: "Beban Sewa", group: "Beban", normal: "D", desc: "Alokasi sewa ruko studio yang terpakai bulan ini." },
    { code: "515", name: "Beban Perlengkapan", group: "Beban", normal: "D", desc: "Nilai perlengkapan studio yang habis terpakai." },
    { code: "516", name: "Beban Penyusutan", group: "Beban", normal: "D", desc: "Penyusutan peralatan studio (Rp24.000.000 / 48 bulan)." }
  ],

  // 18 Transaksi Reguler (nssp Debit = Kredit: Rp81.000.000)
  regularTx: [
    {
      id: "T-01", date: "2026-12-01", category: "Ekuitas",
      desc: "Pemilik menyetorkan modal awal berupa uang tunai Rp35.000.000 dan peralatan kamera serta lensa senilai Rp18.000.000",
      lines: [
        { code: "111", debit: 35000000, credit: 0 },
        { code: "121", debit: 18000000, credit: 0 },
        { code: "311", debit: 0, credit: 53000000 }
      ]
    },
    {
      id: "T-02", date: "2026-12-02", category: "Aset",
      desc: "Membeli peralatan studio (lighting, softbox, stand backdrop) Rp6.000.000; tunai Rp2.000.000, sisanya kredit",
      lines: [
        { code: "121", debit: 6000000, credit: 0 },
        { code: "111", debit: 0, credit: 2000000 },
        { code: "211", debit: 0, credit: 4000000 }
      ]
    },
    {
      id: "T-03", date: "2026-12-04", category: "Aset",
      desc: "Membayar sewa ruko untuk ruang studio selama 6 bulan ke depan secara tunai",
      lines: [
        { code: "114", debit: 9000000, credit: 0 },
        { code: "111", debit: 0, credit: 9000000 }
      ]
    },
    {
      id: "T-04", date: "2026-12-06", category: "Aset",
      desc: "Membeli perlengkapan (kertas foto, bingkai, properti wisuda, tinta printer) secara kredit",
      lines: [
        { code: "113", debit: 2400000, credit: 0 },
        { code: "211", debit: 0, credit: 2400000 }
      ]
    },
    {
      id: "T-05", date: "2026-12-08", category: "Kas Masuk",
      desc: "Menerima pendapatan jasa foto keluarga dan pas foto secara tunai",
      lines: [
        { code: "111", debit: 3500000, credit: 0 },
        { code: "411", debit: 0, credit: 3500000 }
      ]
    },
    {
      id: "T-06", date: "2026-12-10", category: "Beban",
      desc: "Membayar biaya iklan paket foto wisuda di media sosial secara tunai",
      lines: [
        { code: "512", debit: 800000, credit: 0 },
        { code: "111", debit: 0, credit: 800000 }
      ]
    },
    {
      id: "T-07", date: "2026-12-12", category: "Kas Masuk",
      desc: "Menyelesaikan jasa foto wisuda grup dan outdoor Rp6.000.000; tunai Rp4.000.000, sisanya piutang",
      lines: [
        { code: "111", debit: 4000000, credit: 0 },
        { code: "112", debit: 2000000, credit: 0 },
        { code: "411", debit: 0, credit: 6000000 }
      ]
    },
    {
      id: "T-08", date: "2026-12-13", category: "Aset",
      desc: "Membeli kertas foto ukuran besar dan kotak album secara tunai",
      lines: [
        { code: "113", debit: 600000, credit: 0 },
        { code: "111", debit: 0, credit: 600000 }
      ]
    },
    {
      id: "T-09", date: "2026-12-15", category: "Kas Masuk",
      desc: "Menerima uang muka paket pre-wedding dan liputan wisuda dari pelanggan",
      lines: [
        { code: "111", debit: 4500000, credit: 0 },
        { code: "212", debit: 0, credit: 4500000 }
      ]
    },
    {
      id: "T-10", date: "2026-12-18", category: "Pendapatan",
      desc: "Menyelesaikan jasa fotografi katalog produk untuk toko daring secara kredit",
      lines: [
        { code: "112", debit: 3500000, credit: 0 },
        { code: "411", debit: 0, credit: 3500000 }
      ]
    },
    {
      id: "T-11", date: "2026-12-20", category: "Kas Keluar",
      desc: "Membayar sebagian utang atas pembelian perlengkapan tanggal 6",
      lines: [
        { code: "211", debit: 1400000, credit: 0 },
        { code: "111", debit: 0, credit: 1400000 }
      ]
    },
    {
      id: "T-12", date: "2026-12-21", category: "Kas Masuk",
      desc: "Menerima pelunasan piutang atas jasa tanggal 12",
      lines: [
        { code: "111", debit: 2000000, credit: 0 },
        { code: "112", debit: 0, credit: 2000000 }
      ]
    },
    {
      id: "T-13", date: "2026-12-23", category: "Kas Masuk",
      desc: "Menerima pendapatan jasa foto wisuda perorangan beserta cetak dan editing secara tunai",
      lines: [
        { code: "111", debit: 5000000, credit: 0 },
        { code: "411", debit: 0, credit: 5000000 }
      ]
    },
    {
      id: "T-14", date: "2026-12-25", category: "Kas Keluar",
      desc: "Membayar sebagian utang atas pembelian peralatan tanggal 2",
      lines: [
        { code: "211", debit: 2000000, credit: 0 },
        { code: "111", debit: 0, credit: 2000000 }
      ]
    },
    {
      id: "T-15", date: "2026-12-27", category: "Beban",
      desc: "Membayar beban listrik, air, dan internet bulan berjalan",
      lines: [
        { code: "513", debit: 900000, credit: 0 },
        { code: "111", debit: 0, credit: 900000 }
      ]
    },
    {
      id: "T-16", date: "2026-12-28", category: "Kas Masuk",
      desc: "Menerima pendapatan jasa foto studio reguler dan penyewaan kostum secara tunai",
      lines: [
        { code: "111", debit: 2500000, credit: 0 },
        { code: "411", debit: 0, credit: 2500000 }
      ]
    },
    {
      id: "T-17", date: "2026-12-29", category: "Beban",
      desc: "Membayar gaji fotografer dan asisten studio untuk tanggal 1-26 Desember",
      lines: [
        { code: "511", debit: 3600000, credit: 0 },
        { code: "111", debit: 0, credit: 3600000 }
      ]
    },
    {
      id: "T-18", date: "2026-12-31", category: "Ekuitas",
      desc: "Pemilik mengambil uang kas untuk keperluan pribadi (Prive)",
      lines: [
        { code: "312", debit: 1500000, credit: 0 },
        { code: "111", debit: 0, credit: 1500000 }
      ]
    }
  ],

  // 6 Jurnal Penyesuaian (Total AJP: Rp8.800.000 -> NSD: Rp83.900.000)
  adjTx: [
    {
      id: "AJP-01", date: "2026-12-31", category: "AJP",
      desc: "Penyesuaian sewa ruko terpakai Desember (1/6 x Rp9.000.000)",
      lines: [
        { code: "514", debit: 1500000, credit: 0 },
        { code: "114", debit: 0, credit: 1500000 }
      ]
    },
    {
      id: "AJP-02", date: "2026-12-31", category: "AJP",
      desc: "Pemakaian perlengkapan studio (sisa fisik akhir Rp1.100.000)",
      lines: [
        { code: "515", debit: 1900000, credit: 0 },
        { code: "113", debit: 0, credit: 1900000 }
      ]
    },
    {
      id: "AJP-03", date: "2026-12-31", category: "AJP",
      desc: "Penyusutan peralatan studio (Rp24.000.000 / 4 tahun / 12 bulan)",
      lines: [
        { code: "516", debit: 500000, credit: 0 },
        { code: "122", debit: 0, credit: 500000 }
      ]
    },
    {
      id: "AJP-04", date: "2026-12-31", category: "AJP",
      desc: "Pengakuan pendapatan dari uang muka tanggal 15 yang sudah selesai dikerjakan",
      lines: [
        { code: "212", debit: 2500000, credit: 0 },
        { code: "411", debit: 0, credit: 2500000 }
      ]
    },
    {
      id: "AJP-05", date: "2026-12-31", category: "AJP",
      desc: "Gaji fotografer dan asisten yang masih harus dibayar sampai akhir bulan",
      lines: [
        { code: "511", debit: 900000, credit: 0 },
        { code: "213", debit: 0, credit: 900000 }
      ]
    },
    {
      id: "AJP-06", date: "2026-12-31", category: "AJP",
      desc: "Jasa foto wisuda universitas selesai dikerjakan tetapi belum ditagih",
      lines: [
        { code: "112", debit: 1500000, credit: 0 },
        { code: "411", debit: 0, credit: 1500000 }
      ]
    }
  ],

  walkthroughScenes: [
    {
      step: "01", label: "Tahap 01 · Brief & Bukti",
      title: "Setiap proyek dimulai dari bukti yang jelas.",
      caption: "Nota sewa, faktur katalog produk, hingga uang muka pre-wedding dikumpulkan sebelum dijurnal.",
      bg: "linear-gradient(135deg, #16243D 0%, #243B63 100%)",
      imageUrl: ""
    },
    {
      step: "02", label: "Tahap 02 · Analisis Transaksi",
      title: "Dua sisi wajib seimbang di setiap langkah.",
      caption: "Prinsip double-entry memastikan total Debit selalu identik dengan Kredit tanpa selisih satu rupiah.",
      bg: "linear-gradient(135deg, #103A3B 0%, #1C5C59 100%)",
      imageUrl: ""
    },
    {
      step: "03", label: "Tahap 03 · Rekonsiliasi Akhir Bulan",
      title: "Enam penyesuaian menyempurnakan laporan.",
      caption: "Sewa, perlengkapan, penyusutan Rp500.000, uang muka, utang gaji, dan piutang pendapatan dicatat presisi.",
      bg: "linear-gradient(135deg, #4B2B23 0%, #8A4426 100%)",
      imageUrl: ""
    },
    {
      step: "04", label: "Tahap 04 · Portal DS Studio",
      title: "Masuk ke buku besar digital yang hidup.",
      caption: "Lanjutkan menggulir untuk menembus layar kerja dan memeriksa seluruh 18 transaksi + 6 AJP.",
      bg: "linear-gradient(135deg, #18233A 0%, #2D4573 100%)",
      imageUrl: ""
    }
  ],

  cycleStages: [
    {
      id: "jurnal", roomId: "jurnal", shortTitle: "Jurnal Umum",
      title: "Jurnal Umum",
      desc: "Pencatatan kronologis 18 transaksi reguler DS Digital Studio selama Desember 2026 dengan validasi Debit = Kredit.",
      bg: "#1B2A4A", accent: "#FF6B4A", icon: "book-open"
    },
    {
      id: "buku-besar", roomId: "buku-besar", shortTitle: "Buku Besar",
      title: "Buku Besar",
      desc: "Pemindahan (posting) setiap mutasi ke 18 akun dengan perhitungan saldo berjalan secara otomatis.",
      bg: "#114B46", accent: "#6EE7B7", icon: "layers"
    },
    {
      id: "nssp", roomId: "nssp", shortTitle: "nssp",
      title: "Neraca Saldo",
      desc: "Ringkasan saldo seluruh akun sebelum penyesuaian (Rp81.000.000).",
      bg: "#274472", accent: "#93C5FD", icon: "scale"
    },
    {
      id: "lajur", roomId: "lajur", shortTitle: "AJP & Lajur",
      title: "Penyesuaian & Lajur",
      desc: "Integrasi 6 jurnal penyesuaian akhir bulan ke dalam Neraca Lajur 10 kolom lengkap.",
      bg: "#9A4320", accent: "#FDE68A", icon: "sliders-horizontal"
    },
    {
      id: "laporan", roomId: "laporan", shortTitle: "Laporan",
      title: "Laporan Keuangan",
      desc: "Tiga laporan inti: Laba Rugi (Rp14.400.000), Perubahan Ekuitas (Rp65.900.000), dan Neraca (Rp71.800.000).",
      bg: "#14533D", accent: "#86EFAC", icon: "bar-chart-3"
    },
    {
      id: "nssp", roomId: "nssp", shortTitle: "Tutup Buku",
      title: "Penutup & NSSP",
      desc: "Penutupan akun nominal (Pendapatan, Beban, Prive) menjadi nol dan penguncian NSSP (Rp72.300.000).",
      bg: "#262344", accent: "#C4B5FD", icon: "lock"
    }
  ],

  floorplanRooms: [
    { id: "bukti", label: "Bukti", sub: "18 Reg + 6 AJP", x: 30, y: 110, w: 112, h: 100, desc: "Ringkasan validasi seluruh dokumen transaksi sumber sebelum masuk ke pembukuan." },
    { id: "jurnal", label: "Jurnal Umum", sub: "Kronologis D/K", x: 175, y: 40, w: 145, h: 100, desc: "Daftar lengkap ayat jurnal reguler dan penyesuaian dengan filter cepat." },
    { id: "buku-besar", label: "Buku Besar", sub: "18 Akun", x: 175, y: 180, w: 145, h: 100, desc: "Pilih akun untuk memantau mutasi Debit, Kredit, dan saldo berjalan (running balance)." },
    { id: "nssp", label: "nssp", sub: "Rp81.000.000", x: 365, y: 110, w: 130, h: 100, desc: "Neraca Saldo Sebelum Penyesuaian untuk memastikan kesetimbangan posting." },
    { id: "lajur", label: "AJP & Lajur", sub: "10 Kolom", x: 540, y: 40, w: 145, h: 100, desc: "Rincian 6 jurnal penyesuaian dan toggle menuju Neraca Lajur 10 kolom." },
    { id: "laporan", label: "3 Laporan", sub: "LR · Ekuitas · Neraca", x: 540, y: 180, w: 145, h: 100, desc: "Laporan Laba Rugi, Perubahan Ekuitas, dan Posisi Keuangan (Aktiva = Pasiva)." },
    { id: "nssp", label: "Tutup Buku", sub: "Jurnal Penutup · NSSP", x: 735, y: 95, w: 230, h: 130, desc: "Simulasi interaktif menutup akun nominal menjadi Rp0 dan memvalidasi NSSP akhir." }
  ]
};
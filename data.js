/**
 * ============================================================
 *  DS DIGITAL STUDIO — SUMBER DATA TERPUSAT (SINGLE SOURCE)
 *  Kalau ada revisi angka, akun, nama tim, atau screenshot Canva,
 *  cukup ubah file ini saja. Seluruh tabel dihitung otomatis!
 * ============================================================
 */

window.DS_DATA = {
  meta: {
    brandShort: "DS Studio",
    brandTop: "DS Digital",
    brandBottom: "Studio",
    period: "Desember 2026",
    course: "Pengantar Akuntansi",
    entityType: "Perusahaan Jasa Digital",
    // Isi nama anggota tim sesuai kelompok lo:
    team: [
      { name: "Anggota 1 (Wildan)", role: "Project Lead · Accounting Engine & Web" },
      { name: "Anggota 2", role: "Scriptwriter & Storyboarder" },
      { name: "Anggota 3", role: "Visual Architect (Canva)" },
      { name: "Anggota 4", role: "Audio Producer & Video Editor" }
    ]
  },

  // Bagan Akun (Chart of Accounts) — 18 Akun
  coa: [
    { code: "1110", name: "Kas", group: "Aset", normal: "D", desc: "Uang tunai di tangan dan rekening operasional studio." },
    { code: "1120", name: "Piutang Usaha", group: "Aset", normal: "D", desc: "Tagihan kepada klien atas jasa yang sudah selesai." },
    { code: "1130", name: "Perlengkapan Studio", group: "Aset", normal: "D", desc: "Kebutuhan habis pakai untuk operasional harian." },
    { code: "1140", name: "Sewa Dibayar di Muka", group: "Aset", normal: "D", desc: "Pembayaran sewa ruang studio di awal periode (6 bulan)." },
    { code: "1210", name: "Peralatan Studio", group: "Aset", normal: "D", desc: "Perangkat kerja seperti komputer, kamera, dan pencahayaan." },
    { code: "1215", name: "Akum. Penyusutan Peralatan", group: "Aset", normal: "K", desc: "Akun kontra-aset pengurang nilai buku peralatan." },
    { code: "2110", name: "Utang Usaha", group: "Liabilitas", normal: "K", desc: "Kewajiban jangka pendek atas pembelian perlengkapan kredit." },
    { code: "2120", name: "Pendapatan Diterima di Muka", group: "Liabilitas", normal: "K", desc: "Uang muka dari klien untuk proyek yang belum selesai." },
    { code: "2130", name: "Utang Gaji", group: "Liabilitas", normal: "K", desc: "Gaji kru akhir bulan yang masih harus dibayar." },
    { code: "3110", name: "Modal Pemilik", group: "Ekuitas", normal: "K", desc: "Investasi awal pemilik ke dalam entitas DS Digital Studio." },
    { code: "3120", name: "Prive", group: "Ekuitas", normal: "D", desc: "Penarikan kas oleh pemilik untuk keperluan pribadi." },
    { code: "4110", name: "Pendapatan Jasa", group: "Pendapatan", normal: "K", desc: "Hasil jasa website, UI/UX, foto produk, dan maintenance." },
    { code: "6110", name: "Beban Gaji", group: "Beban", normal: "D", desc: "Kompensasi kru dan tenaga kerja paruh waktu." },
    { code: "6120", name: "Beban Sewa", group: "Beban", normal: "D", desc: "Alokasi sewa ruang studio yang terpakai bulan ini." },
    { code: "6130", name: "Beban Listrik & Internet", group: "Beban", normal: "D", desc: "Utilitas daya listrik dan koneksi internet studio." },
    { code: "6140", name: "Beban Perlengkapan", group: "Beban", normal: "D", desc: "Nilai perlengkapan studio yang habis terpakai." },
    { code: "6150", name: "Beban Iklan", group: "Beban", normal: "D", desc: "Biaya promosi dan kampanye digital media sosial." },
    { code: "6160", name: "Beban Penyusutan Peralatan", group: "Beban", normal: "D", desc: "Beban penyusutan periodik peralatan studio." }
  ],

  // 12 Transaksi Reguler (NSSB Debit = Kredit: Rp51.500.000)
  regularTx: [
    {
      id: "T-01", date: "2026-12-01", category: "Ekuitas",
      desc: "Setoran modal awal berupa kas Rp22.000.000 dan peralatan studio Rp10.000.000",
      lines: [
        { code: "1110", debit: 22000000, credit: 0 },
        { code: "1210", debit: 10000000, credit: 0 },
        { code: "3110", debit: 0, credit: 32000000 }
      ]
    },
    {
      id: "T-02", date: "2026-12-03", category: "Aset",
      desc: "Pembayaran sewa kantor/studio di muka untuk 6 bulan",
      lines: [
        { code: "1140", debit: 6000000, credit: 0 },
        { code: "1110", debit: 0, credit: 6000000 }
      ]
    },
    {
      id: "T-03", date: "2026-12-05", category: "Aset",
      desc: "Pembelian perlengkapan studio secara kredit",
      lines: [
        { code: "1130", debit: 2500000, credit: 0 },
        { code: "2110", debit: 0, credit: 2500000 }
      ]
    },
    {
      id: "T-04", date: "2026-12-07", category: "Kas Masuk",
      desc: "Penerimaan pendapatan jasa pembuatan website secara tunai",
      lines: [
        { code: "1110", debit: 6500000, credit: 0 },
        { code: "4110", debit: 0, credit: 6500000 }
      ]
    },
    {
      id: "T-05", date: "2026-12-10", category: "Kas Masuk",
      desc: "Penyelesaian jasa desain UI/UX secara kredit (faktur diterbitkan)",
      lines: [
        { code: "1120", debit: 5500000, credit: 0 },
        { code: "4110", debit: 0, credit: 5500000 }
      ]
    },
    {
      id: "T-06", date: "2026-12-12", category: "Beban",
      desc: "Pembayaran beban iklan digital untuk kampanye media sosial",
      lines: [
        { code: "6150", debit: 600000, credit: 0 },
        { code: "1110", debit: 0, credit: 600000 }
      ]
    },
    {
      id: "T-07", date: "2026-12-14", category: "Kas Masuk",
      desc: "Penerimaan uang muka proyek pengembangan web dari klien (belum selesai)",
      lines: [
        { code: "1110", debit: 3000000, credit: 0 },
        { code: "2120", debit: 0, credit: 3000000 }
      ]
    },
    {
      id: "T-08", date: "2026-12-17", category: "Kas Masuk",
      desc: "Penerimaan pelunasan sebagian piutang usaha dari klien UI/UX",
      lines: [
        { code: "1110", debit: 3500000, credit: 0 },
        { code: "1120", debit: 0, credit: 3500000 }
      ]
    },
    {
      id: "T-09", date: "2026-12-19", category: "Beban",
      desc: "Pembayaran sebagian utang usaha atas pembelian perlengkapan",
      lines: [
        { code: "2110", debit: 1000000, credit: 0 },
        { code: "1110", debit: 0, credit: 1000000 }
      ]
    },
    {
      id: "T-10", date: "2026-12-22", category: "Kas Masuk",
      desc: "Pendapatan jasa maintenance dan foto produk secara tunai",
      lines: [
        { code: "1110", debit: 3000000, credit: 0 },
        { code: "4110", debit: 0, credit: 3000000 }
      ]
    },
    {
      id: "T-11", date: "2026-12-26", category: "Beban",
      desc: "Pembayaran gaji kru paruh waktu (Rp2.000.000) serta listrik & internet (Rp800.000)",
      lines: [
        { code: "6110", debit: 2000000, credit: 0 },
        { code: "6130", debit: 800000, credit: 0 },
        { code: "1110", debit: 0, credit: 2800000 }
      ]
    },
    {
      id: "T-12", date: "2026-12-29", category: "Ekuitas",
      desc: "Pengambilan kas oleh pemilik untuk keperluan pribadi (Prive)",
      lines: [
        { code: "3120", debit: 1000000, credit: 0 },
        { code: "1110", debit: 0, credit: 1000000 }
      ]
    }
  ],

  // 5 Jurnal Penyesuaian (Total AJP: Rp4.450.000 -> NSD: Rp52.250.000)
  adjTx: [
    {
      id: "AJP-01", date: "2026-12-31", category: "AJP",
      desc: "Penyesuaian beban sewa terpakai Desember (1/6 x Rp6.000.000)",
      lines: [
        { code: "6120", debit: 1000000, credit: 0 },
        { code: "1140", debit: 0, credit: 1000000 }
      ]
    },
    {
      id: "AJP-02", date: "2026-12-31", category: "AJP",
      desc: "Pemakaian perlengkapan studio (sisa fisik akhir Rp1.800.000)",
      lines: [
        { code: "6140", debit: 700000, credit: 0 },
        { code: "1130", debit: 0, credit: 700000 }
      ]
    },
    {
      id: "AJP-03", date: "2026-12-31", category: "AJP",
      desc: "Penyusutan peralatan studio bulan Desember 2026",
      lines: [
        { code: "6160", debit: 250000, credit: 0 },
        { code: "1215", debit: 0, credit: 250000 }
      ]
    },
    {
      id: "AJP-04", date: "2026-12-31", category: "AJP",
      desc: "Pengakuan pendapatan dari proyek uang muka yang sudah selesai",
      lines: [
        { code: "2120", debit: 2000000, credit: 0 },
        { code: "4110", debit: 0, credit: 2000000 }
      ]
    },
    {
      id: "AJP-05", date: "2026-12-31", category: "AJP",
      desc: "Beban gaji kru akhir bulan yang masih harus dibayar",
      lines: [
        { code: "6110", debit: 500000, credit: 0 },
        { code: "2130", debit: 0, credit: 500000 }
      ]
    }
  ],

  // 4 Adegan Sticky Walkthrough (isi imageUrl jika mau pakai screenshot Canva)
  walkthroughScenes: [
    {
      step: "01", label: "Tahap 01 · Brief & Bukti",
      title: "Setiap proyek dimulai dari bukti yang jelas.",
      caption: "Nota sewa, faktur UI/UX, hingga bukti transfer uang muka dikumpulkan sebelum disentuh jurnal.",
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
      title: "Lima penyesuaian menyempurnakan laporan.",
      caption: "Sewa, perlengkapan, penyusutan Rp250.000, pendapatan diterima di muka, dan utang gaji dicatat presisi.",
      bg: "linear-gradient(135deg, #4B2B23 0%, #8A4426 100%)",
      imageUrl: ""
    },
    {
      step: "04", label: "Tahap 04 · Portal DS Studio",
      title: "Masuk ke buku besar digital yang hidup.",
      caption: "Lanjutkan menggulir untuk menembus layar kerja dan memeriksa seluruh 12 transaksi + 5 AJP.",
      bg: "linear-gradient(135deg, #18233A 0%, #2D4573 100%)",
      imageUrl: ""
    }
  ],

  // 6 Panggung Meja Putar (Background morphing warna!)
  cycleStages: [
    {
      id: "jurnal", roomId: "jurnal", shortTitle: "Jurnal Umum",
      title: "Jurnal Umum",
      desc: "Pencatatan kronologis 12 transaksi reguler DS Digital Studio selama Desember 2026 dengan validasi Debit = Kredit.",
      bg: "#1B2A4A", accent: "#FF6B4A", icon: "book-open"
    },
    {
      id: "buku-besar", roomId: "buku-besar", shortTitle: "Buku Besar",
      title: "Buku Besar",
      desc: "Pemindahan (posting) setiap mutasi ke 18 akun dengan perhitungan saldo berjalan secara otomatis.",
      bg: "#114B46", accent: "#6EE7B7", icon: "layers"
    },
    {
      id: "nssb", roomId: "nssb", shortTitle: "NSSB",
      title: "Neraca Saldo",
      desc: "Ringkasan saldo seluruh akun sebelum penyesuaian — titik verifikasi pertama sebelum akhir periode.",
      bg: "#274472", accent: "#93C5FD", icon: "scale"
    },
    {
      id: "lajur", roomId: "lajur", shortTitle: "AJP & Lajur",
      title: "Penyesuaian & Lajur",
      desc: "Integrasi 5 jurnal penyesuaian akhir bulan ke dalam Neraca Lajur 10 kolom lengkap.",
      bg: "#9A4320", accent: "#FDE68A", icon: "sliders-horizontal"
    },
    {
      id: "laporan", roomId: "laporan", shortTitle: "Laporan",
      title: "Laporan Keuangan",
      desc: "Tiga laporan inti: Laba Rugi, Perubahan Ekuitas, dan Posisi Keuangan (Neraca) yang saling terhubung.",
      bg: "#14533D", accent: "#86EFAC", icon: "bar-chart-3"
    },
    {
      id: "nssp", roomId: "nssp", shortTitle: "Tutup Buku",
      title: "Penutup & NSSP",
      desc: "Penutupan akun nominal (Pendapatan, Beban, Prive) menjadi nol dan penguncian saldo akhir periode.",
      bg: "#262344", accent: "#C4B5FD", icon: "lock"
    }
  ],

  // 7 Ruangan Denah Blueprint 2D SVG
  floorplanRooms: [
    { id: "bukti", label: "Bukti", sub: "12 Reg + 5 AJP", x: 30, y: 110, w: 112, h: 100, desc: "Ringkasan validasi seluruh dokumen transaksi sumber sebelum masuk ke pembukuan." },
    { id: "jurnal", label: "Jurnal Umum", sub: "Kronologis D/K", x: 175, y: 40, w: 145, h: 100, desc: "Daftar lengkap ayat jurnal reguler dan penyesuaian dengan filter cepat." },
    { id: "buku-besar", label: "Buku Besar", sub: "18 Akun", x: 175, y: 180, w: 145, h: 100, desc: "Pilih akun untuk memantau mutasi Debit, Kredit, dan saldo berjalan (running balance)." },
    { id: "nssb", label: "NSSB", sub: "Saldo Awal", x: 365, y: 110, w: 130, h: 100, desc: "Neraca Saldo Sebelum Penyesuaian untuk memastikan kesetimbangan posting." },
    { id: "lajur", label: "AJP & Lajur", sub: "10 Kolom", x: 540, y: 40, w: 145, h: 100, desc: "Rincian 5 jurnal penyesuaian dan toggle menuju Neraca Lajur 10 kolom." },
    { id: "laporan", label: "3 Laporan", sub: "LR · Ekuitas · Neraca", x: 540, y: 180, w: 145, h: 100, desc: "Laporan Laba Rugi, Perubahan Ekuitas, dan Posisi Keuangan (Aktiva = Pasiva)." },
    { id: "nssp", label: "Tutup Buku", sub: "Jurnal Penutup · NSSP", x: 735, y: 95, w: 230, h: 130, desc: "Simulasi interaktif menutup akun nominal menjadi Rp0 dan memvalidasi NSSP akhir." }
  ]
};
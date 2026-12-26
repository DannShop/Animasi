PRD
PRD — DS Digital Studio | Redesign 2.0

Status: Design direction disetujui; siap implementasi bertahap.
Produk: Media pembelajaran dan presentasi siklus akuntansi perusahaan jasa fotografi.
Pemilik produk: Wildan / tim tugas kelompok Pengantar Akuntansi.
Pendekatan: Incremental redesign, bukan pembangunan ulang.
Referensi visual: Natural Minimalism (palet muted forest green, slate blue, sand dan off-white).
Dokumen terkait: ERD.md, AGENTS.md.

1. Tujuan dan batasan

Membuat website existing lebih estetik, tenang, mudah dipelajari dan nyaman dipresentasikan di kelas tanpa mengubah fungsi atau angka akuntansi yang sudah benar. Tampilan harus seperti website biasa yang dirancang dengan baik, bukan dashboard SaaS futuristik, landing page marketing, atau template AI.

Prioritas: keterbacaan data > kemudahan penggunaan > konsistensi visual > animasi.

- Pertahankan HTML5, CSS3, Vanilla JS ES6+, Supabase PostgreSQL/Auth/RPC, SheetJS, Lucide, Vercel tanpa build step.
- Pertahankan brand DS Digital Studio, studi kasus jasa fotografi, anggota kelompok, tanggal/periode serta source data existing.
- Pertahankan URL publik dan /admin/; kompatibilitas data, impor, ekspor dan RPC.
- Tidak memakai React, Next.js, Vue, Tailwind baru, TypeScript, bundler, Three.js, dependency baru, ataupun backend tambahan tanpa persetujuan.
- Tidak membuat fitur baru berupa player khusus, gamifikasi, chat, AI assistant, dashboard analitik tambahan, login publik atau mode terpisah. Audio/voice-over tidak wajib untuk redesign; jangan membuat audio atau mengklaim sinkronisasi tanpa aset yang tersedia.
- Tidak menambah data simulasi, mengganti identitas kelompok, atau mengubah schema production demi estetika.
- Seluruh perbaikan data dan database di bagian 9 dipisahkan dari redesign visual; dikerjakan hanya setelah analisis dampak dan persetujuan apabila mengubah kontrak, data, atau schema.

2. Kondisi existing dan users

File existing	Tanggung jawab
index.html	Struktur halaman publik: hero, storytelling, katalog, simulator, siklus, footer, detail drawer
style.css	CSS publik, motion, responsive, print
app.js	State, accounting engine, render UI, simulator, export CSV, integrasi Supabase
data.js	Dataset lokal default, metadata tim, CoA, transaksi, penyesuaian dan scene
config.js	Konfigurasi Supabase bersama dan factory client
admin/admin.html	Admin login, ringkasan, akun, jurnal, riwayat
admin/admin.css	Style admin termasuk light/dark
admin/admin.js	Auth, baca data, import/preview, edit, backup dan RPC
vercel.json	Rewrite /admin dan /admin/

File admin yang diterima saat audit bernama admin.html/css/js; lokasi aktual di repositori harus diperiksa sebelum perubahan. Path /admin/ pada tabel mengikuti referensi URL existing, bukan perintah memindahkan file.

Pengguna: mahasiswa/dosen sebagai pembaca/presenter tanpa login; admin terautentikasi sebagai pengelola data. Auth saja bukan bukti otorisasi admin (lihat ERD).

3. Desain visual (wajib)

3.1 Design tokens

Gunakan custom properties CSS; terapkan pada public dan admin secara konsisten. Jangan mengganti warna secara global tanpa memeriksa konteks/status. Nilai berikut adalah titik awal yang disetujui secara desain berdasarkan referensi pengguna.

Token	Nilai	Penggunaan
--color-bg	#F7F7F3	Background utama
--color-surface	#FFFFFF	Tabel, panel, drawer
--color-primary	#304C29	CTA, navigasi aktif, identitas
--color-text	#3C3E38	Teks utama
--color-muted	#62655F	Teks sekunder
--color-accent-sand	#9E8D72	Aksen/dekorasi yang tidak kritis
--color-accent-slate	#889FA9	Aksen visual, chart non-status
--color-border	#D4DDE0	Border dan panel sekunder
--color-success	#304C29	Status valid
--color-warning	#92400E	Peringatan
--color-danger	#B42318	Error

Primary button: putih pada forest green. Jangan menggunakan sand atau slate sebagai teks kecil di latar terang tanpa verifikasi kontras. Status debit/kredit bukan sinonim positif/negatif; gunakan label, bukan warna saja. Periksa kontras target WCAG AA 4.5:1 untuk teks biasa, 3:1 untuk teks besar dan komponen UI yang relevan.

Distribusi warna indikatif: sekitar 65% neutral, 20% forest green, 10% slate, 5% sand. Tidak perlu memaksa semua warna muncul dalam satu viewport. Warna status ditambahkan sesuai makna, bukan sebagai dekorasi.

3.2 Typography dan komponen

- Inter (400, 500, 600, 700) untuk semua teks UI. IBM Plex Mono (400/500/600) terbatas pada nominal angka dan kode akun; tabular-nums. Fallback system-ui dan ui-monospace. Satu permintaan keluarga font yang efisien; fallback harus dapat digunakan tanpa jaringan.
- H1 32–40 px desktop, 26–32 px mobile; H2 24–28 px; H3 18–20 px; body 14–16 px; tabel 12–14 px; line-height 1.45–1.65. Bukan hero typography raksasa. Ukuran responsif boleh menggunakan clamp dalam batas wajar.
- Layout konten max-width sekitar 1120–1200 px; gutter 16 px mobile/24–32 px desktop; spacing 4/8/12/16/24/32/48 px. Jarak section sekitar 32–64 px; jangan membuat halaman panjang karena ruang kosong dekoratif.
- Card/panel: radius 8–12 px, border tipis, shadow nihil atau sangat halus. Button radius 8 px, tinggi target sentuh sekitar 44 px. Label asli, singkat, dalam bahasa Indonesia. Kurangi badge dan ikon hanya untuk fungsi.
- Tabel menggunakan struktur HTML semantik; angka rata kanan, akun rata kiri, indent kredit, subtotal/total jelas, border pemisah halus, sticky header bila tabel scroll. Hindari truncation nominal. Full-width horizontal scroll khusus tabel lebar; halaman tidak boleh overflow horizontal.
- Gunakan foto studio fotografi natural hanya jika membantu pengenalan studi kasus; gunakan aset existing atau aset berizin yang disediakan pengguna. Jika belum tersedia, boleh gunakan hero teks saja; jangan impor foto berat atau aset fallback yang menyesatkan. Diagram tetap berbasis data.
- Hindari glassmorphism, glow, neon, gradient dekoratif, pill bertumpuk, bento grid berulang, decorative counters, slogan marketing, teks all caps berlebihan, dan ilustrasi tidak relevan.
- Motion CSS 150–250 ms untuk interaksi, 250–400 ms untuk reveal yang diperlukan. Jangan menambah autoplay, parallax agresif atau scroll hijacking. Pertahankan fungsi storytelling existing dengan motion yang lebih tenang. prefers-reduced-motion harus menyediakan jalur content tetap terbaca.

4. Information architecture public (existing)

Satu halaman, urutan logis existing dipertahankan; navigasi langsung ke section dan tahap. Jangan membuat tiga mode/route aplikasi baru.

Section	Requirement
Header	Brand sederhana, anchor Alur/Transaksi/Simulasi/Siklus Akuntansi, Admin; status balance kecil hanya jika informatif; menu mobile operasional.
Hero	Judul DS Digital Studio, subjudul studi kasus perusahaan jasa, periode, CTA Mulai Siklus & Lihat Laporan. KPI ringkas boleh dipertahankan dari engine (hindari jumlah hardcoded); hapus cincin/orbit dan elemen dekoratif berlebihan.
Walkthrough	Ringkas scene existing dengan caption pendek dan transisi smooth; tombol langsung ke jurnal harus tetap bekerja. Pada mobile dan reduced motion, isi tidak terpotong atau terkunci dalam sticky layout. Tidak perlu player baru.
Katalog	Toggle Transaksi/Bagan Akun, filter existing, jumlah dinamis, kartu/list bersih. Drawer transaksi tampil tanggal, uraian, akun, debit/kredit, dampak PDA; CoA menuju buku besar yang tepat. Tampilkan empty state hasil filter.
Simulator	Pertahankan lima skenario existing, range slider, angka sebelum/sesudah yang jelas, Terapkan ke Semua Laporan dan Reset Awal. Preview tidak mengubah laporan sebelum apply. Gunakan grafik perbandingan yang bermakna, bukan donut aset+laba+beban+liabilitas yang bukan komposisi satu total.
Siklus	Navigasi sebelas tahap ringkas melalui tab/daftar responsif. Tidak wajib sidebar/route baru; gunakan kontrol yang mudah ditemukan, aktif terlihat jelas dan label lengkap. Inspector tampil tahap, deskripsi seperlunya dan data aktual.
Footer	Ringkasan validasi, export CSV, cetak/PDF (scope dijelaskan), reset data & identitas tim existing. Buang wordmark/ornamen oversized.

Anchor dan ID DOM existing perlu dipertahankan atau diperbarui bersamaan dengan seluruh selector terkait. Jangan menambah elemen teks yang hanya mengulangi judul.

5. Tahap akuntansi dan kebutuhan output

ID existing	Tahap	Acceptance
transaksi	Daftar transaksi	Kronologis, tanggal, uraian, seluruh transaksi reguler
pda	Persamaan dasar akuntansi	Aset = liabilitas + ekuitas; pengaruh transaksi per baris
jurnal	Jurnal umum	Format tanggal, nama akun/keterangan, ref, debit, kredit; kelompok ayat dipertahankan
buku-besar	Buku besar	Pilih akun, mutasi, referensi JU/AJP, saldo berjalan
nssb	Neraca saldo sebelum penyesuaian	Saldo debit/kredit, total seimbang
ajp	Jurnal penyesuaian	Tabel format jurnal umum terpisah dari worksheet; 6 AJP default
nsd	Neraca saldo disesuaikan	Saldo setelah AJP; total seimbang
lajur	Worksheet 10 kolom	5 pasang debit/kredit: NSSB, AJP, NSD, L/R, Neraca. Laba/rugi penyeimbang ditempatkan benar.
laporan	Laporan keuangan	Subtab laba rugi, perubahan modal/ekuitas, neraca; judul entitas, periode, subtotal dan total
jp	Jurnal penutup	Ayat penutupan dan simulasi status akun nominal; tidak mengklaim persistensi tutup buku
nssp	Neraca saldo setelah penutupan	Akun riil, modal akhir, total debit/kredit seimbang

Worksheet harus dapat digeser horizontal pada mobile; bila memungkinkan buat sticky kode/nama akun pada desktop, tanpa overlap atau mengganggu scroll. Gunakan grouped headers dua baris. Tidak menyingkat nominal di tabel resmi. Pada laporan, bedakan aset bersih, total NSSP, laba, dan modal; jangan memakai grafik untuk menggantikan tabel wajib.

6. Admin console

Pertahankan login Supabase Auth, tema light/dark existing (light sebagai tampilan utama dengan pilihan dark tetap berjalan), tab ringkasan, akun, jurnal, riwayat, refresh/logout; status konfigurasi, loading/error.

- Login/overview: sederhana, tanpa gradient dekoratif; tema memakai token desain yang sama.
- Ringkasan: KPI yang ada, kesehatan data, import Excel/CSV/JSON, preview, backup, konfirmasi replace, status sukses/gagal.
- Akun: daftar akun, pencarian/edit yang sudah ada; perubahan kode dengan risiko referensi tidak mendapat fitur baru atau jalur bypass.
- Jurnal: daftar dan pencarian, edit transaksi, tampilkan validasi balance dan tombol simpan.
- Riwayat: tabel log dengan metadata existing.
- Jangan mengubah nama tabel, payload RPC, role, kredensial, session handling atau RLS hanya untuk redesign.
- Jangan tampilkan error mentah yang berpotensi mengungkap informasi sensitif ke public.

7. Quality baseline: dataset lokal tervalidasi

Angka di bawah merupakan hasil pengujian engine pada data.js existing. Production dapat berbeda jika admin mengimpor dataset lain. Bukan angka hardcoded untuk tampilan.

Item	Nilai (Rp)
NSSB debit = kredit	81.000.000
AJP debit = kredit	8.800.000
NSD debit = kredit	83.900.000
Pendapatan	24.500.000
Beban	10.100.000
Laba bersih	14.400.000
Modal awal (setoran)	53.000.000
Prive	1.500.000
Modal akhir	65.900.000
Aset bersih	71.800.000
Liabilitas	5.900.000
Liabilitas + ekuitas	71.800.000
NSSP debit = kredit	72.300.000

18 transaksi reguler + 6 penyesuaian, 18 akun, 51 baris jurnal; empat ayat penutup masing-masing balance. Worksheet: L/R total debit=kredit 24.500.000 setelah laba; kolom neraca total debit=kredit 73.800.000 setelah laba (termasuk prive di worksheet). Verifikasi dengan engine sebelum mengandalkan hasil turunan. Skenario regresi: pendapatan +Rp5.000.000 → laba Rp19.400.000, modal Rp70.900.000, aset bersih Rp76.800.000, tetap balance. Reset kembali baseline.

8. Roadmap dan acceptance criteria

1. Baseline: inventaris repository, buat snapshot dan tes engine lokal tanpa koneksi production.
2. Design tokens & public: implementasi warna/font/spacing; header, hero, storytelling, katalog, footer.
3. Inspector & simulator: seluruh 11 tahap tetap dapat dibuka; tabel dan kontrol lebih terbaca; preview/apply/reset tidak berubah secara semantik.
4. Admin: visual login, empat tab dan tema; pertahankan kontrak API, workflow import/backup/edit.
5. Regression & polish: tes semua tahap, responsive 360/390/768/1024/1440 px (tambahkan 320 bila memungkinkan), keyboard, drawer focus/Escape, reduced motion, print, offline fallback, console. No build step.
6. Delivery: laporan perubahan, hasil tes aktual dan temuan tersisa. Tidak deploy atau menyentuh database production tanpa persetujuan.

Definition of done: seluruh fungsi existing tetap bekerja; baseline sama persis; data aktual dari engine; tidak ada horizontal overflow halaman, overlap, teks terlalu kecil/kontras buruk, navigasi buntu, atau error JS; 10 kolom worksheet tetap utuh. Export CSV masih kompatibel. Browser print saat ini mencetak tahap yang aktif bersama konten yang tidak disembunyikan; label dan layout harus jujur. Cetak seluruh paket laporan adalah peningkatan terpisah bila disetujui. Gunakan audit visual desktop/mobile bila browser tersedia; jangan mengklaim pass jika tidak diuji.

9. Temuan engineering (backlog terpisah; bukan mandat rewrite)

- P1 — preview import baru memeriksa total gabungan, perlu balance per transaksi, nominal integer nonnegatif dan satu sisi, CoA/date/type valid. RPC/server enforcement harus diperiksa sebelum perubahan.
- P1 — grouping existing berdasarkan type/tanggal/deskripsi dapat menyatukan transaksi berbeda; transaction identity stabil baru perlu verifikasi kontrak dan rencana migrasi jika dibutuhkan.
- P1 — rename kode akun beberapa operasi terpisah; perubahan atomik perlu desain SQL yang diverifikasi.
- P1 — simulator memiliki batas tetap dan dapat membuat perlengkapan negatif. Skenario harus mengikuti saldo/kemampuan akun; perubahan aturan simulator yang substantif perlu review pengguna.
- P1 — status sumber data lokal vs Supabase belum cukup eksplisit; usulkan indikator sederhana agar fallback tidak disangka data production. Jangan mengubah strategi data tanpa approval bila memengaruhi sumber angka.
- P2 — string periode, angka default HTML, count/kode akun tertentu hardcoded, serta state tutup buku hanya simulasi; tampilkan nilai runtime yang benar, jangan memperkenalkan klaim persistensi.
- P2 — print aktif saja, semantik ARIA/focus, preferensi reduced motion, CSS legacy. Boleh memperbaiki aspek UI yang aman dalam scope dengan tes regresi.
- P2 — pin versi CDN Lucide admin yang masih latest jika versi kompatibel terverifikasi; tidak upgrade library secara diam-diam.
- SQL DDL, RLS, grants, definisi RPC, dan ANIMASI.xlsx belum diberikan. ERD adalah kontrak konseptual dari source, bukan schema production tervalidasi. Minta schema SQL sebelum perubahan database atau audit keamanan definitif.
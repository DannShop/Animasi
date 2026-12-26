AGENTS.md — DS Digital Studio 2.0
Instruksi untuk coding agent yang bekerja di repository ini. Wildan adalah product owner. Tugas utama adalah redesign incremental Natural Minimalism dari website siklus akuntansi existing, bukan membuat aplikasi baru.
1. Read order dan scope
1. Baca file ini dan PRD.md sebelum mengubah kode. PRD.md adalah sumber utama scope, visual tokens, requirements dan acceptance criteria.
2. Baca ERD.md bila task menyentuh data, Supabase, admin, importer atau accounting engine. Status ERD konseptual, bukan DDL tervalidasi.
3. Inventaris repository aktual (git status bila tersedia, struktur folder, DOM IDs, script ordering dan route). Baca source yang relevan saja; jangan menduga path admin dari nama upload. Jika ada instruksi nested, ikuti sesuai cakupannya.
4. Mulai dengan baseline accounting tests dan rencana file yang terdampak. Kerjakan perubahan bertahap. Jangan menulis ulang dokumen ini atau memperluas scope sendiri.
Jika requirement eksplisit terbaru pengguna bertentangan dengan dokumen, ikuti pengguna dan laporkan perubahan scope. Tanyakan hanya jika pilihan berdampak pada fungsi, data, keamanan atau pekerjaan yang tidak dapat dibatalkan. Selain itu gunakan keputusan PRD.
2. Non-negotiable
- Pertahankan HTML/CSS/Vanilla JS ES6+, Supabase existing, SheetJS, Lucide, Vercel zero build step. Tidak memasang framework, bundler, compiler, animation library atau package baru tanpa persetujuan.
- Tidak rebuild, tidak replace seluruh source, tidak migrasi database, tidak mengubah data.js/baseline transaksi, formula, autentikasi atau kontrak RPC demi desain.
- Pertahankan brand, konten studi kasus, anggota tim, sebelas tahap siklus, 18 transaksi reguler + 6 AJP default, import/export dan simulator.
- Jangan menghapus route, DOM ID, anchor, handler, format data atau fitur tanpa menelusuri dan menguji dependensi.
- No new product modes, no new pages/modules beyond existing scope, no dummy data, no placeholder feature buttons. Jangan mengimplementasikan audio/autoplay tanpa aset yang diberikan dan persetujuan.
- Jangan deploy, push, commit, menjalankan DDL, menyentuh production data/auth, atau mengambil tindakan destruktif tanpa diminta. Gunakan fixtures/mocks untuk tes write.
- Pertahankan pekerjaan user yang sudah ada. Jangan reset/overwrite file unrelated; buat diff sekecil yang masuk akal untuk redesign yang disetujui.
3. Design contract (ringkas)
Natural, calm, light-first, consistent, human-designed. Bukan dark fintech/cinematic berlebihan.
- Background #F7F7F3; surface #FFFFFF; primary forest #304C29; charcoal #3C3E38; muted #62655F; slate #889FA9; sand #9E8D72; border #D4DDE0. Semantic success/warning/error tetap jelas.
- Inter untuk UI; IBM Plex Mono untuk angka/kode. Hindari font dekoratif, uppercase berlebihan, heading raksasa. Jangan paksa angka monospace sebagai seluruh UI.
- Radius 8–12px, border tipis, shadows sangat halus, grid sederhana, whitespace proporsional. CSS custom properties; konsisten public/admin.
- Tidak excessive gradient/glow/glassmorphism/pill/ornamen angka/badge. Tidak bento grid di semua section. Tidak marketing copy/filler/redundant heading.
- Animasi halus dengan CSS dan native APIs, reduced motion. Jangan menjebak scroll atau menambah animasi nonfungsional. Foto boleh menggunakan aset relevan berizin yang tersedia; jangan fetch aset remote secara sembrono.
- Data tables: numeric right aligned/tabular, labels jelas, header semantik, format Rupiah konsisten, debit/kredit tidak semata warna, worksheet tetap 10 kolom dan scroll lokal di mobile.
- Jangan menyembunyikan data wajib demi estetika. Ikuti ukuran dan layout rinci PRD, cek kontras serta akses keyboard.
- Pertahankan tema admin light/dark existing; light menjadi tampilan utama. Jangan membuat toggle theme yang tidak berfungsi.
4. Code boundaries
- index.html + style.css: layout public, komponen, responsive, print.
- app.js: UI controller, state dan engine existing. Pisahkan perubahan render dari formula; tidak refactor engine hanya supaya file lebih bersih. Jika perlu ekstraksi untuk tests, lakukan noninvasive atau dengan approval.
- data.js: default dataset; jangan ubah angka, metadata tim atau periode default tanpa instruksi. Render hasil engine, bukan hardcode KPI.
- admin HTML/CSS/JS (lokasi cek repo): pertahankan auth, tab, preview/import/backup/edit/log, error/loading/empty state; visual-only bila tidak diminta lain.
- config.js + vercel.json: pertahankan Supabase client dan rewrite; tidak memindah root asset path atau merotasi credential tanpa alasan yang disetujui.
- Tidak menyebarkan secrets; jangan print credential, session/token, service role. Frontend publishable key bukan batas otorisasi. Jangan melemahkan RLS atau permission untuk memudahkan test.
Gunakan DOM semantic, escape data untrusted di HTML injection atau textContent. Pertahankan scripts order, IDs dan event delegation yang diperlukan. Jika selector berubah, perbarui seluruh referensi sekaligus. Gunakan tokens, reusable class, hindari redundant styles dan inline style baru bila class cukup. Jangan melakukan cleanup legacy yang belum terbukti aman.
5. Execution phases (urut)
A. Baseline: snapshot/diff, validasi sintaks dan accounting fixture offline, identifikasi state/ID/route.
B. Public visual: tokens, font, header, hero, walkthrough, katalog, footer.
C. Accounting UI: stage navigation, drawer, jurnal/worksheet/report, simulator dan responsive/print.
D. Admin visual: login, ringkasan, akun, jurnal, log, existing light/dark.
E. Regression + review: desktop/mobile, interaction, browser console, keyboard, print, fallback; final diff dan laporan.

Temuan P1/P2 di PRD adalah backlog, bukan izin migrasi. Boleh memperbaiki mismatch UI aman seperti status count/aria, chart yang misleading, dan kontras dalam redesign; jangan mengubah math, grouping, import validation, batas simulator atau persistence tanpa review dampak dan test. Jika perlu perubahan kontrak/RPC/schema, berhenti pada bagian itu, jelaskan risiko, minta DDL dan approval. Lanjutkan bagian visual yang independen.
6. Test gates
- Syntax: node --check terhadap file JS existing jika Node tersedia (tidak butuh npm install). Tidak menambah toolchain hanya untuk tes.
- Accounting baseline via isolated local dataset: NSSB 81.000.000; AJP 8.800.000; NSD 83.900.000; revenue 24.500.000; beban 10.100.000; laba 14.400.000; modal 53.000.000; prive 1.500.000; modal akhir 65.900.000; aset 71.800.000; liabilitas 5.900.000; NSSP 72.300.000. Semua nilai Rp. Setiap ayat penutup balance; jumlah CoA/tx tetap 18/24, baris jurnal 51; worksheet 10 amount columns.
- Simulator: revenue +5.000.000 → profit 19.400.000, modal 70.900.000, aset 76.800.000; preview tidak mengubah report sebelum apply; reset baseline. Test lima kontrol existing bila memungkinkan. Jangan mengklaim saldo positif/valid dari balance saja.
- UI: semua link/tabs/jurnal/AJP/laporan/ledger/worksheet/drawer/filter/menu/CTA operasional, ketiga laporan dan kedua penutup terbuka. Test semua ukuran 360/390/768/1024/1440 dan reduced motion. Periksa page overflow, focus visible, Escape/focus return, contrast, readable numbers. Tabel scroll localized; print tahap aktif tidak overflow.
- Admin: auth UI, no-config, unauthenticated, loaded, error, empty states; mocks untuk import preview, RPC payload, editor, log, export/backup. Jangan gunakan production mutation. Jangan klaim RPC/RLS teruji tanpa SQL/staging yang diizinkan.
- Deployment: cek path root/admin dan rewrite compatibility; gunakan static local serving jika tersedia. CDN gagal/offline harus tetap punya fallback yang informatif. Jangan publish.
- Lakukan visual review di browser jika tersedia. Jangan menyatakan lulus tes yang tidak dijalankan; catat tool/akses yang tidak tersedia.
7. Token & resource efficiency
- Baca file sesuai task, grep selector/fungsi yang perlu, hindari mencetak seluruh bundle/dataset berulang.
- Jangan melakukan broad rewrite, membuat dokumentasi tambahan tak diminta, atau menambah dependency besar. Laptop user RAM 4 GB; pertahankan zero build.
- Beri progress singkat untuk perubahan penting, jangan meminta konfirmasi atas setiap detail minor yang sudah diatur PRD.
- Setelah tiap fase periksa diff dan regression terkait. Tidak perlu menunggu approval per fase jika masih dalam scope yang sama.
8. Final report
Berikan ringkasan yang jujur dan singkat:
1. Perubahan per file dan fitur existing yang dipertahankan.
2. Hasil tes yang benar-benar dijalankan, angka baseline dan status responsive bila teruji.
3. Known issues, asumsi, untested environment, dan perubahan scope yang membutuhkan keputusan.
4. Instruksi menjalankan secara lokal (static server root, /admin/) secara ringkas.
5. Jangan klaim redesign, deployment, keamanan database, validasi spreadsheet asli, atau sinkronisasi audio selesai bila belum terverifikasi.
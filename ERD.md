ERD — DS Digital Studio | Existing Data Contract
Status: Logical reverse-engineering dari frontend existing; belum diverifikasi dengan SQL Supabase.
Scope: Dokumentasi saja. Tidak membuat/mengubah tabel, constraint, grant, RLS, RPC atau data. Redesign tidak membutuhkan migrasi database.
Sumber: config.js, app.js, admin.js, data.js dari audit project.
Dokumen terkait: PRD.md, AGENTS.md.
1. Logical ERD
Diagram menggunakan nama entitas/field yang diakses aplikasi. PK/FK dan tipe SQL nyata belum tersedia; tanda (?) berarti kandidat untuk diverifikasi, bukan constraint yang diketahui sudah aktif. Diagram hubungan konseptual, bukan bukti relasi yang telah dienforce.
```mermaid
erDiagram
    ACCOUNTS ||--o{ JOURNAL_LINES : "logical account_code"
    ACCOUNTS {
        string code "candidate identity"
        string code_3 "written by admin"
        string name
        string group_name
        string normal_balance
    }
    JOURNAL_LINES {
        number row_id "candidate row identity"
        string id "transaction reference; not proven unique"
        string type
        string category
        date date
        string ref
        string account_code "logical reference"
        string description
        number debit
        number credit
    }
    UPLOAD_LOGS {
        datetime created_at
        string file_name
        string uploaded_by
        number row_count
        string status
    }
```
UPLOAD_LOGS berdiri sendiri pada diagram karena FK atau relasi ke akun/jurnal/admin tidak terbukti dari kode. Supabase Auth adalah boundary autentikasi yang terpisah. Email pengguna diteruskan ke RPC upload; jangan menyimpulkan relasi FK ke auth.users.
2. Data dictionary (logical)
Tipe adalah tipe data aplikasi yang diharapkan; SQL types, nullable, unique, default, check, dan cascade aktual harus diperiksa.
accounts
Field	Logical type	Penggunaan / aturan yang diperlukan
code	string	Kode akun, kandidat identifier; pertahankan leading zero bila ada. Dipakai sebagai join ke journal_lines.account_code.
code_3	string	Admin menulis tiga karakter pertama saat menyimpan akun (bukan asumsi PK).
name	string	Nama akun, ditampilkan di tabel dan pilihan akun.
group_name	string	Aset, Liabilitas, Ekuitas, Pendapatan, Beban.
normal_balance	string	D (Debit) atau K (Kredit); loader public juga menormalisasi C ke K. Validasi eksplisit.
Loader public juga membaca fallback account_code/account_name jika ada, dan memakai data.js untuk default group/normal/deskripsi. Field alias tersebut tidak ditetapkan sebagai kolom wajib. Deskripsi lokal CoA bukan field DB yang terkonfirmasi.
journal_lines
Satu baris = satu sisi ayat jurnal. Satu transaksi lazimnya memiliki minimal dua baris; transaksi majemuk dapat lebih banyak.
Field	Logical type	Penggunaan / aturan yang diperlukan
row_id	number	Identifier baris yang dipakai admin save dan urutan; cek PK/tipe nyata.
id	string / null	Referensi transaksi dari importer bila tersedia; bisa berulang per transaksi. Tidak diasumsikan unik.
type	string	REGULAR atau AJP.
category	string	Kategori transaksi, untuk filter; AJP untuk penyesuaian.
date	date/string ISO	Tanggal transaksi.
ref	string / null	Referensi/bukti dari import.
account_code	string	Kode akun yang harus ada pada accounts.code.
description	string	Uraian transaksi.
debit	number	Nominal Rupiah; target integer >= 0.
credit	number	Nominal Rupiah; target integer >= 0.
Account_name dibutuhkan preview importer, tetapi payload p_journal_lines mengirim account_code, bukan account_name. Nama akun bersumber dari accounts. Jangan menambah kolom account_name tanpa kebutuhan dan DDL yang disetujui.

Aturan bisnis target: satu sisi positif dan sisi lain nol; setiap transaksi debit=kredit; semua akun valid; nilai finite, integer sesuai Rupiah dataset; tanggal valid; tidak boleh menghilangkan baris ketika akun tidak dikenal. Frontend existing belum cukup menegakkan seluruh aturan. Validasi di database/RPC belum diketahui.
upload_logs
Tabel dibaca admin dan diurutkan berdasarkan created_at. Field lain mengikuti source renderer, bukan schema yang terverifikasi.
Field	Logical type	Penggunaan
created_at	datetime	Waktu log, urutan terbaru
file_name	string	Nama file yang diimpor
uploaded_by	string	Nilai identitas pengunggah yang dibaca UI; tipe dan FK aktual belum diketahui
row_count	number	Jumlah baris yang diproses
status	string	Status upload; UI menggunakan success sebagai fallback
Tidak ada bukti field PK log dari renderer. Jangan membuat asumsi bahwa uploaded_by selalu email atau UUID: UI dapat menampilkan email jika nilainya cocok dengan currentUser.id, sementara RPC upload menerima email sebagai parameter.
3. Transaction grouping: existing vs target
Komponen	Current behavior
Public loader	Memisahkan REGULAR/AJP, group berdasarkan tanggal + deskripsi, lalu generate ID tampilan T-xx/AJP-xx.
Admin groupTx	Group berdasarkan type + date + description, key UI memakai row_id baris pertama.
Import preview	Menghitung kelompok dengan type + date + description.
Edit journal	Mengirim baris dengan row_id ke RPC save_journal_transaction.
Risiko: transaksi sah dengan tanggal/deskripsi sama bisa tergabung; dua transaksi yang masing-masing tidak seimbang bisa terlihat balance jika digabung. Target jangka lanjut: identitas transaksi stabil yang konsisten di public, admin, import, dan RPC. Namun kontrak id dan ref belum diverifikasi, sehingga jangan langsung menjadikan id sebagai PK atau menambah transaction_id / journal_headers. Jika migrasi diperlukan, susun rencana backfill dan validasi terhadap duplikasi/row_id, backup, staging, rollback, lalu minta approval pengguna.
4. RPC contract yang harus tetap utuh
replace_journal_data
Pemanggil: admin.js, submit import dengan konfirmasi penggantian seluruh jurnal.
Payload existing:
{
  p_accounts: [{ code, name, category }],
  p_journal_lines: [
    { id, type, category, date, ref, account_code, description, debit, credit }
  ],
  p_file_name: fileName,
  p_uploaded_by: currentUser.email // fallback existing: "admin"
}
UI memeriksa hasil error, lalu mereset preview dan memuat ulang. Nama parameter, return dan behavior SQL belum diperiksa; jangan mengganti nama atau menghapus RPC. Klaim atomik dalam UI harus diverifikasi pada implementasi SQL. Operasi replace harus memvalidasi sisi/akun/type/group/transaction balance, memastikan otorisasi server-side dan rollback seluruh perubahan jika gagal. Ini requirement yang belum terbukti diterapkan.
save_journal_transaction
Pemanggil: admin.js, edit kelompok transaksi.
{
  p_lines: [
    { row_id, date, description, account_code, debit, credit }
  ]
}
UI melakukan pre-check balance keseluruhan kelompok, nonnegatif, date/desc. Server harus memverifikasi row membership, izin admin, akun, nominal, dan atomicity. Jangan mengandalkan client untuk keamanan.
Update accounts
Existing: update nama/group/normal dengan code sebagai filter. Rename code: insert account baru → update journal_lines.account_code → delete account lama. Ini tiga panggilan terpisah, bukan satu transaksi yang terbukti. Tidak boleh dites pada production atau dirancang ulang oleh Codex dalam redesign visual. Usulkan migrasi atomik atau RPC setelah schema/constraint/grant terverifikasi.
5. Data lokal dan computed outputs
```mermaid
flowchart TD
    D["data.js: meta, coa, regularTx, adjTx"] --> B["Dataset lokal default"]
    S["Supabase: accounts + journal_lines"] --> V["Loader + validasi"]
    V -->|valid| B2["Dataset Supabase aktif"]
    V -->|error / tidak valid| B
    B --> E["Accounting engine"]
    B2 --> E
    X["Simulator: preview / apply delta / reset"] --> E
    E --> J["PDA, jurnal, buku besar"]
    E --> T["NSSB, AJP, NSD, worksheet"]
    E --> F["Laba rugi, modal, neraca"]
    E --> C["Jurnal penutup, NSSP"]
    E --> U["UI, status dan export sesuai kontrak"]
```
data.js bukan tabel database. Struktur lokal: meta (brand, periode, course, team), coa[], regularTx[], adjTx[], walkthroughScenes[]; cycleStages/floorplanRooms legacy perlu dipertahankan sampai jelas tidak digunakan.
- coa: code, name, group, normal, desc.
- regularTx/adjTx: id, date, category, desc, lines[].
- lines: code, debit, credit.
- Output perhitungan derived. Tidak perlu menyimpan worksheet, laporan, nominal akun atau saldo derived sebagai tabel baru untuk redesign.
- Preview simulator terpisah dari state applied. Apply dalam sesi, bukan mutasi Supabase.
- Tutup buku adalah simulasi UI/derived report; bukan operasi closing persisted.
- CSV template existing diekspor dari dataset base; backup admin berasal dari cache journal-lines. Jangan menyebutnya backup database lengkap.
6. Hak akses yang dibutuhkan (belum diaudit)
Resource	Public/anon	Admin terotorisasi
accounts	Read hanya data studi kasus yang boleh publik	Read + perubahan akun yang diizinkan
journal_lines	Read hanya data studi kasus yang boleh publik	Read + edit melalui jalur tervalidasi
upload_logs	Tidak boleh read/write	Read log yang diperlukan
RPC replace/save	Ditolak	Execute dengan pemeriksaan izin server-side
Supabase Auth	Tidak perlu login untuk data public	Login/logout untuk admin
Frontend login session bukan pengganti RLS/grant. Verifikasi RLS aktif, read policies sesuai data publik, write policy untuk role admin, function grants/EXECUTE, SECURITY DEFINER dan search_path bila digunakan. Jangan menaruh service_role/secret key di client; publishable key memang dapat dipakai di client jika izin database membatasi akses dengan benar. Jangan membuka policy publik untuk menyelesaikan error demo. Jangan menyalin kredensial project ke dokumen. Query production hanya setelah izin; tidak menjalankan mutation dalam audit/design.
7. Informasi yang dibutuhkan untuk ERD fisik
Minta export DDL/schema atau SQL migration tanpa secrets, meliputi:
- CREATE TABLE dan kolom/tipe/default/nullability/PK/UNIQUE/FK/CHECK/index ketiga tabel.
- RLS enablement, CREATE POLICY, roles/grants yang relevan.
- Definisi kedua RPC termasuk signature, permission dan transaction behavior.
- Mekanisme admin authorization dan kolom identitas log.
- Dataset/spreadsheet asli untuk validasi lintas sumber (bukan kredensial).
Setelah tersedia, bandingkan dengan kontrak frontend, dokumentasikan mismatch, dan baru finalkan ERD fisik. Jika tidak tersedia, implementasi visual tetap dapat dilakukan dengan local data dan mocked responses; jangan menyatakan backend telah diverifikasi.
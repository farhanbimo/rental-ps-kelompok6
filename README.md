# 🎮 PlayZone Rental POS

Sistem kasir (*Point of Sale*) dan manajemen operasional berbasis web untuk bisnis penyewaan konsol PlayStation, dirancang untuk memenuhi tugas mata kuliah **Sistem Basis Data** (**Kelompok 6**).

🌐 **Live Demo:** [https://rentalpsacikiwir.vercel.app](https://rentalpsacikiwir.vercel.app)

---

## ✨ Fitur Utama

- **Denah Unit & Manajemen Status Real-Time:** Memantau ketersediaan setiap unit PS4 & PS5 (`Tersedia`, `Main di Tempat`, atau `Disewa`) secara langsung untuk mencegah bentrok jadwal (*double booking*).
- **Terminal Kasir & Kalkulasi Otomatis:** Mendukung pendaftaran pelanggan baru maupun pelanggan lama, pemilihan layanan (sewa per jam di tempat atau bawa pulang per hari), serta perhitungan total biaya otomatis.
- **Cetak Struk Nota Resmi:** Menghasilkan bukti transaksi digital siap cetak setelah transaksi diterbitkan maupun dari riwayat transaksi.
- **Database & ERD 3NF Explorer:** Dilengkapi **Live SQL Execution Log** yang menampilkan query DML (`INSERT`, `UPDATE`, `SELECT`) secara *real-time* beserta tampilan relasi tabel terstruktur.

---

## 🗄️ Arsitektur Basis Data (3NF)

Sistem ini mengimplementasikan skema relasional **Third Normal Form (3NF)** pada **PostgreSQL (Supabase)** yang terdiri dari 3 entitas utama:

| Nama Tabel | Primary Key | Foreign Key | Deskripsi |
| :--- | :--- | :--- | :--- |
| **`pengguna`** | `id_user` | — | Menyimpan data identitas pelanggan (`nama`, `no_tlp`). |
| **`konsol`** | `id_konsol` | — | Menyimpan inventaris unit PS (`tipe_konsol`, `status_konsol`, `tarif_per_jam`, `tarif_per_hari`). |
| **`transaksi`** | `id_trx` | `id_user`, `id_konsol` | Mencatat seluruh transaksi penyewaan, durasi, total bayar, dan status sesi (`Aktif`/`Selesai`). |

---

## 🛠️ Tech Stack

- **Frontend:** React.js (Vite) + Tailwind CSS + Lucide Icons
- **Backend & Cloud Database:** Supabase (PostgreSQL)
- **Deployment & CI/CD:** GitHub & Vercel

---

## 🚀 Cara Menjalankan Secara Lokal

1. **Clone repository:** jalankan `git clone [https://github.com/farhanbimo/rental-ps-kelompok6.git](https://github.com/farhanbimo/rental-ps-kelompok6.git)` lalu masuk ke folder proyek dengan `cd rental-ps-kelompok6`.
2. **Install dependencies:** jalankan perintah `npm install` di terminal.
3. **Konfigurasi Supabase:** pastikan `supabaseUrl` dan `supabaseAnonKey` di dalam file `src/supabaseClient.js` sudah mengarah ke proyek Supabase milik kelompok.
4. **Jalankan server development:** jalankan perintah `npm run dev` dan buka alamat localhost yang muncul di browser.

---

## 👥 Tim Pengembang (Kelompok 6)

- **Farhan Bimo**
- **Achmad Fajar**
- **Kamila Fiddini Humairah**
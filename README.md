# Portal Resmi SMK Moch Sroedji Jember

Website sekolah berbasis HTML, CSS, dan JavaScript. Vercel digunakan untuk hosting dan deployment otomatis dari GitHub, sementara Supabase tetap menjadi backend utama.

## Fitur publik
- Beranda, profil, visi dan misi sekolah.
- Sejarah, struktur organisasi, akreditasi, program keahlian, fasilitas, guru dan tenaga kependidikan.
- Berita, pengumuman, agenda, prestasi, ekstrakurikuler, OSIS/tata tertib, dan galeri.
- Pusat unduhan, informasi PKL, BKK dan karier, jejaring alumni.
- Formulir pertanyaan, aspirasi/pengaduan, buku tamu, dan layanan alumni.
- Informasi kontak dan tautan lokasi sekolah.
- Tidak ada fitur PPDB/pendaftaran peserta didik pada website ini.

## Portal admin
Buka `/admin` atau `/admin.html`, lalu masuk menggunakan akun Supabase Auth yang sudah terdaftar pada `public.admin_users`.

Dashboard menyediakan pengelolaan sejarah, struktur organisasi, akreditasi, program keahlian, guru/staf, fasilitas, berita, pengumuman, agenda, prestasi, ekstrakurikuler, kesiswaan/OSIS/tata tertib, galeri, dokumen PDF, PKL, BKK/karier, profil sekolah, akun pengelola, dan pesan masuk. Pencarian konten, filter status, kategori, urutan tampil, pratinjau media, dan unggah dokumen tersedia dari panel yang sama. Berita publik dapat dicari dan disaring berdasarkan kategori.

### Hak akses
- `super_admin`: seluruh pengaturan dan manajemen akun.
- `admin`: pengelolaan konten dan pengaturan sekolah.
- `editor`: membuat dan memperbarui konten.
- `teacher`: mengelola konten sekolah yang ditugaskan.

Untuk menambah pengguna: buat akun terlebih dahulu pada Supabase Dashboard → Authentication → Users, lalu daftarkan User ID, email, dan role melalui menu Manajemen Akun. Akun yang sedang login tidak dapat mencabut aksesnya sendiri.

## Arsitektur
- **Vercel**: hosting statis, HTTPS, CDN, deployment preview dan production.
- **Supabase Postgres**: data CMS, profil sekolah, pesan layanan, dan statistik kunjungan.
- **Supabase Auth**: autentikasi administrator.
- **Supabase Storage**: foto, logo, dan dokumen PDF pada bucket `school-media` (maks. 15 MB per file; foto maks. 5 MB melalui dashboard).
- **RLS**: kontrol akses publik, pengelola, dan data masuk.
- **Frontend**: publishable key Supabase saja; jangan pernah menggunakan `service_role` atau secret key di browser.

## Konfigurasi Supabase
Konfigurasi proyek ada di `supabase-config.js` (Project URL dan publishable key). Jalankan `supabase_setup.sql` untuk instalasi database baru. Pada proyek yang sudah berjalan, perubahan skema diterapkan melalui migrasi Supabase.

## Deploy Vercel
Repository `vervalsmkmoser/web-smk` terhubung ke project Vercel `web-smk`. Branch produksi `main) akan memicu deployment otomatis. Framework preset: Other; website ini statis dan tidak memerlukan build command.

## Lokal
Jalankan server statis dari root, misalnya:
```bash
npx serve .
``

# Website SMK Moch Sroedji Jember

Website sekolah berbasis HTML, CSS, dan JavaScript. Vercel digunakan untuk hosting dan deployment otomatis, sedangkan Supabase tetap menjadi backend.

## Arsitektur

- **Vercel**: hosting website statis, HTTPS, CDN, preview deployment, dan deployment produksi dari GitHub.
- **Supabase Database (Postgres)**: menyimpan berita, pengumuman, dan pengaturan profil sekolah.
- **Supabase Auth**: autentikasi administrator.
- **Supabase Storage**: menyimpan foto berita dan logo sekolah.
- **Browser**: mengakses Supabase menggunakan publishable key dengan kebijakan Row Level Security (RLS).

Tidak ada migrasi database ke Vercel dan tidak diperlukan server database baru.

## Deploy ke Vercel

1. Buka dashboard Vercel dan pilih **Add New → Project**.
2. Hubungkan akun GitHub jika belum terhubung.
3. Import repository `vervalsmkmoser/web-smk`.
4. Gunakan root directory `./`.
5. Karena ini website HTML statis, biarkan Framework Preset pada **Other** dan Build Command serta Output Directory kosong.
6. Deploy. Vercel akan menyajikan `index.html` sebagai halaman utama.
7. Atur domain khusus dari pengaturan Domains di project Vercel jika diperlukan.

Setelah integrasi GitHub aktif, setiap push ke branch produksi akan memicu deployment produksi; branch lain dapat menghasilkan Preview Deployment.

## Konfigurasi Supabase

Website menggunakan konfigurasi publik di `supabase-config.js`:

- Project URL Supabase.
- Supabase publishable key (atau legacy anon key).

Publishable key memang boleh berada di browser. **Jangan pernah memasukkan service_role key atau secret key ke file frontend, repository, maupun variabel `NEXT_PUBLIC_*`.**

Database, tabel, Auth, Storage, dan kebijakan RLS tetap dikelola di dashboard Supabase. Pastikan SQL pada `supabase_setup.sql` sudah diterapkan dan akun administrator sudah didaftarkan pada tabel `admin_users`.

## URL halaman

Dengan `cleanUrls` aktif, halaman dapat diakses melalui URL tanpa ekstensi, misalnya:

- `/` — website publik.
- `/admin` — portal administrator.

## Pengembangan lokal

Jalankan server statis lokal dari root repository, misalnya:

```bash
npx serve .
```

Buka URL lokal yang ditampilkan. Tidak ada proses build frontend khusus.

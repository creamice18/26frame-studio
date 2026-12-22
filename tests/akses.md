# Uji akses (Tahap 1)
1. Di SQL Editor jalankan: set role anon; select * from public.clients;  Harus ditolak (permission denied). Lalu: reset role;
2. Login dengan akun admin: berhasil masuk.
3. Login dengan akun yang tidak ada di tabel admins: ditolak.
4. Authentication > Sign In / Providers: matikan "Allow new users to sign up".

## Galeri
- PIN salah 5 kali, percobaan ke-6 diblokir 15 menit.
- Basic: foto ke-21 tidak bisa dipilih.
- Setelah dikunci, tidak bisa disimpan lagi.
- Nama file di daftar sama dengan nama asli di File Manager.

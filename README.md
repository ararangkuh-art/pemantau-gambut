# Pemantau Kepatuhan Muka Air Gambut (Konsep 6)
Aplikasi statis HTML, CSS, JS. Pengguna sasaran: pengelola konsesi.

## Menjalankan
`python -m http.server` lalu buka http://localhost:8000 (jangan klik ganda index.html, karena fetch CSV akan gagal).
Deploy: unggah ke GitHub publik, impor di Vercel, Framework Preset "Other", tanpa build command.

## Tangkapan layar
(tambahkan screenshot desktop dan ponsel di sini)

## Ringkasan
Imputasi terbaik: **interpolasi linier** untuk semua variabel (rata-rata 30 percobaan, 10% disembunyikan).

| Variabel | RMSE linier | RMSE spline | MAPE linier | MAPE spline |
|---|---|---|---|---|
| Muka air (m) | 0,0344 | 0,0382 | 2,07% | 2,53% |
| Kelembapan | 2,012 | 2,836 | 2,27% | 3,48% |
| Suhu | 1,300 | 1,555 | 2,87% | 3,52% |
| Hujan | 0,0188 | 0,0251 | tidak bermakna | tidak bermakna |

**Temuan:** seluruh 192 hari berada di bawah −0,4 m.

**Aturan risiko:** Rendah ≥ −0,40; Sedang −0,65 s.d. < −0,40; Tinggi −0,90 s.d. < −0,65; Ekstrem < −0,90 m. Di bawah −0,4 m naik satu kelas bila kelembapan < 45 dan hujan 7 hari < 0,01.

**Keterbatasan:** bukan alat peringatan resmi; satu lokasi; batas selain −0,4 m adalah asumsi dan belum divalidasi; proyeksi tidak memperhitungkan hujan mendatang.

## Sumber dan pustaka
- Data: sampel Sabangau dari dosen
- PP No. 57 Tahun 2016
- Mahdiyasa et al. (2025), doi:10.1016/j.ecoinf.2025.103532; Taufik et al. (2022); github.com/mellygsln/peatfr
- Syam'ani (2025), Pemrosesan Citra Penginderaan Jauh Berbasis Python dan GEE, Vol. 1, ULM Press
- Font Archivo (Google Fonts). Tanpa pustaka JS.
- Alat bantu AI: Claude (Anthropic)

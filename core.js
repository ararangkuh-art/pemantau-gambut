// Perhitungan murni (tanpa DOM)
const KOLOM = ['temp', 'wt', 'sm', 'rf'];

// CSV dengan desimal koma di dalam tanda kutip
function bacaCSV(teks) {
  return teks.trim().split(/\r*\n/).slice(1).filter(b => b.trim()).map(baris => {
    const sel = [...baris.trim().matchAll(/("[^"]*"|[^,]*)(,|$)/g)]
      .map(m => m[1].replace(/"/g, '').replace(',', '.'));
    const d = { hari: +sel[0] };
    KOLOM.forEach((k, i) => d[k] = sel[i + 1] ? +sel[i + 1] : null);
    return d;
  });
}

// Interpolasi linier; celah di ujung memakai nilai terdekat
function linier(y) {
  const x = y.map((v, i) => v === null ? -1 : i).filter(i => i >= 0);
  return y.map((v, i) => {
    if (v !== null) return v;
    const a = x.filter(j => j < i).pop(), b = x.find(j => j > i);
    if (a === undefined) return y[b];
    if (b === undefined) return y[a];
    return y[a] + (y[b] - y[a]) * (i - a) / (b - a);
  });
}

// Spline kubik natural (sistem tridiagonal, algoritma Thomas)
function spline(y) {
  const x = y.map((v, i) => v === null ? -1 : i).filter(i => i >= 0);
  const n = x.length, M = Array(n).fill(0), c = Array(n).fill(0), d = Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const h0 = x[i] - x[i-1], h1 = x[i+1] - x[i];
    const r = 6 * ((y[x[i+1]] - y[x[i]]) / h1 - (y[x[i]] - y[x[i-1]]) / h0);
    const p = 2 * (h0 + h1) - h0 * c[i-1];
    c[i] = h1 / p;
    d[i] = (r - h0 * d[i-1]) / p;
  }
  for (let i = n - 2; i > 0; i--) M[i] = d[i] - c[i] * M[i+1];
  const lin = linier(y);
  return y.map((v, t) => {
    if (v !== null || t < x[0] || t > x[n-1]) return lin[t];
    const i = x.findIndex(j => j > t) - 1, h = x[i+1] - x[i];
    const A = (x[i+1] - t) / h, B = 1 - A;
    return A * y[x[i]] + B * y[x[i+1]] + ((A**3 - A) * M[i] + (B**3 - B) * M[i+1]) * h * h / 6;
  });
}
const METODE = { linier, spline };

// Acak berbenih agar hasil evaluasi bisa diulang
function acak(benih) {
  return () => (benih = (benih * 16807) % 2147483647) / 2147483647;
}

// Sembunyikan 10% nilai diketahui, imputasi, ukur galat; diulang 30 kali
function evaluasi(y, fn, ulang = 30) {
  let se = 0, n = 0, ape = 0, m = 0;
  for (let s = 1; s <= ulang; s++) {
    const r = acak(s * 7919);
    const idx = y.map((v, i) => [v, i, r()]).filter(a => a[0] !== null)
      .sort((a, b) => a[2] - b[2]);
    const uji = idx.slice(0, Math.round(idx.length * 0.1)).map(a => a[1]);
    const tutup = y.slice();
    uji.forEach(i => tutup[i] = null);
    const hasil = fn(tutup);
    uji.forEach(i => {
      se += (hasil[i] - y[i]) ** 2; n++;
      if (y[i] !== 0) { ape += Math.abs((hasil[i] - y[i]) / y[i]); m++; }
    });
  }
  return { rmse: Math.sqrt(se / n), mape: 100 * ape / m };
}

// Regresi linier pada N titik terakhir, diteruskan h langkah
function proyeksi(y, N = 7, h = 4) {
  const s = y.slice(-N), xr = (N - 1) / 2, yr = s.reduce((a, b) => a + b) / N;
  let atas = 0, bawah = 0;
  s.forEach((v, i) => { atas += (i - xr) * (v - yr); bawah += (i - xr) ** 2; });
  return Array.from({ length: h }, (_, k) => yr + atas / bawah * (N + k - xr));
}

const KELAS = [
  { nama: 'Rendah', warna: '#3f7d4e', aturan: 'Muka air ≥ −0,40 m (patuh)', aksi: 'Pemantauan rutin dan rawat sekat kanal.' },
  { nama: 'Sedang', warna: '#b58a12', aturan: '−0,65 m ≤ muka air < −0,40 m', aksi: 'Tutup pintu air, periksa sekat kanal, pantau harian.' },
  { nama: 'Tinggi', warna: '#c4571b', aturan: '−0,90 m ≤ muka air < −0,65 m', aksi: 'Mulai pembasahan, tambah patroli, larang pembakaran.' },
  { nama: 'Ekstrem', warna: '#8e1f1f', aturan: 'Muka air < −0,90 m', aksi: 'Siagakan regu pemadam, operasikan sumur bor, laporkan ke BPBD.' }
];
// Naik satu kelas jika tanah kering dan 7 hari nyaris tanpa hujan
function kelas(wt, sm, hujan7) {
  let k = wt >= -0.4 ? 0 : wt >= -0.65 ? 1 : wt >= -0.9 ? 2 : 3;
  if (k > 0 && sm < 45 && hujan7 < 0.01) k = Math.min(k + 1, 3);
  return k;
}

// Rentetan hari berurutan di bawah ambang
function periode(wt, ambang) {
  const out = [];
  wt.forEach((v, i) => {
    if (v >= ambang) return;
    let p = out[out.length - 1];
    if (!p || p.akhir !== i - 1) out.push(p = { awal: i, akhir: i, min: v });
    p.akhir = i; p.min = Math.min(p.min, v);
  });
  return out;
}
if (typeof module !== 'undefined') module.exports = { bacaCSV, METODE, evaluasi, proyeksi, kelas, periode };

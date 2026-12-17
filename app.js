const $ = id => document.getElementById(id);
const f = (v, n = 3) => v.toFixed(n).replace('.', ',');
const tabel = (kepala, baris) => `<table><tr>${kepala.map(k => `<th>${k}</th>`).join('')}</tr>${
  baris.map(b => `<tr>${b.map(s => `<td>${s}</td>`).join('')}</tr>`).join('')}</table>`;
const label = k => `<b style="color:${KELAS[k].warna}">${KELAS[k].nama}</b>`;
let data, isi = {}, risiko;

function grafik() {
  const k = $('var').value, hasil = METODE[$('metode').value](data.map(d => d[k]));
  const nilai = k === 'wt' ? [...hasil, -0.4] : hasil;
  const lo = Math.min(...nilai), hi = Math.max(...nilai), pad = (hi - lo) * 0.08 || 1;
  const X = i => 48 + i / (data.length - 1) * 540;
  const Y = v => 10 + (hi + pad - v) / (hi - lo + 2 * pad) * 230;
  const sumbu = [lo, (lo + hi) / 2, hi].map(v => `<text x="0" y="${Y(v) + 4}">${f(v, 2)}</text>`).join('');
  $('grafik').innerHTML = `<svg viewBox="0 0 600 270" role="img" aria-label="Grafik deret waktu">${sumbu}
    <polyline points="${hasil.map((v, i) => X(i) + ',' + Y(v)).join(' ')}"/>
    ${k === 'wt' ? `<line x1="48" x2="588" y1="${Y(-0.4)}" y2="${Y(-0.4)}"/>` : ''}
    ${data.map((d, i) => d[k] === null ? `<circle cx="${X(i)}" cy="${Y(hasil[i])}" r="4"><title>Hari ${d.hari}: ${f(hasil[i])}</title></circle>` : '').join('')}
    <text x="48" y="265">Hari 1</text><text x="540" y="265">Hari ${data.length}</text></svg>`;
  $('tabel').innerHTML = tabel(['Hari', 'Data asli', 'Setelah imputasi'],
    data.map((d, i) => [d.hari, d[k] === null ? '<mark>hilang</mark>' : f(d[k]), f(hasil[i])]));
}

function pelanggaran() {
  const batas = +$('ambang').value;
  $('periode').innerHTML = tabel(['Hari', 'Lama (hari)', 'Terendah (m)', 'Hari hasil imputasi'],
    periode(isi.wt, batas).map(p => [`${p.awal + 1}–${p.akhir + 1}`, p.akhir - p.awal + 1, f(p.min),
      data.slice(p.awal, p.akhir + 1).filter(d => d.wt === null).length]));
}

function mulai(teks) {
  data = bacaCSV(teks);
  const galat = [];
  const nama = { wt: 'Muka air', sm: 'Kelembapan', rf: 'Hujan', temp: 'Suhu' };
  for (const k in nama) {
    const y = data.map(d => d[k]);
    const e = Object.entries(METODE).map(([m, fn]) => ({ m, fn, ...evaluasi(y, fn) }));
    const best = e.reduce((a, b) => b.rmse < a.rmse ? b : a);
    isi[k] = best.fn(y);
    if (k === 'wt') $('metode').value = best.m;
    e.forEach(x => galat.push([nama[k], x.m + (x === best ? ' ✓ terbaik' : ''), f(x.rmse, 4), k === 'rf' ? '–' : f(x.mape, 2) + '%']));
  }
  $('galat').innerHTML = tabel(['Variabel', 'Metode', 'RMSE', 'MAPE'], galat);

  const hujan7 = i => isi.rf.slice(Math.max(0, i - 6), i + 1).reduce((a, b) => a + b, 0);
  risiko = isi.wt.map((v, i) => kelas(v, isi.sm[i], hujan7(i)));
  const n = data.length, langgar = isi.wt.filter(v => v < -0.4).length;
  const min = Math.min(...isi.wt), akhir = isi.wt[n - 1];
  $('persen').textContent = f(100 * langgar / n, 1) + '% hari melanggar';
  $('ringkas').innerHTML = `${langgar} dari ${n} hari di bawah −0,4 m. Hari ke-${n}: ${f(akhir, 2)} m, risiko ${label(risiko[n-1])}.`;
  $('pita').innerHTML = risiko.map((k, i) => `<i style="background:${KELAS[k].warna}" title="Hari ${i+1}: ${f(isi.wt[i], 2)} m, ${KELAS[k].nama}"></i>`).join('');

  const p = proyeksi(isi.wt);
  $('proyeksi').innerHTML = tabel(['Hari', 'Muka air (m)', 'Status', 'Risiko'],
    p.map((v, i) => [n + i + 1, f(v), v < -0.4 ? 'Melanggar' : 'Patuh', label(kelas(v, isi.sm[n-1], hujan7(n-1)))]));
  $('aturan').innerHTML = tabel(['Kelas', 'Aturan', 'Tindakan', 'Jumlah hari'],
    KELAS.map((k, i) => [label(i), k.aturan, k.aksi, risiko.filter(r => r === i).length]));
  $('laporan').textContent = `Selama ${n} hari pengamatan, muka air tanah berada di bawah batas −0,4 m selama ${langgar} hari (${f(100 * langgar / n, 1)}%), dalam ${periode(isi.wt, -0.4).length} periode. Kedalaman terendah ${f(min, 2)} m, rata-rata ${f(isi.wt.reduce((a, b) => a + b) / n, 2)} m. Status terakhir: ${KELAS[risiko[n-1]].nama}. Tindakan: ${KELAS[risiko[n-1]].aksi}`;

  $('var').onchange = $('metode').onchange = grafik;
  $('ambang').onchange = pelanggaran;
  $('ekspor').onclick = () => {
    const csv = ['hari,wt,sm,rf,temp,kelas', ...data.map((d, i) =>
      [d.hari, isi.wt[i], isi.sm[i], isi.rf[i], isi.temp[i], KELAS[risiko[i]].nama])].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'hasil.csv';
    a.click();
  };
  grafik();
  pelanggaran();
}

fetch('data.csv').then(r => { if (!r.ok) throw Error(r.status); return r.text(); })
  .then(mulai)
  .catch(e => $('persen').textContent = 'Gagal memuat data.csv: ' + e.message);

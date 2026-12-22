/* =========================================================
   NalarSTEM — adegan 3D laboratorium maya
   Misi yang punya adegan 3D menambahkan ke SIM[id]:
     tiga: {
       batas {min, max}, kamera {putar, tunduk}, atas, bawah   → pembingkaian (lihat js/tiga.js)
       adegan(g, v, h, p, waktu)   → menyusun benda 3D
       hias(ctx, W, H, v, h, p)    → tulisan & bilah angka 2D di atas gambar 3D
       titik(v) → { idVariabel: [x, y, z, teks] }   → label saat variabel itu diubah
     }
   Misi tanpa `tiga` tetap memakai gambar 2D. Rumus (hitung/kriteria) tidak diduplikasi di sini.
   ========================================================= */

const acak3D = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- Benda yang dapat dipakai lagi oleh misi lain ---------- */
function pohon3D(g, x, z, s, waktu, kering = 0) {
  const goyang = Math.sin(waktu * 1.1 + x * 2 + z) * 0.03;
  const W = kering ? ['#a16207', '#b7791f', '#c08a3e'] : ['#2f8f3a', '#3fa648', '#5cba57'];
  g.grup(x, 0, z, x * 3, s, () => {
    g.silinder(0, 0, 0, 0.2, 1.1, 0.2, '#7c4a21');
    g.gumpal(goyang, 1.35, 0, 1.25, 1.05, 1.25, W[0]);
    g.gumpal(0.36 + goyang, 1.62, 0.12, 0.85, 0.8, 0.85, W[1]);
    g.gumpal(-0.3 + goyang * 1.3, 1.78, -0.14, 0.8, 0.72, 0.8, W[2]);
  });
}
function bakau3D(g, x, z, s, waktu) { // akar tunjang melengkung keluar dari batang, sebagian di atas air
  g.grup(x, -0.6, z, x * 5 + z, s, () => {
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      g.silinder(c * 0.52, 0, q * 0.52, 0.075, 0.62, 0.075, '#9a6a3f', { rx: -q * 0.22, rz: c * 0.22 }); g.silinder(c * 0.4, 0.56, q * 0.4, 0.075, 0.6, 0.075, '#9a6a3f', { rx: -q * 0.72, rz: c * 0.72 });
    }
    g.silinder(0, 0.92, 0, 0.13, 0.6, 0.13, '#8a5a32');
    const q = Math.sin(waktu * 0.9 + z * 2) * 0.025;
    g.gumpal(q, 1.66, 0, 1.3, 0.62, 1.3, '#4d7c2a'); g.gumpal(0.28 + q, 1.86, -0.12, 0.8, 0.46, 0.8, '#6b9a35');
  });
}
function orang3D(g, x, y, z, ry, s, waktu, o = {}) { // berjalan ke arah +z
  const ayun = o.diam ? 0 : Math.sin(waktu * 7 + (o.fase || 0)) * 0.5;
  g.grup(x, y, z, ry, s, () => {
    [-1, 1].forEach(k => g.kotak(k * 0.09, 0.0, k * ayun * 0.12, 0.12, 0.45, 0.13, '#1e3a8a', { rx: -k * ayun * 0.5 }));
    g.kotak(0, 0.42, 0, 0.36, 0.42, 0.22, o.baju || '#ffffff');
    g.kotak(0, 0.47, -0.17, 0.27, 0.32, 0.13, o.tas || '#475569');
    g.bola(0, 0.99, 0, 0.3, 0.32, 0.3, o.kerudung ? '#ffffff' : '#d9a066');
    if (o.kerudung) g.bola(0, 0.98, 0.07, 0.2, 0.22, 0.2, '#d9a066'); else g.bola(0, 1.04, -0.03, 0.32, 0.28, 0.31, '#1f2937');
  });
}
function roda3D(g, y, z, d) { g.cincin(0, y, z, d, d, d, '#1f2937'); }
function sepeda3D(g, x, y, z, ry, s, waktu, warna, helm) {
  g.grup(x, y, z, ry, s, () => {
    roda3D(g, 0.24, 0.38, 0.5); roda3D(g, 0.24, -0.38, 0.5);
    g.kotak(0, 0.42, 0, 0.05, 0.06, 0.62, warna); g.kotak(0, 0.24, 0.19, 0.05, 0.06, 0.46, warna, { rx: 0.5 }); g.kotak(0, 0.24, -0.2, 0.05, 0.05, 0.42, warna, { rx: -0.35 });
    g.kotak(0, 0.42, 0.34, 0.05, 0.36, 0.05, warna); g.kotak(0, 0.76, 0.34, 0.42, 0.05, 0.05, '#334155'); g.kotak(0, 0.5, -0.18, 0.14, 0.06, 0.24, '#1f2937');
    const a = Math.sin(waktu * 6) * 0.1; [-1, 1].forEach(k => g.kotak(k * 0.1, 0.14 + k * a, 0.02, 0.1, 0.45, 0.12, '#1e3a8a'));
    g.kotak(0, 0.55, -0.12, 0.32, 0.46, 0.22, '#ffffff', { rx: 0.25 }); g.bola(0, 1.15, 0.06, 0.28, 0.3, 0.28, '#d9a066'); g.bola(0, 1.23, 0.04, 0.34, 0.25, 0.36, helm);
  });
}
function motor3D(g, x, y, z, ry, s, waktu, warna) {
  g.grup(x, y, z, ry, s, () => {
    roda3D(g, 0.2, 0.48, 0.42); roda3D(g, 0.2, -0.45, 0.42);
    g.kotak(0, 0.2, -0.02, 0.24, 0.2, 0.86, warna); g.kotak(0, 0.3, 0.42, 0.32, 0.48, 0.12, warna, { rx: -0.3 }); g.kotak(0, 0.4, -0.22, 0.24, 0.1, 0.7, '#1f2937');
    g.kotak(0, 0.76, 0.33, 0.5, 0.05, 0.05, '#334155'); g.bola(0, 0.62, 0.5, 0.13, 0.13, 0.1, '#fef9c3', { sifat: 1 });
    g.kotak(0, 0.48, 0, 0.36, 0.5, 0.24, '#a47148'); g.bola(0, 1.15, 0.03, 0.34, 0.35, 0.36, '#334155');
    g.kotak(0, 0.48, -0.36, 0.3, 0.42, 0.2, '#ffffff'); g.bola(0, 1.04, -0.36, 0.3, 0.31, 0.31, '#dc2626');
    for (let k = 0; k < 3; k++) { const f = (waktu * 1.4 + k / 3) % 1; g.bola(0.16, 0.18 + f * 0.25, -0.65 - f * 0.75, 0.12 + f * 0.3, 0.12 + f * 0.3, 0.12 + f * 0.3, '#6b7280', { alpha: 0.5 * (1 - f) }); }
  });
}

/* ---------------------------------------------------------
   AKSI IKLIM — maket sekolah pesisir yang terpotong di tepinya,
   sehingga lapisan tanah dan sumur resapan ikut terlihat.
   Laut di kiri (x < −5,5), sekolah di tengah, jalan di kanan (x ± 8,3).
   --------------------------------------------------------- */
const POHON_AKSI = [[-3.6, -5.6], [6.3, 2.6], [-3.7, 2.2], [6.3, 5.6], [-3.4, 5.6], [5.0, 4.4], [-1.9, 4.2], [-1.7, -6.1], [6.4, -5.9], [2.9, 5.0]];
const BAKAU_AKSI = [[-6.3, -5.9], [-6.9, -4.1], [-6.1, -2.8], [-6.8, -1.2], [-6.2, 0.4], [-6.9, 1.9], [-6.1, 3.3], [-6.8, 4.8], [-6.2, 6.1]];
const GUMPAL_AKSI = Array.from({ length: 25 }, (_, k) => { const a = k * 2.39996, r = Math.sqrt((k + 0.5) / 25); return [2.2 + Math.cos(a) * r * 3.7, 4.35 + (acak3D(k) - 0.5) * 0.55, -3.2 + Math.sin(a) * r * 1.7]; });

function adeganAksi(g, v, h, p, waktu) {
  const b = h._b, t = mulus(p), di = (a, z) => lerp(a, z, t), uji = p > 0 && p < 1;
  // cuaca selama uji: dua musim hujan lewat dalam lima tahun
  const hujan = uji ? Math.max(0, Math.sin((p - 0.08) * Math.PI * 4)) * (p > 0.08 && p < 0.83 ? 1 : 0) : 0;
  const pasang = uji ? Math.max(0, Math.sin(p * 16)) : 0.42 + 0.12 * Math.sin(waktu * 0.7);
  g.redup = hujan * 0.75;

  /* tanah berlapis dan laut */
  g.kotak(2.25, -0.3, 0, 15.5, 0.3, 14, '#7fbf5b'); g.kotak(2.25, -1.35, 0, 15.5, 1.05, 14, '#a8744b'); g.kotak(2.25, -2, 0, 15.5, 0.65, 14, '#7a5236');
  for (let k = 0; k < 15; k++) g.gumpal(-4.8 + k * 0.97 + acak3D(k) * 0.4, -1.75 + acak3D(k + 40) * 0.9, 6.98, 0.22 + acak3D(k + 9) * 0.22, 0.2, 0.16, k % 2 ? '#c49a76' : '#94a3b8');
  g.kotak(-7.75, -2, 0, 4.5, 0.75, 14, '#dcc08a'); g.kotak(-5.15, 0, 0, 0.7, 0.02, 14, '#ead7a4');
  const mukaLaut = -0.32 + pasang * 0.24;
  g.kotak(-7.75, -1.25, 0, 4.48, mukaLaut + 1.19, 13.98, '#1887c2', { alpha: 0.78 });
  g.air(-7.75, mukaLaut, 0, 4.5, 14);
  // rob: sisa gangguan rob menentukan sejauh mana air masuk ke halaman
  const masuk = 5.4 * di(HARI_GANGGU.rob, b.rob) / HARI_GANGGU.rob * pasang;
  if (masuk > 0.1) g.air(-5.5 + masuk / 2, 0.07, 0, masuk, 13.96, '#2a9fd6', 0.66);
  // genangan hujan
  const genang = di(HARI_GANGGU.hujan, b.hujan) / HARI_GANGGU.hujan * (0.8 + 0.2 * hujan);
  if (genang > 0.05) g.silinder(1.6, 0.012, 2.3, 4.6 * genang, 0.03, 2.9 * genang, '#4bb3e6', { alpha: 0.8, sifat: 3 });

  /* jalan dan trotoar */
  g.kotak(8.35, 0, 0, 2.1, 0.03, 14, '#5d6675'); g.kotak(7.05, 0, 0, 0.5, 0.07, 14, '#d8d4cc'); g.kotak(3.2, 0, -0.4, 7.2, 0.025, 1.3, '#dccfb2');
  for (let k = 0; k < 7; k++) g.kotak(8.35, 0.03, -6 + k * 2, 0.09, 0.012, 1, '#f8fafc');

  /* gedung sekolah */
  const X = 2.2;
  g.kotak(X, 0, -3.3, 8.2, 0.14, 4.4, '#cbd5e1'); g.kotak(X, 0.14, -3.8, 7.6, 1.6, 2.8, '#fdf1cd'); g.kotak(X, 0.14, -3.8, 7.68, 0.42, 2.88, '#2a9d8f');
  for (let k = 0; k < 5; k++) {
    const x = X - 3.04 + k * 1.52, nyala = !(v.listrik === 'hemat' && k % 2);   // kelas kosong: lampunya dimatikan
    if (k === 2) { g.kotak(x, 0.14, -2.4, 0.86, 1.28, 0.1, '#0f5f58'); g.bola(x + 0.28, 0.75, -2.33, 0.08, 0.08, 0.08, '#fcd34d'); continue; }
    g.kotak(x, 0.74, -2.42, 1.12, 0.78, 0.1, '#ffffff'); g.kotak(x, 0.81, -2.38, 0.96, 0.64, 0.08, nyala ? '#ffe27a' : '#7f9db3', { sifat: nyala ? 1 : 3 }); g.kotak(x, 0.81, -2.36, 0.05, 0.64, 0.08, '#ffffff');
  }
  for (let k = 0; k < 6; k++) g.kotak(X - 3.8 + k * 1.52, 0.14, -1.3, 0.14, 1.6, 0.14, '#ffffff');
  const tinggiAtap = 1.45, dalamAtap = 4.9, miring = Math.atan(tinggiAtap / (dalamAtap / 2));
  g.atap(X, 1.72, -3.25, 8.7, tinggiAtap, dalamAtap, '#cf5530'); g.kotak(X, 1.66, -3.25, 8.7, 0.07, 4.9, '#f5e6c8');
  for (let k = 1; k < 5; k++) { const f = k / 5; g.kotak(X, 1.72 + tinggiAtap * (1 - f), -3.25 + dalamAtap / 2 * f, 8.72, 0.035, 0.05, '#a83e20', { rx: miring }); }
  g.kotak(X, 1.72 + tinggiAtap - 0.05, -3.25, 8.8, 0.12, 0.2, '#a83e20');
  // panel surya: satu lembar = 1 kWp
  for (let k = 0; k < +v.panel; k++) g.grup(X - 3.0 + k * 2.0, 1.72 + tinggiAtap / 2 + 0.06, -3.25 + dalamAtap / 4 + 0.04, 0, 1, () => {
    g.kotak(0, 0, 0, 1.78, 0.05, 1.75, '#dbe4ee', { rx: miring });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const d = (j - 0.5) * 0.83; g.kotak((i - 1) * 0.57, 0.035 - d * Math.sin(miring), d * Math.cos(miring), 0.53, 0.05, 0.78, '#1e3f8f', { rx: miring, sifat: 3 }); }
  });
  // tiang bendera
  g.silinder(-0.9, 0, 1.0, 0.07, 3.1, 0.07, '#e2e8f0'); g.silinder(-0.9, 0, 1.0, 0.55, 0.14, 0.55, '#cbd5e1');
  for (let k = 0; k < 4; k++) { const q = Math.sin(waktu * 3.2 - k * 0.8) * 0.05 * (k + 1), x = -0.74 + k * 0.23; g.kotak(x, 2.75, 1 + q, 0.24, 0.26, 0.03, '#dc2626', { ry: -q * 1.6 }); g.kotak(x, 2.49, 1 + q, 0.24, 0.26, 0.03, '#ffffff', { ry: -q * 1.6 }); }

  /* tandon air hujan: tingginya mengikuti isi (m³), talang dari atap */
  if (+v.tandon) {
    const s = 0.45 + 0.24 * +v.tandon, tx = -2.45, tz = -1.6;
    g.silinder(tx, 0, tz, 1.45, 0.16, 1.45, '#b8c0cc'); g.silinder(tx, 0.16, tz, 1.2, s, 1.2, '#2563eb'); g.kerucut(tx, 0.16 + s, tz, 1.22, 0.22, 1.22, '#1d4ed8');
    for (let k = 1; k < 4; k++) g.silinder(tx, 0.16 + s * k / 4, tz, 1.25, 0.04, 1.25, '#1e40af');
    g.kotak(tx + 0.65, 1.62, tz + 0.3, 1.3, 0.1, 0.1, '#94a3b8'); if (s < 1.35) g.kotak(tx, 0.3 + s, tz + 0.3, 0.1, 1.42 - s, 0.1, '#94a3b8');
    g.kotak(tx, 0.3, tz + 0.66, 0.1, 0.09, 0.2, '#f59e0b');
  }

  /* sampah */
  const bak = { campur: ['#475569'], pilah: ['#16a34a', '#eab308', '#dc2626'], kompos: ['#16a34a', '#eab308', '#dc2626'] }[v.sampah];
  bak.forEach((w, k) => { g.kotak(4.3 + k * 0.6, 0.02, 0.55, 0.46, 0.62, 0.46, w); g.kotak(4.3 + k * 0.6, 0.64, 0.55, 0.53, 0.09, 0.53, '#334155'); });
  if (v.sampah === 'campur') [[4.9, 0.6, 0.6, '#1f2937'], [5.35, 0.4, 0.5, '#374151'], [5.1, 0.95, 0.45, '#0f172a'], [4.55, 1.05, 0.36, '#6b7280']].forEach(([x, z, s, w]) => g.gumpal(x, s * 0.4, z, s, s * 0.9, s, w));
  if (v.sampah === 'kompos') { g.kotak(5.2, 0.02, 1.5, 1.4, 0.6, 0.85, '#a16a3a'); [0.14, 0.34].forEach(y => g.kotak(5.2, y, 1.5, 1.46, 0.06, 0.91, '#7c4a21')); g.kotak(5.2, 0.5, 1.5, 1.24, 0.16, 0.7, '#4a2f1b'); [[4.85, 1.4], [5.3, 1.65], [5.55, 1.35]].forEach(([x, z], k) => g.gumpal(x, 0.7, z, 0.24, 0.14, 0.2, ['#84cc16', '#f59e0b', '#65a30d'][k])); }

  /* pohon peneduh: satu pohon mewakili 10 batang; yang tidak bertahan mengering lalu hilang */
  const tanam = Math.round(+v.pohon / 10), bertahan = Math.round(b.hidup / 10);
  for (let k = 0; k < Math.min(tanam, 10); k++) { const [x, z] = POHON_AKSI[k], mati = k >= bertahan; pohon3D(g, x, z, mati && p > 0 ? 0.5 * (1 - t) : 0.42 + 0.72 * t, waktu, mati && t > 0.15); }

  /* perlindungan dari rob dan banjir */
  if (v.lindung === 'mangrove' || v.lindung === 'gabung') BAKAU_AKSI.forEach(([x, z], k) => bakau3D(g, x, z, (0.55 + 0.6 * t) * (0.9 + acak3D(k) * 0.25), waktu));
  if (v.lindung === 'resapan' || v.lindung === 'gabung') [-1.2, 1.6, 4.4].forEach((x, n) => {
    g.kotak(x, 0.005, 5.3, 0.26, 0.03, 2.9, '#94a3b8'); g.kotak(x, 0.03, 5.3, 0.14, 0.015, 2.9, '#4bb3e6', { sifat: 3 });
    // sumur terpotong di tepi maket: kerikil dan air yang meresap terlihat
    g.silinder(x, -0.02, 6.95, 1.0, 0.12, 1.0, '#cbd5e1'); g.silinder(x, 0.1, 6.95, 0.6, 0.03, 0.6, '#334155');
    for (let k = 0; k < 14; k++) g.gumpal(x + (acak3D(k + n * 20) - 0.5) * 0.66, -1.3 + (k % 7) * 0.18, 7.04 + acak3D(k + 5) * 0.14, 0.24, 0.22, 0.22, k % 3 ? '#94a3b8' : '#cbd5e1');
    for (let k = 0; k < 7; k++) { const f = (waktu * 0.45 + k / 7 + n * 0.2) % 1, sisi = (acak3D(k + n) - 0.5) * 2 * Math.max(0, f - 0.55); g.bola(x + (acak3D(k * 3 + n) - 0.5) * 0.5 + sisi * 1.6, -0.1 - f * 1.75, 7.26, 0.1, 0.15, 0.1, '#38bdf8', { sifat: 3 }); }
    g.silinder(x, -1.45, 6.95, 0.98, 1.43, 0.98, '#9fd8f5', { alpha: 0.32 });
  });
  if (v.lindung === 'tanggul') {
    g.kotak(-5.35, -0.9, 0, 0.5, 1.75, 14, '#a9b2bd'); g.kotak(-5.35, 0.85, 0, 0.62, 0.1, 14.02, '#d3dae2');
    // pompa: mengambil genangan di halaman lalu membuangnya melewati tanggul
    g.kotak(-4.35, 0, 3.6, 0.8, 0.5, 0.6, '#f59e0b'); g.silinder(-4.35, 0.5, 3.6, 0.36, 0.26, 0.36, '#78350f');
    const abu = '#566273'; g.kotak(-3.0, 0.08, 3.6, 2.0, 0.14, 0.14, abu); g.kotak(-4.85, 0, 3.6, 0.15, 1.25, 0.15, abu); g.kotak(-5.45, 1.15, 3.6, 1.3, 0.15, 0.15, abu); g.kotak(-6.05, 0.85, 3.6, 0.15, 0.4, 0.15, abu);
    g.kotak(-6.05, mukaLaut, 3.6, 0.11, 0.86 - mukaLaut, 0.11, '#7dd3fc', { sifat: 3 });
  }

  /* perjalanan ke sekolah: 9 kendaraan mewakili 180 murid yang tadinya diantar motor */
  const nAlih = Math.round(9 * di(0, b.beralih) / 100), L = 14;
  for (let k = 0; k < 9; k++) {
    const alih = k < nAlih, jalan = alih && k % 2, laju = jalan ? 0.55 : 1.1;
    const z = 7 - ((k * L / 9 + waktu * laju) % L), s = 1.12 * jepit((6.9 - Math.abs(z)) / 0.5, 0, 1);
    if (jalan) orang3D(g, 7.05, 0.07, z, Math.PI, s, waktu, { fase: k, kerudung: k % 4 === 1, tas: k % 4 === 1 ? '#db2777' : '#475569' });
    else if (alih) sepeda3D(g, 7.72, 0.03, z, Math.PI, s, waktu + k, k % 4 ? '#0ea5e9' : '#f43f5e', k % 4 ? '#0891b2' : '#f472b6');
    else motor3D(g, k % 2 ? 8.0 : 8.95, 0.03, z, Math.PI, s, waktu + k * 0.4, ['#dc2626', '#1d4ed8', '#0f766e'][k % 3]);
  }

  /* emisi: satu gumpalan = 1 ton CO₂e per tahun */
  const E = di(TOTAL_EMISI, h.emisi);
  GUMPAL_AKSI.forEach(([x, y, z], k) => { const s = jepit(E - k, 0, 1); if (s > 0.03) g.gumpal(x + Math.sin(waktu * 0.5 + k) * 0.08, y + Math.sin(waktu * 0.8 + k * 1.7) * 0.06, z, 0.86 * s, 0.7 * s, 0.86 * s, k % 3 ? '#7b8494' : '#646d7d', { alpha: 0.8 }); });

  /* hujan */
  if (hujan > 0.05) for (let k = 0; k < 90; k++) { const f = (waktu * 1.9 + acak3D(k + 3)) % 1; g.kotak(-9.5 + acak3D(k) * 19, 5 - f * 5, -6.8 + acak3D(k + 71) * 13.6, 0.025, 0.42 * hujan, 0.025, '#e0f2fe', { alpha: 0.75 }); }
}

SIM.aksiiklim.tiga = {
  batas: { min: [-10, -2, -7], max: [9.8, 3.5, 7.2] }, kamera: { putar: 0.42, tunduk: 0.5 }, atas: 90, bawah: 28,
  adegan: adeganAksi,
  hias(ctx, W, H, v, h, p) {
    panelAksi(ctx, W, H, v, h, p);
    label(ctx, '1 gumpalan = 1 ton CO₂e', 14, 98, { ukuran: 10.5, tebal: true, warna: '#334155', latar: 'rgba(255,255,255,.82)' });
  },
  titik: v => ({
    listrik: [2.2, 1.2, -1.2, LISTRIK_AKSI[v.listrik].nama], panel: [2.2 - 3 + Math.max(0, v.panel - 1), 2.9, -2, `Panel surya ${v.panel} kWp`],
    alih: [7.9, 1.3, 2, `Target beralih ${v.alih}%`], sampah: [4.9, 0.9, 0.6, SAMPAH_AKSI[v.sampah].nama], pohon: [-3.7, 1.9, 2.2, `${v.pohon} pohon (1 gambar = 10)`],
    lindung: v.lindung === 'resapan' ? [1.6, 0.1, 7, 'Sumur resapan + saluran'] : [-5.6, 0.9, 3.4, LINDUNG_AKSI[v.lindung].nama],
    tandon: [-2.45, 0.6 + 0.24 * v.tandon, -1.6, `Tandon ${v.tandon} m³`], kelola: [-0.9, 3.1, 1, KELOLA_AKSI[v.kelola].nama]
  })
};

/* =========================================================
   NalarSTEM — adegan 3D laboratorium maya
   Misi yang punya adegan 3D menambahkan ke SIM[id]:
     tiga: {
       batas {min, max}, kamera {putar, tunduk}, atas, bawah   → pembingkaian (lihat js/tiga.js)
       adegan(g, v, h, p, waktu)   → menyusun benda 3D
       hias(ctx, W, H, v, h, p, titik) → tulisan & bilah angka 2D di atas gambar 3D; titik(x, y, z) → [px, py]
       lama(h) → lama animasi uji dalam milidetik (bila kosong: 2400)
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

/* ---------- Benda pantai & alat bantu bentuk (dipakai mulai Misi 25) ---------- */
// batang lurus dari titik a ke titik b: tali, tiang miring, lengan, kaki
function batang3D(g, a, b, tebal, warna, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = Math.hypot(...d) || 1e-6;
  g.silinder(a[0], a[1], a[2], tebal, p, tebal, warna, { ...o, rz: -Math.asin(jepit(d[0] / p, -1, 1)), rx: Math.atan2(d[2], d[1]) });
}
// panah gaya mendatar; arah 1 = ke kanan, −1 = ke kiri
function panah3D(g, x, y, z, panjang, arah, warna, alpha = 1) {
  const q = panjang - 0.42, o = { rz: -arah * Math.PI / 2, sifat: 1, alpha };
  if (q > 0) g.silinder(x, y, z, 0.17, q, 0.17, warna, o);
  g.kerucut(x + arah * Math.max(0, q), y, z, 0.46, Math.min(0.42, panjang), 0.46, warna, o);
}
function kelapa3D(g, x, z, s, waktu) {
  g.grup(x, 0, z, 0, s, () => {
    const T = Array.from({ length: 7 }, (_, k) => [0.75 * Math.pow(k / 6, 1.8), k * 0.55, 0]);
    for (let k = 0; k < 6; k++) batang3D(g, T[k], T[k + 1], 0.27 - k * 0.022, k % 2 ? '#9b7653' : '#8a6645');
    const [cx, cy] = T[6], ayun = Math.sin(waktu * 1.3 + z) * 0.05;
    for (let k = 0; k < 8; k++) g.grup(cx, cy + 0.05, 0, k * 0.785 + 0.2, 1, () => {
      const w = k % 2 ? '#3f9a45' : '#2f8339';
      g.kotak(0.45, 0.08, 0, 0.95, 0.05, 0.3, w, { rz: 0.16 + ayun }); g.kotak(1.15, -0.02, 0, 0.75, 0.05, 0.24, w, { rz: -0.55 + ayun });
    });
    [[0.16, 0.12], [-0.14, 0.14], [0, -0.18]].forEach(([a, b]) => g.bola(cx + a, cy - 0.14, b, 0.26, 0.28, 0.26, '#7a8f3a'));
  });
}
function perahu3D(g, x, y, z, ry, s) { // jukung bercadik
  g.grup(x, y, z, ry, s, () => {
    g.kotak(0, 0, 0, 2.5, 0.42, 0.72, '#1d6fb8'); g.kotak(0, 0.42, 0, 2.6, 0.09, 0.84, '#f8fafc'); g.kotak(0, 0.43, 0, 2.3, 0.1, 0.56, '#6b4423');
    [-1, 1].forEach(k => { g.kotak(k * 1.5, 0.16, 0, 0.95, 0.34, 0.56, '#1d6fb8', { rz: k * 0.42 }); g.kotak(k * 1.42, 0.5, 0, 0.9, 0.08, 0.6, '#facc15', { rz: k * 0.42 }); });
    [-0.75, 0.75].forEach(k => g.silinder(k, 0.56, -1.15, 0.08, 2.3, 0.08, '#d6b36a', { rx: Math.PI / 2 }));
    [-1.15, 1.15].forEach(k => g.silinder(1.5, 0.3, k, 0.13, 3, 0.13, '#e3c787', { rz: Math.PI / 2 }));
    g.kotak(0.4, 0.5, 0, 0.6, 0.3, 0.42, '#f1f5f9'); g.gumpal(-0.45, 0.58, 0, 0.8, 0.3, 0.5, '#3b9c8f');
  });
}
function ikan3D(g, x, y, z, ry, s, warna) {
  g.grup(x, y, z, ry, s, () => { g.bola(0, 0, 0, 0.62, 0.2, 0.24, warna, { sifat: 3 }); [-1, 1].forEach(k => g.kotak(-0.37, -0.015, k * 0.05, 0.22, 0.03, 0.09, '#8198ae', { ry: k * 0.55 })); });
}
/* Murid menarik ke arah +x sambil memegang gagang tali di belakangnya.
   condong = kemiringan badan (radian), kaki = [[maju, angkat], [maju, angkat]], tangan = [x, y] gagang */
function penarik3D(g, x, y, z, condong, kaki, tangan) {
  const kulit = '#c98d5b', putih = '#f8fafc', biru = '#1e3a8a', s = Math.sin(condong), c = Math.cos(condong), pX = x + condong * 0.35, pY = y + 2.1 - condong * 0.42;
  kaki.forEach(([maju, angkat], k) => {
    const zK = z + (k ? 0.21 : -0.21), F = [x + maju, y + 0.14 + angkat, zK], P = [pX, pY, zK], dx = F[0] - P[0], dy = F[1] - P[1], d = Math.min(1.98, Math.hypot(dx, dy)), t = Math.sqrt(Math.max(0, 1 - d * d / 4));
    const L = [(P[0] + F[0]) / 2 - dy / d * t, (P[1] + F[1]) / 2 + dx / d * t, zK]; // lutut menekuk ke depan
    batang3D(g, P, L, 0.34, biru); batang3D(g, L, F, 0.27, biru); g.bola(...L, 0.32, 0.32, 0.32, biru); g.kotak(F[0] + 0.1, F[1] - 0.14, zK, 0.48, 0.17, 0.24, '#1f2937');
  });
  g.kotak(pX, pY - 0.12, z, 0.46, 0.3, 0.76, biru, { rz: -condong }); g.kotak(pX + s * 0.14, pY + c * 0.14, z, 0.48, 1.12, 0.82, putih, { rz: -condong });
  const bX = pX + s * 1.14, bY = pY + c * 1.14;
  [-1, 1].forEach(k => { // lengan: baju pendek lalu kulit sampai gagang
    const B = [bX, bY, z + k * 0.47], A = [tangan[0], tangan[1], z + k * 0.24], M = B.map((q, i) => lerp(q, A[i], 0.4));
    g.bola(...B, 0.32, 0.32, 0.32, putih); batang3D(g, B, M, 0.3, putih); batang3D(g, M, A, 0.17, kulit); g.bola(...A, 0.22, 0.22, 0.22, kulit);
  });
  const kX = bX + s * 0.5 + 0.05, kY = bY + c * 0.5;
  batang3D(g, [bX, bY - 0.05, z], [kX, kY, z], 0.24, kulit); g.bola(kX, kY, z, 0.68, 0.74, 0.66, kulit); g.bola(kX - 0.05, kY + 0.05, z, 0.72, 0.7, 0.72, '#1f2937', { rz: 0.2 }); g.bola(kX + 0.1, kY - 0.06, z, 0.58, 0.6, 0.58, kulit);
  g.bola(kX - 0.02, kY + 0.2, z, 0.76, 0.5, 0.76, '#1d4ed8'); g.kotak(kX + 0.42, kY + 0.17, z, 0.42, 0.06, 0.56, '#1d4ed8', { rz: -0.12 });
}

/* ---------------------------------------------------------
   TROLI IKAN DI PASIR — potongan pantai yang bergulir mengikuti troli.
   Bidang potong (z = ZP) melewati tengah roda depan, sehingga bagian yang terbenam terlihat.
   Troli, roda, dan kedalaman terbenam sebanding: 1 cm = 0,035 satuan. Jarak 40 m diperpendek menjadi 36 satuan.
   --------------------------------------------------------- */
const CM_TROLI = 0.035, LINTAS_3D = 36, ZP_TROLI = 1.5, KIRI_TROLI = -5.8, KANAN_TROLI = 6;
// gerak sebenarnya menurut hitungTroli(): dipercepat dulu, lalu laju tetap
function gerakTroli(h, p) {
  if (!h._bergerak) return { s: 0, t: 0, dipercepat: false, D: 0 };
  const t1 = h._v / h._a, s1 = h._v * t1 / 2, t = p * h.waktu;
  const s = p >= 1 ? JARAK_TROLI : Math.min(JARAK_TROLI, t < t1 ? h._a * t * t / 2 : s1 + h._v * (t - t1));
  return { s, t, dipercepat: t < t1, D: s / JARAK_TROLI * LINTAS_3D };
}
// letak tumpuan: sumbu z troli, jari-jari, jalur di pasir, dan tinggi alas bak
function bentukTroli(v) {
  const w = LEBAR_TROLI[v.lebar].w * CM_TROLI, n = +v.jumlah, X = -1.9;
  if (v.tumpu === 'seret') { const z = ZP_TROLI - 0.6; return { X, z, w, r: 0, alas: 0.13, jalur: [-0.6, -0.2, 0.2, 0.6].map(d => ({ z: z + d, w, papan: true })) }; }
  if (v.tumpu === 'rol') { const r = v.lebar === 'lebar' ? 0.32 : 0.25, z = ZP_TROLI - 0.68; return { X, z, w, r, alas: 2 * r + 0.04, jalur: [{ z, w: 1.6, sumbu: Array.from({ length: n }, (_, k) => X - 0.9 + 1.8 * k / (n - 1)) }] }; }
  const g = 0.77 + w / 2, z = ZP_TROLI - g, tepi = n === 2 ? [X] : n === 3 ? [X - 0.72] : [X - 0.72, X + 0.72];
  return { X, z, w, r: 0.46, alas: 0.6, jalur: [{ z: z - g, w, sumbu: tepi }, ...(n === 3 ? [{ z, w, sumbu: [X + 0.78] }] : []), { z: z + g, w, sumbu: tepi }] };
}
const TONGGAK_TROLI = [0, 10, 20, 30, 40];

function adeganTroli(g, v, h, p, waktu) {
  const B = bentukTroli(v), { D } = gerakTroli(h, p), jalan = p > 0 && p < 1, maju = jalan && h._bergerak, tahan = jalan && !h._bergerak;
  // sebelum diuji (p = 0) roda belum terbenam dan panah gesek belum berukuran, supaya hasilnya tidak bocor
  const benam = h.terbenam * CM_TROLI * jepit(p / 0.06, 0, 1), XL = KIRI_TROLI, XR = KANAN_TROLI, xs = Math.max(XL, -4.4 - D), xr = LINTAS_3D - 0.35 - D, paving = v.lintas === 'paving';
  const [atas, sisi] = { gembur: ['#e4c98f', '#d9b877'], basah: ['#bd9a69', '#a88453'], paving: ['#e4c98f', '#d9b877'] }[v.lintas];
  const alurGelap = v.lintas === 'basah' ? '#7d5f38' : '#a47f45';
  // benda di dunia yang ikut bergulir: hanya yang berada di dalam potongan maket, mengecil di tepinya
  const taruh = (xw, isi) => { const x = xw - D, s = jepit(Math.min(x - XL, XR - x) / 0.6, 0, 1); if (s > 0.02) isi(x, s); };
  const balok = (a, b, y, t, z, d, warna, o) => { a = Math.max(a, XL); b = Math.min(b, XR); if (b > a) g.kotak((a + b) / 2, y, z, b - a, t, d, warna, o); };

  /* tanah: dua lapis bawah, lalu pasir atas yang dibelah menurut jalur tumpuan */
  balok(XL, XR, -1.4, 0.38, -1.2, 5.4, '#85653f'); balok(XL, XR, -1.02, 0.4, -1.2, 5.4, '#bb935b');
  for (let k = 0; k < 16; k++) taruh(k * 2.9 - 5 + acak3D(k), (x, s) => g.gumpal(x, -1.2 + acak3D(k + 30) * 0.45, ZP_TROLI - 0.02, 0.26 * s, 0.17 * s, 0.14 * s, k % 2 ? '#efe3c8' : '#a8a29e'));
  const jalurPasir = (zA, zB, alur) => { // alur: [[x0, x1], …] = bagian yang sudah tertekan sedalam `benam`
    const z = (zA + zB) / 2, d = zB - zA, batas = Math.min(XR, xr), keras = paving && zB > B.z - 1.3; if (d < 0.005) return;
    const lapis = (a, b, y) => {
      a = Math.max(a, xs); b = Math.min(b, batas); if (b <= a) return;
      if (keras) { balok(a, b, -0.62, 0.48, z, d, sisi); balok(a, b, -0.14, 0.14 + y, z, d, '#bfc6cf'); } else { balok(a, b, -0.62, 0.62 + Math.min(y, -0.2), z, d, sisi); balok(a, b, -0.2, 0.2 + y, z, d, atas); } // alur dalam memotong sampai lapisan bawah
    };
    let x = xs; alur.forEach(([a, b]) => { a = Math.max(a, x); if (b <= a) return; lapis(x, a, 0); lapis(a, b, -benam); x = b;
      if (benam > 0.02 && !keras) { // dasar dan dinding alur dibuat lebih gelap agar kedalamannya terbaca
        balok(Math.max(a, xs), Math.min(b, batas), -benam, 0.01, z, d, alurGelap);
        if (zB >= ZP_TROLI) balok(Math.max(a, xs), Math.min(b, batas), -benam, benam, zA + 0.005, 0.01, alurGelap);
      }
    }); lapis(x, batas, 0);
  };
  const setTali = B.r ? Math.sqrt(Math.max(0, B.r * B.r - Math.pow(Math.max(0, B.r - benam), 2))) : 0;
  const zA0 = -3.9; let zK = zA0; const potong = paving ? [B.z - 1.3] : [];
  const isiCelah = (a, b) => { const q = potong.filter(c => c > a && c < b); [a, ...q].forEach((c, i, l) => jalurPasir(c, l[i + 1] === undefined ? b : l[i + 1], [])); };
  B.jalur.forEach(J => {
    const w2 = J.papan ? J.w / 2 : Math.max(0.13, J.w / 2), a = J.z - w2, b = Math.min(ZP_TROLI, J.z + w2); isiCelah(zK, a);
    jalurPasir(a, b, J.papan ? [[B.X - 1.3 - D, B.X + 1.3]] : J.sumbu.map(x => [x - D - setTali, x + setTali * 0.35])); zK = b;
  });
  isiCelah(zK, ZP_TROLI);
  if (paving) {
    const dari = B.z - 1.3, pjg = ZP_TROLI - dari;
    for (let k = 0; k < 52; k++) taruh(k * 0.92 - 4.2, x => { if (x > xs && x < xr) g.kotak(x, 0, dari + pjg / 2, 0.035, 0.008, pjg, '#7f8a98'); });
    for (let k = 1; k < 5; k++) balok(xs, Math.min(XR, xr), 0, 0.008, dari + pjg * k / 5, 0.035, '#7f8a98');
  }
  // garis batas terbenam 3 cm pada bidang potong
  balok(xs, Math.min(XR, xr), -3 * CM_TROLI - 0.014, 0.028, ZP_TROLI + 0.012, 0.012, '#dc2626', { sifat: 1 });
  /* laut di sisi awal */
  if (xs > XL) {
    for (let k = 1; k < 4; k++) balok(xs - k * 0.3, xs - (k - 1) * 0.3, -0.62, 0.6 - k * 0.15, -1.2, 5.4, '#d9bd85');
    const muka = -0.13 + Math.sin(waktu * 0.9) * 0.03;
    g.kotak((XL + xs) / 2, -0.62, -1.2, xs - XL, 0.62 + muka, 5.38, '#1887c2', { alpha: 0.72 }); g.air((XL + xs) / 2, muka, -1.2, xs - XL, 5.4, '#2a9fd6', 0.7);
  }
  taruh(-3.5, (x, s) => perahu3D(g, x, -0.12, -2.55, 0.16, 0.95 * s));
  /* jalan dan bak mobil pengepul di sisi akhir */
  if (xr < XR) {
    balok(xr, XR, -0.62, 0.42, -1.2, 5.4, sisi); balok(xr, XR, -0.2, 0.25, -1.2, 5.4, '#667080'); balok(xr, xr + 0.16, 0.05, 0.03, -1.2, 5.4, '#e5e7eb');
    const m = LINTAS_3D + 3.3 - D, b = m + 9;
    balok(m, b, 1.1, 0.16, -2.3, 2.5, '#1e40af'); balok(m, b, 1.26, 0.75, -3.5, 0.1, '#2563eb'); balok(m, b, 1.26, 0.75, -1.1, 0.1, '#2563eb'); balok(m - 0.08, m, 0.45, 0.7, -2.3, 2.5, '#2563eb'); balok(m + 0.35, b, 0.62, 0.48, -2.3, 2.1, '#1f2937');
    [-3.3, -1.3].forEach(z => balok(m - 0.03, m + 0.06, 1.0, 0.2, z, 0.3, '#ef4444', { sifat: 1 }));
    balok(m + 0.5, m + 1.7, 1.26, 0.62, -2.7, 1.1, '#f8fafc'); balok(m + 0.5, m + 1.7, 1.88, 0.1, -2.7, 1.16, '#e2e8f0');
    taruh(LINTAS_3D + 4.95, (x, s) => { [-3.45, -1.45].forEach(z => g.silinder(x, 0.65, z, 1.2 * s, 0.36, 1.2 * s, '#111827', { rx: Math.PI / 2 })); g.silinder(x, 0.65, -1.1, 0.6 * s, 0.03, 0.6 * s, '#cbd5e1', { rx: Math.PI / 2 }); });
    taruh(LINTAS_3D + 1.5, (x, s) => { g.kotak(x, 0.05, -2.7, 1.1 * s, 0.62 * s, 0.8 * s, '#f8fafc'); g.kotak(x, 0.05 + 0.62 * s, -2.7, 1.16 * s, 0.1, 0.86 * s, '#dbe4ee'); });
  }

  /* pemandangan pantai */
  for (let k = 0; k < 5; k++) taruh(1.6 + k * 7.4, (x, s) => kelapa3D(g, x, -3 + acak3D(k) * 0.5, s * (0.88 + acak3D(k + 4) * 0.2), waktu));
  [[5.3, 0], [19.8, 1], [27.6, 0]].forEach(([xw, jenis]) => taruh(xw, (x, s) => {
    if (jenis) { [-1, 1].forEach(a => [-1, 1].forEach(b => g.silinder(x + a * 0.95 * s, 0, -2.75 + b * 0.6 * s, 0.1, 1.9 * s, 0.1, '#8a5a32'))); g.atap(x, 1.85 * s, -2.75, 2.5 * s, 0.75 * s, 1.75 * s, '#b98a4b'); g.kotak(x, 0.45 * s, -2.75, 1.9 * s, 0.1, 1.15 * s, '#a16a3a'); }
    else { [-0.9, 0.9].forEach(a => g.silinder(x + a * s, 0, -2.7, 0.09, 1.45 * s, 0.09, '#8a5a32')); g.kotak(x, 1.35 * s, -2.7, 2 * s, 0.07, 0.07, '#8a5a32'); for (let i = 0; i < 9; i++) g.kotak(x + (i - 4) * 0.21 * s, 0.35 * s, -2.7, 0.025, 1 * s, 0.025, '#2f9e8f'); for (let i = 0; i < 5; i++) g.kotak(x, (0.45 + i * 0.2) * s, -2.7, 1.7 * s, 0.025, 0.025, '#2f9e8f'); }
  }));
  for (let k = 0; k < 26; k++) taruh(-3.6 + k * 1.52, (x, s) => {
    const z = -3.6 + acak3D(k + 11) * (paving ? 2.2 : 2.6), u = s * (0.7 + acak3D(k) * 0.6); if (x > xr - 0.4) return;
    if (k % 4 === 0) [0, 1, 2].forEach(i => g.gumpal(x + (i - 1) * 0.26 * u, 0.06, z + (i % 2) * 0.16, 0.42 * u, 0.24 * u, 0.4 * u, i % 2 ? '#5aa845' : '#3f8f3a'));
    else if (k % 4 === 2) g.gumpal(x, 0.04, z, 0.4 * u, 0.26 * u, 0.32 * u, '#a8a29e'); else g.bola(x, 0.03, z, 0.17 * u, 0.12 * u, 0.15 * u, k % 3 ? '#fff7ed' : '#fda4af');
    if (v.lintas === 'basah' && k % 3 === 0) g.silinder(x + 0.4, 0.004, -0.9 + acak3D(k + 60) * 0.8, 0.9 * s, 0.012, 0.5 * s, '#8fb7cc', { sifat: 3 });
  });
  // tonggak jarak tiap 10 m; garis mulai dan garis akhir di lintasan
  const zT = B.z - 1.5;
  TONGGAK_TROLI.forEach(m => taruh(m / 40 * LINTAS_3D - 0.55, (x, s) => {
    for (let i = 0; i < 4; i++) g.silinder(x, i * 0.34 * s, zT, 0.12, 0.34 * s, 0.12, i % 2 ? '#ffffff' : '#dc2626');
    g.kotak(x, 0.004, (zT + ZP_TROLI) / 2, 0.07, 0.012, ZP_TROLI - zT, m % 40 ? '#fef3c7' : '#ffffff');
  }));
  if (!paving) for (let k = 3; k < 50; k++) { const xw = k * 0.72, x = xw - D; if (x < 2.1 && x > -0.4 && x < xr) g.silinder(x, 0.003, B.z + (k % 2 ? 0.2 : -0.2), 0.3, 0.01, 0.15, sisi); }

  /* troli */
  const goyang = maju ? Math.sin(waktu * 31) * 0.012 * (1 + h.terbenam * 0.3) : tahan ? Math.sin(waktu * 23) * 0.012 : 0;
  const X = B.X + (tahan ? Math.sin(waktu * 9) * 0.02 : 0), Y = B.alas - benam + goyang, putar = B.r ? -D / B.r : 0, sudut = Math.PI / 2;
  B.jalur.forEach(J => {
    if (J.papan) { g.kotak(X, -benam, J.z, 2.6, 0.14, J.w, v.lebar === 'lebar' ? '#1f2937' : '#7c4a21'); return; }
    J.sumbu.forEach(x => {
      const y = B.r - benam, z0 = J.z - J.w / 2;
      if (v.tumpu === 'rol') {
        g.silinder(x, y, z0, 0.5, J.w, 0.5, '#d2ac55', { rx: sudut }); [0.14, 0.5, 0.86].forEach(f => g.silinder(x, y, z0 + J.w * f - 0.02, 0.54, 0.05, 0.54, '#a57c2e', { rx: sudut }));
        if (v.lebar === 'lebar') [0.04, 0.38, 0.72].forEach(f => g.silinder(x, y, z0 + J.w * f, 2 * B.r, J.w * 0.24, 2 * B.r, '#1f2937', { rx: sudut }));
        [0, 1].forEach(i => { const a = putar + i * sudut; g.kotak(x + Math.sin(a) * 0.21, y - Math.cos(a) * 0.21, J.z, 0.07, 0.42, J.w + 0.05, '#6b4a1c', { rz: a }); });
      } else {
        g.silinder(x, y, z0, 2 * B.r, J.w, 2 * B.r, '#15191f', { rx: sudut }); g.silinder(x, y, z0 - 0.015, 1.3 * B.r, J.w + 0.03, 1.3 * B.r, '#dfe5ec', { rx: sudut });
        for (let i = 0; i < 3; i++) { const a = putar + i * Math.PI / 3; g.kotak(x + Math.sin(a) * 0.29, y - Math.cos(a) * 0.29, J.z, 0.06, 0.58, J.w + 0.07, '#64748b', { rz: a }); }
        if (v.lebar === 'lebar') for (let i = 0; i < 12; i++) { const a = putar + i * Math.PI / 6; g.kotak(x - Math.sin(a) * 0.44, y + Math.cos(a) * 0.44, J.z, 0.1, 0.045, J.w, '#3b434e', { rz: a }); }
        const minyak = v.poros === 'lumas'; g.silinder(x, y, z0 - 0.07, 0.2, J.w + 0.14, 0.2, minyak ? '#facc15' : '#475569', { rx: sudut, sifat: minyak ? 3 : 0 });
        if (minyak) { const f = (waktu * 0.5 + x) % 1; if (y - 0.1 - f * 0.3 > 0) g.bola(x, y - 0.1 - f * 0.3, J.z + J.w / 2 + 0.09, 0.07, 0.1, 0.07, '#facc15', { sifat: 3 }); }
      }
      // gundukan pasir yang didorong di depan tumpuan
      if (benam > 0.03 && !paving) for (let i = 0; i < (v.tumpu === 'rol' ? 5 : 1); i++) g.gumpal(x + setTali + 0.05, 0, v.tumpu === 'rol' ? J.z + (i - 2) * 0.33 : J.z - 0.02, 0.3 + benam * 0.9, 0.08 + benam * 0.8, v.tumpu === 'rol' ? 0.42 : J.w * 1.2 + 0.24, atas);
    });
    if (v.tumpu === 'roda') J.sumbu.forEach(x => { if (J.z > B.z) g.silinder(x, B.r - benam, 2 * B.z - J.z, 0.1, 2 * (J.z - B.z), 0.1, '#64748b', { rx: sudut }); else if (J.z === B.z) g.kotak(x, B.r - benam, B.z, 0.12, 0.2, J.w + 0.3, '#64748b'); });
  });
  if (v.tumpu === 'seret' && !paving) for (let i = 0; i < 6; i++) g.gumpal(X + 1.42, 0, B.z - 0.68 + i * 0.27, 0.5, 0.34 + acak3D(i) * 0.2, 0.36, sisi);
  if (v.tumpu === 'rol') [-1, 1].forEach(k => g.kotak(X, B.r - benam - 0.06, B.z + k * 0.6, 2.3, 0.14, 0.08, '#8a5a32'));
  g.kotak(X, Y, B.z, 2.5, 0.1, 1.44, '#a16a3a');
  const biru = '#2b7de0', tb = 0.52, y0 = Y + 0.1;
  [-1, 1].forEach(k => { g.kotak(X, y0, B.z + k * 0.67, 2.45, tb, 0.07, biru); g.kotak(X + k * 1.19, y0, B.z, 0.07, tb, 1.3, biru); g.kotak(X, y0 + tb - 0.02, B.z + k * 0.67, 2.52, 0.08, 0.13, '#1d5fb4'); g.kotak(X + k * 1.19, y0 + tb - 0.02, B.z, 0.13, 0.08, 1.4, '#1d5fb4'); });
  for (let k = 0; k < 7; k++) g.kotak(X - 0.99 + k * 0.33, y0 + 0.1, B.z + 0.71, 0.1, 0.3, 0.02, '#1d5fb4');
  // muatan: satu ikan mewakili 2,5 kg, di atas es
  const isi = +v.muatan, es = y0 + 0.1 + 0.3 * isi / 40, nIkan = Math.round(isi / 2.5); g.kotak(X, y0, B.z, 2.34, es - y0, 1.28, '#e8f5fb');
  for (let k = 0; k < 14; k++) g.kotak(X - 1.05 + acak3D(k) * 2.1, es - 0.02, B.z - 0.55 + acak3D(k + 20) * 1.1, 0.15, 0.1, 0.15, '#ffffff', { ry: k });
  for (let k = 0; k < nIkan; k++) { const l = Math.floor(k / 9), i = k % 9; ikan3D(g, X - 0.72 + (i % 3) * 0.72 + (acak3D(k) - 0.5) * 0.14 + l * 0.12, es + 0.12 + l * 0.17, B.z - 0.4 + Math.floor(i / 3) * 0.4, (acak3D(k + 7) - 0.5) * 0.7 + (k % 2 ? Math.PI : 0), 1.12, ['#8fa9c4', '#b7c6d6', '#7f9cb0'][k % 3]); }

  /* murid penarik */
  const kakiJalan = f => [0.6 * Math.cos(f), Math.max(0, -Math.sin(f)) * 0.3], f = D * 1.95, yK = x => (x > xr ? 0.05 : 0), selip = (waktu * 1.6) % 1;
  const condong = maju ? 0.24 : tahan ? 0.58 : 0.1, xO = 2.4 + (tahan ? 0.35 : 0), kaki = maju ? [kakiJalan(f), kakiJalan(f + Math.PI)] : tahan ? [[-0.85 - selip * 0.22, 0], [0.4, 0]] : [[-0.2, 0], [0.24, 0]];
  const gagang = [xO - (tahan ? 0.75 : 0.85), 1.62 + (maju ? Math.sin(f * 2) * 0.03 : 0)];
  penarik3D(g, xO, yK(xO), B.z, condong, kaki, gagang);
  g.silinder(gagang[0], gagang[1], B.z - 0.42, 0.1, 0.84, 0.1, '#8a5a32', { rx: sudut }); batang3D(g, [X + 1.24, y0 + 0.3, B.z], [gagang[0], gagang[1], B.z], 0.065, '#f8e7c0');
  // butir pasir yang terlempar: dari tumpuan yang berjalan atau kaki yang selip
  if (!paving && jalan) for (let k = 0; k < 14; k++) { const q = (waktu * 2.2 + acak3D(k)) % 1, u = 0.05 + acak3D(k + 3) * 0.06, x0 = tahan ? xO - 0.95 : B.X - 0.9; g.gumpal(x0 - q * (0.5 + acak3D(k + 5) * 0.8), 0.04 + (0.5 + acak3D(k + 8) * 0.5) * q * (1 - q) * 1.7, B.z + (tahan ? -0.21 : (k % 2 ? 0.75 : -0.75)) + (acak3D(k + 9) - 0.5) * 0.3, u, u, u, sisi); }

  /* gaya: panjang panah sebanding besarnya. Saat laju sudah tetap panah disembunyikan, karena resultannya tidak lagi 120 N − gesek. */
  const jelas = maju ? jepit(1 - (p - 0.05) / 0.08, 0, 1) : 1;
  if (jelas > 0.02) {
    const N = 1.7 / F_TARIK_TROLI, zG = ZP_TROLI + 0.5, yG = -0.85, nyata = p > 0 ? Math.max(0.24, Math.min(h.gesek, F_TARIK_TROLI) * N) : 0.8;
    panah3D(g, X + 1.35, Y + 1.5, B.z, 1.7, 1, '#16a34a', jelas); panah3D(g, B.X + 1, yG, zG, nyata, -1, '#dc2626', p > 0 ? jelas : 0.45);
    if (p > 0 && h.gesek > F_TARIK_TROLI) g.silinder(B.X + 1 - nyata, yG, zG, 0.13, Math.min(4.7, h.gesek * N) - nyata, 0.13, '#fca5a5', { rz: sudut, alpha: 0.55, sifat: 1 }); // sisa kemampuan gesekan
  }
}

SIM.troli.tiga = {
  batas: { min: [KIRI_TROLI, -1.4, -3.7], max: [KANAN_TROLI, 3.9, 1.9] }, kamera: { putar: 0.3, tunduk: 0.4 }, atas: 112, bawah: 30,
  // 10 kali lebih cepat daripada waktu tempuh hasil hitungan, sehingga rancangan yang lambat memang tampak lambat
  lama: h => (h._bergerak ? jepit(h.waktu * 100, 2400, 7500) : 2800),
  adegan: adeganTroli,
  hias(ctx, W, H, v, h, p, titik) {
    const u = W < 380 ? 9.5 : 10.5, w = W - 32, G = gerakTroli(h, p), B = bentukTroli(v), hijau = '#15803d', merah = '#b91c1c', putih = 'rgba(255,255,255,.88)';
    const cukup = h.gesek < F_TARIK_TROLI, bilah = (y, nilai, batas, maks, warna, teks, teksBatas, isi = warna) => {
      label(ctx, teks, 16, y, { ukuran: u, tebal: true, warna }); label(ctx, teksBatas, W - 16, y, { ukuran: 9, rata: 'right', warna: '#334155' });
      bilahNilai(ctx, 16, y + 9, w, nilai, maks, isi); ctx.fillStyle = '#0f172a'; ctx.fillRect(16 + w * batas / maks - 1, y + 6, 2, 15);
    };
    // tulisan yang menempel pada benda 3D
    const tempel = (t, x, y, z, geser, o) => { const q = titik(x, y, z); if (q) { ctx.font = `700 ${u}px "Plus Jakarta Sans", system-ui, sans-serif`; const l = ctx.measureText(t).width / 2 + 9; label(ctx, t, jepit(q[0], l, W - l), jepit(q[1] + geser, 122, H - 34), { ukuran: u, tebal: true, rata: 'center', ...o }); } };
    const sudahUji = p > 0, tampilGaya = p <= 0.05 || p >= 1 || !h._bergerak;
    const depan = titik(0, 0, ZP_TROLI), belakang = titik(0, 0, -3); // tulisan pada bidang potong hanya bila sisi itu menghadap murid
    if (tampilGaya && LINTAS_3D - G.D > 6 && depan && depan[1] > belakang[1] + 8) tempel('batas terbenam 3 cm', 4.6, -3 * CM_TROLI, ZP_TROLI, 12, { ukuran: 9, warna: merah, latar: 'rgba(255,255,255,.8)' });
    if (!tampilGaya) TONGGAK_TROLI.forEach(m => { const x = m / 40 * LINTAS_3D - 0.55 - G.D; if (x > KIRI_TROLI + 0.3 && x < KANAN_TROLI - 0.3) tempel(`${m} m`, x, 1.36, B.z - 1.5, -9, { ukuran: 9.5, warna: '#7f1d1d', latar: 'rgba(255,255,255,.8)' }); });
    if (tampilGaya) {
      tempel(`F tarik ${F_TARIK_TROLI} N`, B.X + 2.1, B.alas + 1.5, B.z, -16, { warna: hijau, latar: 'rgba(255,255,255,.92)' });
      tempel(!sudahUji ? 'f gesek ? N' : h._bergerak ? `f gesek ${h.gesek} N` : `f gesek maks ${h.gesek} N`, B.X - 0.3, -0.85, ZP_TROLI + 0.5, 18, { warna: merah, latar: 'rgba(255,255,255,.92)' });
    }
    ctx.fillStyle = 'rgba(255,255,255,.93)'; kotakBulat(ctx, 8, 6, W - 16, 78, 9); ctx.fill();
    if (sudahUji) {
      bilah(17, h.gesek, F_TARIK_TROLI, 400, cukup ? hijau : merah, `Gaya gesek ${h.gesek} N`, 'batas 120 N');
      bilah(55, h.terbenam, 3, 12, h.terbenam <= 3 ? '#0369a1' : merah, `Tumpuan terbenam ${fx(h.terbenam)} cm`, 'batas 3 cm');
    } else { bilah(17, 0, F_TARIK_TROLI, 400, '#334155', 'Gaya gesek ? N', 'batas 120 N', '#e2e8f0'); bilah(55, 0, 3, 12, '#334155', 'Tumpuan terbenam ? cm', 'batas 3 cm', '#e2e8f0'); }
    const ket = !sudahUji ? AJAK_UJI : !h._bergerak ? 'Resultan 0 N → troli DIAM' : p > 0 && p < 1 && !G.dipercepat ? `Laju tetap ${fx(h.laju, 2)} m/s (GLB)` : p > 0 && p < 1 ? `Resultan ${h.resultan} N → dipercepat` : `Saat mulai: resultan ${h.resultan} N → a ${fx(h.percepatan, 2)} m/s²`;
    label(ctx, ket, 14, 98, { ukuran: u, tebal: true, warna: !sudahUji ? '#0f766e' : h._bergerak ? '#0f172a' : merah, latar: putih });
    if (p > 0 && h._bergerak) { const t = `${fx(G.t, 0)} detik · ${fx(G.s, 0)} m`; ctx.font = `700 ${u}px "Plus Jakarta Sans", system-ui, sans-serif`; label(ctx, t, W - 14 - ctx.measureText(t).width / 2, 98, { ukuran: u, tebal: true, rata: 'center', warna: '#0f172a', latar: putih }); }
    if (p >= 1) akhirTroli(ctx, W, H, v, h);
    else label(ctx, '1 ikan = 2,5 kg · jarak 40 m diperpendek', W / 2, H - 13, { ukuran: 9.5, rata: 'center', warna: '#334155', latar: putih });
  },
  titik: v => {
    const B = bentukTroli(v), depan = B.jalur[B.jalur.length - 1], xR = depan.papan ? B.X : depan.sumbu[depan.sumbu.length - 1], roda = v.tumpu === 'roda';
    return {
      tumpu: [xR, B.r, ZP_TROLI, TUMPU_TROLI[v.tumpu].nama], lebar: [xR, 0.05, ZP_TROLI, `Tumpuan ${LEBAR_TROLI[v.lebar].w} cm`],
      jumlah: [xR, B.r, ZP_TROLI, v.tumpu === 'seret' ? 'Papan seret tidak memakai roda' : `${v.jumlah} ${roda ? 'roda' : 'rol'}`],
      poros: [xR, B.r, ZP_TROLI, !roda ? 'Pelumas hanya berpengaruh pada roda' : v.poros === 'lumas' ? 'Poros dilumasi' : 'Poros tanpa pelumas'],
      muatan: [B.X, B.alas + 0.7, B.z, `Muatan ${v.muatan} kg`], lintas: [2.6, 0, 1.2, LINTAS_TROLI[v.lintas].nama]
    };
  }
};

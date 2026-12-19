// Proxy AI Tutor → Google Gemini. Kunci sekolah disimpan di env GEMINI_API_KEY (Vercel / .env lokal).
// Bila murid tergabung di kelas yang gurunya memasang kunci Gemini sendiri, kunci guru itu dipakai lebih dulu
// (kuota terbagi per guru); bila gagal/kuota habis, otomatis kembali ke kunci sekolah.
// Rantai cadangan model: bila satu model sibuk (503), kuota habis (429), atau sudah ditutup (404),
// otomatis mencoba model berikutnya.
// Diuji 26 Okt 2026: 3.6/3.5 Flash stabil ± 1,2 dtk; 3.7/3.8 Flash sering sibuk (503/timeout) → hanya bila dipilih.
// Diuji 20 Nov 2026: Gemini 4 Hydrogen bisa dengan kunci gratis (kadang padat/503 → otomatis diistirahatkan 2 menit);
// Gemini 4 Argon/Carbon/Neon & Omni 1.1/1.2 Flash hanya untuk kunci berbayar (kunci gratis langsung 429) → hanya bila dipilih.
// Dicek 19 Des 2026 dengan dokumentasi resmi Google: gemini-4-argon dipensiunkan (dialihkan ke Carbon sejak 15 Des 2026);
// gemini-2.5-flash deprecated (dibelokkan ke 3.5-flash-lite); gemini-3.5-flash, 3.7-flash & omni-1.1-flash tidak lagi terdaftar;
// gemini-helium ditambahkan — gratis di semua paket menurut halaman paket Google, belum diuji panggilan nyata.
const MODEL_DAFTAR = ['gemini-3.6-flash', 'gemini-4-hydrogen', 'gemini-helium', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
const MODEL_IZIN = [...MODEL_DAFTAR, 'gemini-3.8-flash', 'gemini-4-carbon', 'gemini-4-neon'];
const BATAS_TOTAL_MS = 45000; // hentikan rantai cadangan setelah ± 45 detik
const COBA_LAGI = [404, 429, 500, 503];

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wddfpmsurcftapbczise.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_kbPqKDodER85J6w3qls1UQ_iitjQFlm';
const simpanKunci = new Map(); // kode kelas → { kunci, waktu } (cache 5 menit per instance server)

async function kunciGuru(kode) {
  const rahasia = process.env.NALAR_RAHASIA;
  kode = String(kode || '').trim().toUpperCase();
  if (!rahasia || !/^[A-Z0-9]{6}$/.test(kode)) return null;
  const c = simpanKunci.get(kode);
  if (c && Date.now() - c.waktu < 5 * 60 * 1000) return c.kunci;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/nalar_kunci_kelas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      body: JSON.stringify({ p_kode: kode, p_rahasia: rahasia }),
      signal: AbortSignal.timeout(5000)
    });
    const kunci = r.ok ? await r.json() : null;
    simpanKunci.set(kode, { kunci: typeof kunci === 'string' && kunci ? kunci : null, waktu: Date.now() });
    return simpanKunci.get(kode).kunci;
  } catch (e) { return null; } // gagal mengambil kunci guru → pakai kunci sekolah
}

function badanGemini(model, { sistem, riwayat, json }, pakaiThinking) {
  const gen = { temperature: json ? 0.3 : 0.7, maxOutputTokens: json ? 2000 : 1000 };
  if (json) gen.responseMimeType = 'application/json';
  // Model "lite" menolak thinkingBudget 0; model lain dimatikan "berpikir"-nya agar cepat & tidak memakan token.
  if (pakaiThinking && !/lite/.test(model)) gen.thinkingConfig = { thinkingBudget: 0 };
  return {
    systemInstruction: { parts: [{ text: sistem }] },
    contents: riwayat.map(r => ({ role: r.peran === 'model' ? 'model' : 'user', parts: [{ text: r.teks }] })),
    generationConfig: gen,
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_LOW_AND_ABOVE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_LOW_AND_ABOVE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' }
    ]
  };
}

// Batas tunggu satu permintaan: 15 dtk (saat server Gemini padat, model lite pun bisa 5–9 dtk).
// `batal` = sinyal dari luar (model lain dalam "lindung nilai" sudah menang).
async function mintaGemini(kunci, model, permintaan, pakaiThinking, batal) {
  const ctl = new AbortController();
  const waktu = setTimeout(() => ctl.abort(new Error('waktu habis')), 15000);
  const henti = () => ctl.abort(new Error('dibatalkan'));
  if (batal) { if (batal.aborted) henti(); else batal.addEventListener('abort', henti, { once: true }); }
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': kunci },
      body: JSON.stringify(badanGemini(model, permintaan, pakaiThinking)),
      signal: ctl.signal
    });
    const d = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, d };
  } finally {
    clearTimeout(waktu);
    if (batal) batal.removeEventListener('abort', henti);
  }
}

// Model yang kuotanya habis (429) atau terlalu lambat diistirahatkan sementara per kunci, agar pertanyaan
// berikutnya tidak menunggu model yang sama lagi (cache per instance server).
const istirahat = new Map(); // "kunci-akhir/model" → sampai kapan dilewati
const kunciIstirahat = (kunci, model) => `${kunci.slice(-6)}/${model}`;

// Satu percobaan ke satu model. Hasil: { teks, model } | { blokir } | { fatal } | { gagal }
async function cobaSatu(kunci, model, permintaan, galat, label, batal) {
  try {
    let h = await mintaGemini(kunci, model, permintaan, true, batal);
    if (h.status === 429) istirahat.set(kunciIstirahat(kunci, model), Date.now() + 15 * 60 * 1000);
    if (h.status === 503) istirahat.set(kunciIstirahat(kunci, model), Date.now() + 2 * 60 * 1000);
    // Pengaturan "thinking" ditolak model tertentu → ulangi sekali tanpa pengaturan itu.
    if (h.status === 400 && !/API key/i.test((h.d.error && h.d.error.message) || '')) h = await mintaGemini(kunci, model, permintaan, false, batal);
    if (h.ok) {
      const c = h.d.candidates && h.d.candidates[0];
      const teks = c && c.content && c.content.parts ? c.content.parts.map(p => p.text || '').join('') : '';
      if (teks) return { teks, model };
      if (c && c.finishReason === 'SAFETY') return { blokir: true };
      galat.push(`${label}/${model}: balasan kosong`);
      return { gagal: true };
    }
    galat.push(`${label}/${model}: ${h.status}`);
    // kunci tidak valid / ditolak → tidak ada gunanya mencoba model lain dengan kunci ini
    if (!COBA_LAGI.includes(h.status)) return { fatal: (h.d.error && h.d.error.message) || `status ${h.status}` };
    return { gagal: true };
  } catch (e) {
    if (batal && batal.aborted) return { gagal: true }; // kalah balapan, bukan karena modelnya lambat
    galat.push(`${label}/${model}: ${e.message}`);
    // terlalu lambat (waktu habis) → istirahatkan 5 menit
    istirahat.set(kunciIstirahat(kunci, model), Date.now() + 5 * 60 * 1000);
    return { gagal: true };
  }
}

// "Lindung nilai bertahap": model pertama dicoba; bila 3 dtk belum menjawab, model berikutnya ikut dicoba
// (maks. 3 berjalan bersamaan); model yang gagal langsung diganti model berikutnya. Jawaban pertama yang
// berhasil dipakai, sisanya dibatalkan. Cepat saat server normal, tetap berhasil saat server Gemini padat.
function lindungNilai(kunci, urut, permintaan, galat, label, mulai, jeda, maks) {
  return new Promise(selesai => {
    let idx = 0, aktif = 0, beres = false;
    const ctl = [], gagal = [];
    const akhiri = h => { if (beres) return; beres = true; clearInterval(t); ctl.forEach(c => c.abort()); selesai(h); };
    const mulaiSatu = () => {
      if (beres || idx >= urut.length || aktif >= maks) return false;
      const c = new AbortController(); ctl.push(c); aktif++;
      cobaSatu(kunci, urut[idx++], permintaan, galat, label, c.signal).then(h => {
        aktif--;
        if (beres) return;
        if (h.teks || h.blokir || h.fatal) return akhiri(h);
        gagal.push(h);
        if (!mulaiSatu() && aktif === 0) akhiri({ gagal: true });
      });
      return true;
    };
    mulaiSatu();
    const t = setInterval(() => {
      if (Date.now() - mulai > BATAS_TOTAL_MS) { galat.push('batas waktu total'); return akhiri({ gagal: true }); }
      mulaiSatu();
    }, jeda);
  });
}

// Jalankan rantai model dengan satu kunci. Hasil: { teks, model } | { galat, fatal, blokir }
// Chat: lindung nilai (model tambahan tiap 3 dtk). Penilaian/rencana (JSON): tiap 6 dtk, maks. 2 bersamaan.
async function cobaRantai(kunci, daftar, permintaan, mulai, galat, label) {
  // model yang sedang istirahat dipindah ke belakang (tetap dicoba bila semua lainnya gagal)
  const sekarang = Date.now();
  const urut = [...daftar.filter(m => (istirahat.get(kunciIstirahat(kunci, m)) || 0) < sekarang), ...daftar.filter(m => (istirahat.get(kunciIstirahat(kunci, m)) || 0) >= sekarang)];
  const h = permintaan.json
    ? await lindungNilai(kunci, urut, permintaan, galat, label, mulai, 6000, 2)
    : await lindungNilai(kunci, urut, permintaan, galat, label, mulai, 3000, 3);
  if (h.teks) return h;
  if (h.blokir) return { blokir: true };
  if (h.fatal) return { galat: true, fatal: h.fatal };
  return { galat: true };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST' });
  const kunciSekolah = (process.env.GEMINI_API_KEY || '').replace(/^﻿/, '').trim();

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b.sistem !== 'string' || !Array.isArray(b.riwayat) || !b.riwayat.length) {
    return res.status(400).json({ error: 'Permintaan tidak valid.' });
  }
  const permintaan = {
    sistem: b.sistem.slice(0, 16000),
    riwayat: b.riwayat.slice(-16).map(r => ({ peran: r.peran === 'model' ? 'model' : 'user', teks: String(r.teks || '').slice(0, 4000) })),
    json: !!b.json
  };
  const pilihan = MODEL_IZIN.includes(b.model) ? b.model : MODEL_DAFTAR[0];
  const daftar = [pilihan, ...MODEL_DAFTAR.filter(m => m !== pilihan)];

  const kunciKelas = await kunciGuru(b.kode);
  const urutan = [];
  if (kunciKelas) urutan.push(['guru', kunciKelas]);
  if (kunciSekolah) urutan.push(['sekolah', kunciSekolah]);
  if (!urutan.length) return res.status(500).json({ error: 'GEMINI_API_KEY belum diatur di server.' });

  const galat = [], mulai = Date.now();
  let fatal = null;
  for (const [label, kunci] of urutan) {
    const h = await cobaRantai(kunci, daftar, permintaan, mulai, galat, label);
    if (h.teks) return res.status(200).json({ teks: h.teks, model: h.model, kunci: label });
    if (h.blokir) return res.status(502).json({ error: 'Pesan diblokir filter keamanan.' });
    if (h.fatal && label === 'sekolah') fatal = h.fatal;
    if (Date.now() - mulai > BATAS_TOTAL_MS) break;
  }
  if (fatal) return res.status(502).json({ error: fatal });
  return res.status(503).json({ error: `Semua model AI sedang sibuk atau kuota habis. Coba lagi sebentar. (${galat.join('; ')})` });
};

// dipakai juga oleh api/suara.js (kunci Gemini guru kelas untuk suara Leda)
module.exports.kunciGuru = kunciGuru;

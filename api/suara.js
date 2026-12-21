// Suara Kak Nala → Gemini TTS, suara perempuan "Leda" (sama dengan video tutorial NalarSTEM).
// Kuota TTS Gemini gratis sangat kecil (± 10 permintaan/hari per model per project), jadi:
// - beberapa model TTS dicoba bergantian, kunci guru kelas (bila ada) lalu kunci sekolah;
// - hasil disimpan sementara di memori instance (jawaban yang sama diputar ulang tanpa kuota);
// - bila semua gagal, balas 503 → peramban memakai suara perempuan bawaan HP.
// Masukan: { teks, kode? }  Keluaran: { audio: <WAV base64>, model } | { error }
const { kunciGuru } = require('./tutor.js');

// urut dari yang tercepat (diukur 19 Nov 2026: 3.1/3.8 ± 4 dtk untuk 4 dtk audio; 2.5 ± 9,5 dtk)
// Dicek 19 Des 2026: 3.8 Flash TTS & 3.8 Flash-Lite TTS kini model yang didukung dan sama cepatnya, jadi didahulukan.
// gemini-3.1-flash-tts-preview & gemini-2.5-flash-preview-tts dijadwalkan ditutup 30 Jan 2027 (pengganti resmi: 3.8 Flash TTS
// atau 3.8 Flash-Lite TTS) — tetap ditaruh di belakang sampai tanggal itu karena menambah jatah kuota gratis yang kecil.
const MODEL_TTS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];
const SUARA = 'Leda';
const simpanan = new Map(); // teks → { audio, model, waktu }
const habis = new Map();    // "label/model" → waktu kuota habis (dilewati 30 menit)

function wav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// Bersihkan audio TTS: di setiap tanda baca, Gemini menyisipkan suara NAPAS/desis (± −38…−60 dBFS,
// berbunyi seperti derau) yang terdengar "kresek" di speaker HP.
// Gerbang derau per bingkai 10 ms, membedakan ucapan dari napas memakai energi + zero-crossing rate:
// - ucapan  : bingkai keras (≥ −32 dBFS), atau sedang (≥ −42 dBFS) yang tidak berdesis (ZCR < 0,06),
//             atau sedang yang menempel ≤ 20 ms pada bingkai keras (konsonan s/h di ujung kata);
// - selainnya (napas, desis, derau jeda) dibuat senyap dengan transisi halus.
// Ucapan dijaga 30 ms sebelum & 40 ms sesudahnya. Ujung potongan diberi fade 12 ms (tanpa letupan).
function bersihkanAudio(pcm, rate) {
  const n = pcm.length >> 1, F = Math.round(rate / 100), nb = Math.ceil(n / F);
  const db = new Float32Array(nb), zcr = new Float32Array(nb);
  for (let k = 0; k < nb; k++) {
    let s = 0, z = 0, c = 0, lalu = 0;
    for (let i = k * F; i < Math.min(n, (k + 1) * F); i++) {
      const v = pcm.readInt16LE(i * 2); s += v * v;
      if (c && (v >= 0) !== (lalu >= 0)) z++;
      lalu = v; c++;
    }
    db[k] = 20 * Math.log10(Math.sqrt(s / Math.max(c, 1)) / 32768 + 1e-9);
    zcr[k] = z / Math.max(c, 1);
  }
  const kuat = k => k >= 0 && k < nb && db[k] >= -32;
  const bicara = new Uint8Array(nb);
  for (let k = 0; k < nb; k++) {
    bicara[k] = kuat(k) || (db[k] >= -42 && (zcr[k] < 0.06 || kuat(k - 1) || kuat(k - 2) || kuat(k + 1) || kuat(k + 2))) ? 1 : 0;
  }
  const buka = new Float32Array(nb);
  for (let k = 0; k < nb; k++) if (bicara[k]) for (let j = Math.max(0, k - 3); j <= Math.min(nb - 1, k + 4); j++) buka[j] = 1;
  const keluar = Buffer.alloc(pcm.length);
  let g = buka[0];
  const langkah = 1 / F;                       // perubahan penguatan maksimal per sampel (± 10 ms penuh)
  const fade = Math.round(rate * 0.012);
  for (let i = 0; i < n; i++) {
    const tujuan = buka[Math.floor(i / F)];
    g += Math.max(-langkah, Math.min(langkah, tujuan - g));
    let v = pcm.readInt16LE(i * 2) * g;
    if (i < fade) v *= i / fade;
    if (i > n - fade) v *= (n - i) / fade;
    keluar.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v))), i * 2);
  }
  return keluar;
}

async function ttsSekali(kunci, model, teks) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': kunci },
    // teks polos (tanpa instruksi gaya): model 3.8 ikut membacakan instruksi bila ditulis di teks
    body: JSON.stringify({ contents: [{ parts: [{ text: teks }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: SUARA } } } } }),
    signal: AbortSignal.timeout(20000)
  });
  const d = await r.json().catch(() => ({}));
  const data = d.candidates && d.candidates[0] && d.candidates[0].content && (d.candidates[0].content.parts || []).find(p => p.inlineData);
  if (!r.ok || !data) return { status: r.status };
  const pcm = Buffer.from(data.inlineData.data, 'base64');
  const rate = +((data.inlineData.mimeType || '').match(/rate=(\d+)/) || [, 24000])[1];
  // durasi wajar: ± 0,04–0,12 dtk per huruf (lebih panjang = model membacakan hal lain)
  const dtk = pcm.length / 2 / rate;
  if (dtk > teks.length * 0.12 + 3) return { status: 422 };
  return { audio: wav(bersihkanAudio(pcm, rate), rate).toString('base64') };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  const teks = b && typeof b.teks === 'string' ? b.teks.replace(/\s+/g, ' ').trim().slice(0, 1200) : '';
  if (teks.length < 2) return res.status(400).json({ error: 'Teks kosong.' });

  const lama = simpanan.get(teks);
  if (lama) return res.status(200).json({ audio: lama.audio, model: lama.model, simpanan: true });

  const urutan = [];
  const kunciKelas = await kunciGuru(b.kode);
  if (kunciKelas) urutan.push(['guru', kunciKelas]);
  const kunciSekolah = (process.env.GEMINI_API_KEY || '').replace(/^﻿/, '').trim();
  if (kunciSekolah) urutan.push(['sekolah', kunciSekolah]);
  if (!urutan.length) return res.status(503).json({ error: 'Kunci Gemini belum diatur.' });

  const mulai = Date.now();
  for (const [label, kunci] of urutan) {
    for (const model of MODEL_TTS) {
      const k = `${label}/${model}`;
      if (Date.now() - (habis.get(k) || 0) < 30 * 60 * 1000) continue;
      if (Date.now() - mulai > 40000) break;
      try {
        const h = await ttsSekali(kunci, model, teks);
        if (h.audio) {
          simpanan.set(teks, { audio: h.audio, model, waktu: Date.now() });
          if (simpanan.size > 200) simpanan.delete(simpanan.keys().next().value);
          return res.status(200).json({ audio: h.audio, model });
        }
        if (h.status === 429 || h.status === 404 || h.status === 403) habis.set(k, Date.now());
      } catch (e) { /* waktu habis → coba model berikutnya */ }
    }
  }
  return res.status(503).json({ error: 'Suara Leda sedang tidak tersedia (kuota habis).' });
};

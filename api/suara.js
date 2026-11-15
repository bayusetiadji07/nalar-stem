// Suara Kak Nala → Gemini TTS, suara perempuan "Leda" (sama dengan video tutorial NalarSTEM).
// Kuota TTS Gemini gratis sangat kecil (± 10 permintaan/hari per model per project), jadi:
// - beberapa model TTS dicoba bergantian, kunci guru kelas (bila ada) lalu kunci sekolah;
// - hasil disimpan sementara di memori instance (jawaban yang sama diputar ulang tanpa kuota);
// - bila semua gagal, balas 503 → peramban memakai suara perempuan bawaan HP.
// Masukan: { teks, kode? }  Keluaran: { audio: <WAV base64>, model } | { error }
const { kunciGuru } = require('./tutor.js');

const MODEL_TTS = ['gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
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
  return { audio: wav(pcm, rate).toString('base64') };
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

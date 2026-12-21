// Ucapan murid → teks lewat Gemini (cadangan bila pengenal suara bawaan peramban tidak ada/gagal,
// mis. di Edge, Brave, Opera, Firefox). Masukan: { audio: base64, mime, kode? }  Keluaran: { teks } | { error }
const { kunciGuru } = require('./tutor.js');

// Model khusus transkripsi didahulukan; keduanya cocok dengan penjaga /lite|transcribe/ di bawah (tanpa pengaturan thinking).
// gemini-3.5-transcribe diuji 20 Nov 2026: ± 2 dtk, lebih akurat.
// Dicek 19 Des 2026: gemini-transcribe-1 (rilis 10 Des 2026) adalah pengganti resmi yang disarankan Google untuk
// gemini-3.5-transcribe — gratis 30 permintaan/menit, 300/hari; belum diuji di sini, jadi 3.5 tetap dipakai sebagai cadangan.
// gemini-3.5-flash & gemini-2.5-flash dibuang: tidak lagi terdaftar / sudah deprecated.
const MODEL = ['gemini-transcribe-1', 'gemini-3.5-transcribe', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];
const PERINTAH = 'Transkripsikan ucapan berbahasa Indonesia dalam audio ini persis seperti yang diucapkan, dengan ejaan dan tanda baca yang wajar. Tulis HANYA teks transkripsinya, tanpa komentar atau tanda kutip. Bila tidak ada ucapan yang jelas, tulis persis: (kosong)';

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  const audio = b && typeof b.audio === 'string' ? b.audio : '';
  const mime = b && /^audio\/[a-z0-9.+-]+(;.*)?$/i.test(b.mime || '') ? String(b.mime).split(';')[0] : 'audio/webm';
  if (audio.length < 100 || audio.length > 2500000) return res.status(400).json({ error: 'Rekaman tidak valid (terlalu pendek atau terlalu panjang).' });

  const urutan = [];
  const kunciKelas = await kunciGuru(b.kode);
  if (kunciKelas) urutan.push(kunciKelas);
  const kunciSekolah = (process.env.GEMINI_API_KEY || '').replace(/^﻿/, '').trim();
  if (kunciSekolah) urutan.push(kunciSekolah);
  if (!urutan.length) return res.status(503).json({ error: 'Kunci Gemini belum diatur.' });

  const mulai = Date.now();
  for (const kunci of urutan) {
    for (const model of MODEL) {
      if (Date.now() - mulai > 30000) break;
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': kunci },
          body: JSON.stringify({
            contents: [{ parts: [{ inlineData: { mimeType: mime, data: audio } }, { text: PERINTAH }] }],
            generationConfig: { temperature: 0, maxOutputTokens: 400, ...(/lite|transcribe/.test(model) ? {} : { thinkingConfig: { thinkingBudget: 0 } }) }
          }),
          signal: AbortSignal.timeout(15000)
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok) {
          const c = d.candidates && d.candidates[0];
          const teks = c && c.content && c.content.parts ? c.content.parts.map(p => p.text || '').join('').trim() : '';
          if (teks) return res.status(200).json({ teks: /^\(kosong\)$/i.test(teks) ? '' : teks.replace(/^["“]|["”]$/g, '').slice(0, 800), model });
        } else if (r.status === 400 && /API key/i.test((d.error && d.error.message) || '')) break; // kunci ditolak → kunci berikutnya
      } catch (e) { /* waktu habis → model berikutnya */ }
    }
  }
  return res.status(503).json({ error: 'Pengubah suara ke teks sedang sibuk. Coba lagi atau ketik pertanyaanmu.' });
};

/* =========================================================
   NalarSTEM — Mode dialog suara Kak Nala
   Memakai fitur suara bawaan peramban (Web Speech API), tanpa kuota AI tambahan:
   - 🎤 bicara → diubah menjadi teks (SpeechRecognition, bahasa Indonesia) lalu dikirim
   - 🔊 Mode suara: jawaban Kak Nala dibacakan (speechSynthesis); bila pertanyaan tadi
     diucapkan, setelah selesai membaca Kak Nala otomatis mendengarkan lagi (dialog).
   Catatan privasi: pengenal suara Chrome memproses rekaman di server Google.
   ========================================================= */
const SUARA_SIMPAN = 'nalarstem-suara';
const Pengenal = window.SpeechRecognition || window.webkitSpeechRecognition;
const bisaDengar = () => !!Pengenal && location.protocol !== 'file:';
const bisaBicara = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
// jawaban bisa dibacakan: lewat suara Leda di server (butuh situs online) atau suara bawaan perangkat
const bisaSuara = () => location.protocol !== 'file:' || bisaBicara();

let modeSuara = false, pengenal = null, mendengar = false, dariSuara = false, suaraId = null;
try { modeSuara = localStorage.getItem(SUARA_SIMPAN) === '1'; } catch (e) { /* abaikan */ }
// jenis suara (Pengaturan AI): 'leda' = Gemini TTS alami (ada jeda), 'perangkat' = suara bawaan HP (instan)
let jenisSuara = 'leda';
try { jenisSuara = localStorage.getItem('nalarstem-suara-jenis') === 'perangkat' ? 'perangkat' : 'leda'; } catch (e) { /* abaikan */ }
function aturJenisSuara(j) {
  jenisSuara = j === 'perangkat' ? 'perangkat' : 'leda';
  try { localStorage.setItem('nalarstem-suara-jenis', jenisSuara); } catch (e) { /* abaikan */ }
}
// Tautan demo (mis. disematkan di slide presentasi): ?suara=perangkat|leda → Mode suara langsung aktif
// dengan jenis suara itu (penyimpanan iframe terpisah dari tab biasa, jadi diatur lewat alamat).
try {
  const q = new URLSearchParams(location.search).get('suara');
  if (q === 'perangkat' || q === 'leda') { aturJenisSuara(q); modeSuara = true; localStorage.setItem(SUARA_SIMPAN, '1'); }
} catch (e) { /* abaikan */ }

// pilih suara berbahasa Indonesia (utamakan suara perempuan / Google)
function pilihSuara() {
  if (suaraId) return suaraId;
  const semua = bisaBicara() ? speechSynthesis.getVoices() : [];
  const id = semua.filter(v => /^id|^in[-_]/i.test(v.lang));
  suaraId = id.find(v => /gadis|female|perempuan|wanita|damayanti/i.test(v.name)) || id.find(v => /google/i.test(v.name)) || id[0] || null;
  return suaraId;
}
if (bisaBicara()) speechSynthesis.onvoiceschanged = () => { suaraId = null; pilihSuara(); };

// teks Kak Nala → kalimat yang enak dibacakan (tanpa markdown, emoji, dan simbol)
function teksUntukDibaca(t) {
  return String(t || '')
    .replace(/\*\*|__|`|#+\s/g, '')
    .replace(/^\s*[-•]\s*/gm, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/CO₂/g, 'C O dua').replace(/H₂O/g, 'H dua O').replace(/₂/g, ' dua').replace(/₃/g, ' tiga')
    .replace(/→/g, ', lalu ').replace(/×/g, ' kali ').replace(/≤/g, ' paling banyak ').replace(/≥/g, ' paling sedikit ')
    .replace(/\s+/g, ' ').trim();
}

let ledaIstirahat = 0, nomorBaca = 0;
// HP (Chrome/Safari) hanya mengizinkan audio diputar dekat dengan ketukan pengguna, padahal suara Leda
// butuh beberapa detik untuk dibuat. Karena itu SATU pemutar dibuka kuncinya saat murid mengetuk di
// jendela Kak Nala (memutar sunyi sesaat), lalu pemutar yang sama dipakai untuk suara Leda.
const pemutar = new Audio();
pemutar.preload = 'auto';
let pemutarTerbuka = false;
const audioTersimpan = new Map(); // teks → data URL (putar ulang tanpa menunggu server)
function wavSunyi() {
  const n = 2400, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), tulis = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0));
  tulis(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); tulis(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 24000, true); v.setUint32(28, 48000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tulis(36, 'data'); v.setUint32(40, n * 2, true);
  let s = ''; b.forEach(x => { s += String.fromCharCode(x); });
  return 'data:audio/wav;base64,' + btoa(s);
}
const SUNYI = wavSunyi();
function bukaKunciAudio() {
  if (pemutarTerbuka) return;
  try {
    pemutar.src = SUNYI;
    const p = pemutar.play();
    if (p && p.then) p.then(() => { pemutarTerbuka = true; }).catch(() => { /* coba lagi pada ketukan berikutnya */ });
  } catch (e) { /* abaikan */ }
  // suara bawaan HP juga perlu "dibangunkan" lewat ketukan
  try { if (bisaBicara()) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) { /* abaikan */ }
}

function hentikanBicara() {
  nomorBaca++;
  try { pemutar.pause(); } catch (e) { /* abaikan */ }
  if (bisaBicara()) speechSynthesis.cancel();
  tandaiBicara(false);
}

async function putarLeda(url, selesai) {
  pemutar.onended = () => { pemutar.onended = null; selesai(); };
  pemutar.onplay = () => tandaiBicara(true);
  pemutar.src = url;
  await pemutar.play();  // gagal (NotAllowedError) bila belum pernah dibuka lewat ketukan
}

// Ambil suara Leda untuk satu potong teks → data URL, atau null (kuota habis/offline/gagal).
function ambilLeda(teks) {
  if (audioTersimpan.has(teks)) return Promise.resolve(audioTersimpan.get(teks));
  const boleh = navigator.onLine && location.protocol !== 'file:' && bacaAI().sumber !== 'lokal' && Date.now() > ledaIstirahat;
  if (!boleh) return Promise.resolve(null);
  return fetch('api/suara', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ teks, kode: (S.profil && S.profil.kodeKelas) || '' }) })
    .then(async r => {
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.audio) {
        const url = 'data:audio/wav;base64,' + d.audio;
        audioTersimpan.set(teks, url);
        if (audioTersimpan.size > 40) audioTersimpan.delete(audioTersimpan.keys().next().value);
        return url;
      }
      if (r.status === 503) ledaIstirahat = Date.now() + 10 * 60 * 1000; // kuota habis → istirahat 10 menit
      return null;
    })
    .catch(() => { ledaIstirahat = Date.now() + 2 * 60 * 1000; return null; });
}

// Potong jawaban menjadi ≤ 3 potongan yang makin panjang: (1) frasa pembuka sampai koma/titik pertama
// (sangat pendek → suara siap ± 2 dtk), (2) kalimat berikutnya, (3) sisanya. Semua dibuat BERSAMAAN;
// waktu buat suara ± sama dengan panjang audionya, jadi potongan berikut biasanya siap saat yang
// sebelumnya selesai diputar → Kak Nala cepat mulai bicara dan menyambung tanpa jeda.
// Pembuatan suara butuh ± 3,5 dtk ongkos tetap + ± sepanjang audionya. Agar tidak ada jeda di tengah,
// panjang tiap potongan dibatasi ≤ (panjang potongan pertama + total potongan sebelumnya); potongan
// pertama ≥ 25 huruf. Maks. 4 potongan (hemat kuota), sisa digabung ke potongan terakhir.
function potongJawaban(kalimat) {
  const unit = kalimat.match(/[^,.!?;:]+[,.!?;:]*\s*/g) || [kalimat];
  const hasil = [];
  let p = '';
  while (unit.length && (p.trim().length < 25 || !p)) p += unit.shift();
  hasil.push(p.trim());
  while (unit.length) {
    if (hasil.length === 3) { hasil.push(unit.join('').trim()); break; }
    const batas = hasil[0].length + hasil.reduce((a, x) => a + x.length, 0);
    let q = unit.shift();
    while (unit.length && (q + unit[0]).trim().length <= batas) q += unit.shift();
    hasil.push(q.trim());
  }
  return hasil.filter(Boolean);
}

// Suara utama: Gemini TTS "Leda" (perempuan, sama dengan video tutorial) lewat /api/suara.
// Bila kuota habis/offline/lambat → suara perempuan bawaan HP (speechSynthesis).
async function bacakan(teks, lanjutDengar) {
  hentikanBicara();
  const no = nomorBaca, kalimat = teksUntukDibaca(teks);
  const selesai = () => {
    tandaiBicara(false);
    if (no !== nomorBaca) return;
    // dialog: lanjut mendengarkan bila laci masih terbuka dan murid tadi bicara lewat suara
    if (lanjutDengar && modeSuara && document.body.classList.contains('tutor-buka')) setTimeout(() => mulaiDengar(true), 350);
  };
  // pilihan "Suara perangkat" → langsung bicara tanpa menunggu server
  if (jenisSuara === 'perangkat' && bisaBicara()) { bacakanPeramban(kalimat, selesai); return; }
  // jawaban yang pernah diputar utuh → langsung; selain itu dipotong dan semua potongan dibuat bersamaan
  const potongan = audioTersimpan.has(kalimat) ? [kalimat] : potongJawaban(kalimat);
  tandaiBicara(true, 'menyiapkan');
  const janji = potongan.map(p => ambilLeda(p));
  const urlPertama = await janji[0];
  if (no !== nomorBaca) return;
  if (!urlPertama) { bacakanPeramban(kalimat, selesai); return; }
  // putar potongan ke-i, lalu sambung ke berikutnya (yang gagal → suara HP untuk sisa kalimat)
  const putar = async (i, url) => {
    if (no !== nomorBaca) return;
    const lanjut = async () => {
      if (no !== nomorBaca) return;
      if (i + 1 >= potongan.length) return selesai();
      tandaiBicara(true, 'menyiapkan');
      const berikut = await janji[i + 1];
      if (no !== nomorBaca) return;
      if (!berikut) return bacakanPeramban(potongan.slice(i + 1).join(' '), selesai);
      putar(i + 1, berikut);
    };
    try { await putarLeda(url, lanjut); }
    catch (e) {
      if (no !== nomorBaca) return;
      tandaiBicara(false);
      // HP menolak memutar tanpa ketukan: suara sudah siap, cukup ketuk 🔊 pada jawaban
      if (e && e.name === 'NotAllowedError') { toast('Suara Kak Nala siap. Ketuk 🔊 di jawabannya untuk mendengarkan.'); return; }
      bacakanPeramban(potongan.slice(i).join(' '), selesai);
    }
  };
  putar(0, urlPertama);
}

function bacakanPeramban(kalimat, selesai) {
  if (!bisaBicara()) { tandaiBicara(false); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(kalimat);
  const v = pilihSuara();
  if (v) u.voice = v;
  u.lang = v ? v.lang : 'id-ID';
  u.rate = 1; u.pitch = 1.05;
  u.onstart = () => tandaiBicara(true);
  u.onend = selesai;
  u.onerror = () => tandaiBicara(false);
  speechSynthesis.speak(u);
}

function tandaiBicara(aktif, keadaan) {
  const b = $('#bModeSuara');
  if (b) { b.classList.toggle('bicara', !!aktif); b.classList.toggle('menyiapkan', keadaan === 'menyiapkan'); }
  const sub = $('#tutorSub');
  if (sub) sub.classList.toggle('sv-siap', keadaan === 'menyiapkan');
}

// Pengenal bawaan (Web Speech) hanya andal di Google Chrome & Safari. Peramban lain (Edge, Brave, Opera,
// Firefox) atau bila pengenal bawaan gagal → MODE REKAM: suara direkam lalu diubah jadi teks oleh Gemini (/api/dengar).
const bisaRekam = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) && location.protocol !== 'file:';
function pengenalAndal() {
  if (!Pengenal) return false;
  const merek = ((navigator.userAgentData && navigator.userAgentData.brands) || []).map(b => b.brand).join(' ');
  if (navigator.brave || /Edg\/|OPR\/|Opera|SamsungBrowser|YaBrowser|UCBrowser/i.test(navigator.userAgent)) return false;
  return /Google Chrome/.test(merek) || /Safari/.test(navigator.userAgent) || !merek;
}
let pakaiRekam = false;
try { pakaiRekam = sessionStorage.getItem('nalarstem-rekam') === '1'; } catch (e) { /* abaikan */ }
function beralihKeRekam(otomatis) {
  pakaiRekam = true;
  try { sessionStorage.setItem('nalarstem-rekam', '1'); } catch (e) { /* abaikan */ }
  if (bisaRekam()) { toast('Pengenal suara bawaan tidak tersedia, beralih ke mode rekam.'); mulaiRekam(otomatis); }
  else toast('Peramban ini belum mendukung input suara. Coba pakai Google Chrome.', 'peringatan');
}

function mulaiDengar(otomatis) {
  if (document.body.classList.contains('mode-tes')) return;
  if (mendengar) { if (perekam && perekam.state === 'recording') perekam.stop(); else if (pengenal) pengenal.stop(); return; }
  if (!navigator.onLine) { toast('Input suara butuh internet. Ketik pertanyaanmu dulu, ya.', 'peringatan'); return; }
  if (pakaiRekam || !pengenalAndal()) {
    if (bisaRekam()) return mulaiRekam(otomatis);
    if (!Pengenal) { toast('Peramban ini belum mendukung input suara. Coba pakai Google Chrome.', 'peringatan'); return; }
  }
  hentikanBicara();
  pengenal = new Pengenal();
  pengenal.lang = 'id-ID';
  pengenal.interimResults = true;
  pengenal.continuous = false;
  pengenal.maxAlternatives = 1;
  const kotak = $('#chatMasuk');
  let akhir = '';
  pengenal.onstart = () => { mendengar = true; tandaiDengar(true); kotak.placeholder = 'Kak Nala mendengarkan… bicaralah'; };
  pengenal.onresult = e => {
    let sementara = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) akhir += e.results[i][0].transcript; else sementara += e.results[i][0].transcript;
    }
    kotak.value = (akhir + ' ' + sementara).trim();
  };
  let gagal = '';
  pengenal.onerror = e => {
    gagal = e.error;
    if (e.error === 'not-allowed') toast('Izinkan akses mikrofon untuk NalarSTEM (ikon kunci/mikrofon di bilah alamat), lalu coba lagi.', 'peringatan');
    else if (e.error === 'audio-capture') toast('Mikrofon tidak terdeteksi. Periksa mikrofon laptop/HP-mu.', 'peringatan');
  };
  pengenal.onend = () => {
    mendengar = false; tandaiDengar(false);
    kotak.placeholder = 'Tulis pertanyaan atau pendapatmu…';
    // layanan pengenal bawaan tidak bisa dipakai di peramban ini → pakai mode rekam
    if (['network', 'service-not-allowed', 'language-not-supported'].includes(gagal)) { kotak.value = ''; return beralihKeRekam(otomatis); }
    const teks = kotak.value.trim();   // kirim juga hasil sementara bila peramban tidak sempat menandai "final"
    if (teks) { kotak.value = ''; dariSuara = true; kirimChat(teks, 1); }
    else if (!otomatis && gagal !== 'not-allowed' && gagal !== 'audio-capture') toast('Suara belum tertangkap. Ketuk 🎤, lalu langsung bicara dengan jelas.', 'peringatan');
  };
  try { pengenal.start(); } catch (e) { mendengar = false; tandaiDengar(false); beralihKeRekam(otomatis); }
}

/* ---------- Mode rekam: rekam → /api/dengar (Gemini) → teks ---------- */
let perekam = null, batalRekam = false;
async function mulaiRekam(otomatis) {
  const kotak = $('#chatMasuk');
  let aliran;
  try { aliran = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) {
    toast(e.name === 'NotFoundError' ? 'Mikrofon tidak terdeteksi. Periksa mikrofon laptop/HP-mu.' : 'Izinkan akses mikrofon untuk NalarSTEM (ikon kunci/mikrofon di bilah alamat), lalu coba lagi.', 'peringatan');
    return;
  }
  hentikanBicara();
  const jenis = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  perekam = new MediaRecorder(aliran, jenis ? { mimeType: jenis } : undefined);
  const potongan = [];
  perekam.ondataavailable = e => { if (e.data && e.data.size) potongan.push(e.data); };
  // deteksi diam: berhenti otomatis ±1 dtk setelah murid selesai bicara (maks 20 dtk)
  let adaSuara = false, sunyiSejak = 0, ctx = null, cek = null;
  const mulai = Date.now();
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser(); an.fftSize = 1024;
    ctx.createMediaStreamSource(aliran).connect(an);
    const buf = new Float32Array(an.fftSize);
    cek = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((a, x) => a + x * x, 0) / buf.length);
      const t = Date.now();
      if (rms > 0.02) { adaSuara = true; sunyiSejak = 0; } else if (adaSuara && !sunyiSejak) sunyiSejak = t;
      if ((adaSuara && sunyiSejak && t - sunyiSejak > 1000) || t - mulai > 20000 || (!adaSuara && t - mulai > 8000)) { if (perekam.state === 'recording') perekam.stop(); }
    }, 100);
  } catch (e) { adaSuara = true; setTimeout(() => { if (perekam && perekam.state === 'recording') perekam.stop(); }, 10000); }
  perekam.onstop = async () => {
    clearInterval(cek); if (ctx) ctx.close().catch(() => {});
    aliran.getTracks().forEach(t => t.stop());
    mendengar = false; tandaiDengar(false);
    if (batalRekam) { batalRekam = false; kotak.placeholder = 'Tulis pertanyaan atau pendapatmu…'; return; }
    if (!adaSuara || !potongan.length) { kotak.placeholder = 'Tulis pertanyaan atau pendapatmu…'; if (!otomatis) toast('Suara belum tertangkap. Ketuk 🎤, lalu langsung bicara dengan jelas.', 'peringatan'); return; }
    kotak.placeholder = '⏳ Mengubah suaramu menjadi tulisan…';
    try {
      const blob = new Blob(potongan, { type: perekam.mimeType || jenis || 'audio/webm' });
      const b64 = await new Promise((ok, gagal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = gagal; fr.readAsDataURL(blob); });
      const r = await fetch('api/dengar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(35000),
        body: JSON.stringify({ audio: b64, mime: blob.type, kode: (S.profil && S.profil.kodeKelas) || '' }) });
      const d = await r.json().catch(() => ({}));
      kotak.placeholder = 'Tulis pertanyaan atau pendapatmu…';
      if (!r.ok) { toast(d.error || 'Suara belum bisa diubah menjadi tulisan. Coba lagi atau ketik pertanyaanmu.', 'peringatan'); return; }
      const teks = (d.teks || '').trim();
      if (!teks) { toast('Ucapanmu kurang jelas. Coba lagi lebih dekat ke mikrofon.', 'peringatan'); return; }
      dariSuara = true; kirimChat(teks, 1);
    } catch (e) {
      kotak.placeholder = 'Tulis pertanyaan atau pendapatmu…';
      toast('Suara belum bisa dikirim. Periksa internet, lalu coba lagi.', 'peringatan');
    }
  };
  perekam.start(250);
  mendengar = true; tandaiDengar(true);
  kotak.placeholder = '🎙️ Merekam… bicaralah, lalu diam sejenak (atau ketuk ⏹)';
}

function tandaiDengar(aktif) {
  const b = $('#bMik');
  if (!b) return;
  b.classList.toggle('aktif', aktif);
  b.setAttribute('aria-label', aktif ? 'Berhenti mendengarkan' : 'Bicara dengan Kak Nala');
  b.textContent = aktif ? '⏹' : '🎤';
}

function aturModeSuara(nyala) {
  modeSuara = !!nyala;
  try { localStorage.setItem(SUARA_SIMPAN, modeSuara ? '1' : '0'); } catch (e) { /* abaikan */ }
  const b = $('#bModeSuara');
  if (b) {
    b.textContent = modeSuara ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', String(modeSuara));
    b.title = modeSuara ? 'Mode dialog suara: AKTIF (jawaban dibacakan)' : 'Mode dialog suara: nonaktif';
  }
  if (!modeSuara) { hentikanBicara(); if (mendengar && pengenal) pengenal.stop(); }
}

// dipanggil kirimChat setelah jawaban Kak Nala tampil
function setelahBalasNala(teks) {
  const lanjut = dariSuara;
  dariSuara = false;
  if (modeSuara) bacakan(teks, lanjut);
}

function pasangSuara() {
  const mik = $('#bMik'), mode = $('#bModeSuara');
  if (mik && (bisaDengar() || bisaRekam())) { mik.hidden = false; mik.onclick = () => mulaiDengar(false); }
  if (mode && bisaSuara()) {
    mode.hidden = false;
    mode.onclick = () => {
      aturModeSuara(!modeSuara);
      toast(modeSuara ? `Mode suara aktif: jawaban Kak Nala dibacakan.${bisaDengar() || bisaRekam() ? ' Ketuk 🎤 untuk bicara.' : ''}` : 'Mode suara dimatikan.');
    };
    aturModeSuara(modeSuara);
  }
  // buka kunci pemutar audio pada ketukan pertama di jendela Kak Nala (syarat pemutaran di HP)
  const laci = $('.laci-tutor'), fab = $('#fabTutor');
  ['pointerdown', 'touchend', 'click'].forEach(jenis => {
    if (laci) laci.addEventListener(jenis, bukaKunciAudio, true);
    if (fab) fab.addEventListener(jenis, bukaKunciAudio, true);
  });
  // putar ulang satu jawaban Kak Nala
  const isi = $('#chatIsi');
  if (isi) isi.addEventListener('click', e => {
    const b = e.target.closest('[data-bacakan]');
    if (!b) return;
    const r = (S.chat[kunciChat()] || [])[+b.dataset.bacakan];
    if (r) bacakan(r.teks, false);
  });
  // berhenti bicara/mendengar saat laci ditutup
  const tutup = () => { hentikanBicara(); if (perekam && perekam.state === 'recording') { batalRekam = true; perekam.stop(); } else if (mendengar && pengenal) pengenal.abort(); };
  ['#tutupTutor', '#latarTutor'].forEach(s => { const el = $(s); if (el) el.addEventListener('click', tutup); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') tutup(); });
}

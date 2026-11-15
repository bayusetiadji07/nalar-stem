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
  let url = audioTersimpan.get(kalimat) || null;
  const bolehLeda = navigator.onLine && location.protocol !== 'file:' && bacaAI().sumber !== 'lokal' && Date.now() > ledaIstirahat;
  if (!url && bolehLeda) {
    tandaiBicara(true, 'menyiapkan');
    try {
      const r = await fetch('api/suara', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(25000),
        body: JSON.stringify({ teks: kalimat, kode: (S.profil && S.profil.kodeKelas) || '' }) });
      const d = await r.json().catch(() => ({}));
      if (no !== nomorBaca) return;               // sudah dihentikan/diganti saat menunggu
      if (r.ok && d.audio) {
        url = 'data:audio/wav;base64,' + d.audio;
        audioTersimpan.set(kalimat, url);
        if (audioTersimpan.size > 30) audioTersimpan.delete(audioTersimpan.keys().next().value);
      } else if (r.status === 503) ledaIstirahat = Date.now() + 10 * 60 * 1000; // kuota habis → istirahat 10 menit
    } catch (e) {
      if (no !== nomorBaca) return;
      ledaIstirahat = Date.now() + 2 * 60 * 1000;
    }
  }
  if (url) {
    try { await putarLeda(url, selesai); return; }
    catch (e) {
      if (no !== nomorBaca) return;
      tandaiBicara(false);
      // HP menolak memutar tanpa ketukan: suara sudah siap, cukup ketuk 🔊 pada jawaban
      if (e && e.name === 'NotAllowedError') { toast('Suara Kak Nala siap. Ketuk 🔊 di jawabannya untuk mendengarkan.'); return; }
    }
  }
  bacakanPeramban(kalimat, selesai);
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

function mulaiDengar(otomatis) {
  if (!bisaDengar()) { toast('Perangkat ini belum mendukung input suara. Coba pakai Chrome di Android atau komputer.', 'peringatan'); return; }
  if (document.body.classList.contains('mode-tes')) return;
  if (mendengar) { pengenal && pengenal.stop(); return; }
  if (!navigator.onLine) { toast('Input suara butuh internet. Ketik pertanyaanmu dulu, ya.', 'peringatan'); return; }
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
  pengenal.onerror = e => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Izinkan akses mikrofon untuk NalarSTEM agar bisa bicara dengan Kak Nala.', 'peringatan');
    else if (e.error === 'network') toast('Pengenal suara butuh internet yang stabil.', 'peringatan');
    else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Suara belum tertangkap. Coba lagi lebih dekat ke mikrofon.', 'peringatan');
  };
  pengenal.onend = () => {
    mendengar = false; tandaiDengar(false);
    kotak.placeholder = 'Tulis pertanyaan atau pendapatmu…';
    const teks = kotak.value.trim();
    if (teks && akhir.trim()) { kotak.value = ''; dariSuara = true; kirimChat(teks, 1); }
    else if (!otomatis && !teks) toast('Tidak ada suara yang tertangkap.', 'peringatan');
  };
  try { pengenal.start(); } catch (e) { mendengar = false; tandaiDengar(false); }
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
  if (mik && bisaDengar()) { mik.hidden = false; mik.onclick = () => mulaiDengar(false); }
  if (mode && bisaSuara()) {
    mode.hidden = false;
    mode.onclick = () => {
      aturModeSuara(!modeSuara);
      toast(modeSuara ? `Mode suara aktif: jawaban Kak Nala dibacakan.${bisaDengar() ? ' Ketuk 🎤 untuk bicara.' : ''}` : 'Mode suara dimatikan.');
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
  const tutup = () => { hentikanBicara(); if (mendengar && pengenal) pengenal.abort(); };
  ['#tutupTutor', '#latarTutor'].forEach(s => { const el = $(s); if (el) el.addEventListener('click', tutup); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') tutup(); });
}

/* =========================================================
   NalarSTEM — aplikasi utama (router, tampilan, penyimpanan)
   ========================================================= */

const KUNCI = 'nalarstem-v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const polos = html => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

let S = muat();
function muat() {
  try { const d = JSON.parse(localStorage.getItem(KUNCI)); if (d && d.misi) return d; } catch (e) { /* abaikan */ }
  return { profil: { nama: '', kelas: '' }, misi: {}, kuis: { jawab: {}, diperiksa: false, urutan: null }, chat: {} };
}
function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(S)); return true; } catch (e) { return false; } }
function ms(id) {
  if (!S.misi[id]) S.misi[id] = { isian: {}, uji: [], nilai: {}, v: null };
  const m = MISI.find(x => x.id === id);
  if (!S.misi[id].v) S.misi[id].v = Object.fromEntries(m.variabel.map(v => [v.id, v.awal]));
  if (!S.misi[id].nyata) S.misi[id].nyata = { cek: {}, uji: [] };
  if (!S.misi[id].nyata.rencana) S.misi[id].nyata.rencana = [];
  if (!S.misi[id].partisipasi) partisipasiMisi(id); // siapkan hitungan sebelum kegiatan baru dicatat
  return S.misi[id];
}

/* ---------------- Utilitas tampilan ---------------- */
function opsiVar(v) { return v.opsi === 'LAPISAN' ? LAPISAN : v.opsi; }
function tampilVar(v, nilai) {
  if (v.tipe === 'select') { const o = opsiVar(v).find(x => x[0] === nilai); return o ? o[1] : nilai; }
  return `${String(nilai).replace('.', ',')} ${v.satuan}`;
}
function tampilKeluaran(k, nilai) {
  if (k.satuan === 'Rp') return rp(nilai);
  if (typeof nilai === 'number') return `${nilai.toLocaleString('id-ID')} ${k.satuan}`.trim();
  return nilai;
}
function langkahTerisi(m, st, L) {
  const ok = L.isian.every(f => (st.isian[f.id] || '').trim().length >= 3);
  if (L.id === 'uji') return ok && st.uji.length >= 3;
  if (L.id === 'nyata') { const ny = st.nyata || { cek: {}, uji: [] }; return ok && ny.uji.length >= 1 && NYATA[m.id].keselamatan.every((_, i) => ny.cek[i]); }
  return ok;
}
function kemajuan(m) {
  const st = S.misi[m.id];
  if (!st) return 0;
  return LANGKAH.filter(L => langkahTerisi(m, st, L)).length;
}
// Ubah sisa LaTeX sederhana dari AI ($CO_2$, H_2O) menjadi teks biasa dengan subskrip Unicode.
function rapikanLatex(t) {
  const sub = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
  return String(t || '')
    .replace(/\\text\{([^}]*)\}|\\mathrm\{([^}]*)\}/g, (_, a, b) => a || b)
    .replace(/_\{?(\d+)\}?/g, (_, d) => d.split('').map(x => sub[x]).join(''))
    .replace(/\\(times|cdot)/g, '×').replace(/\\rightarrow|\\to/g, '→')
    .replace(/\$+/g, '');
}
function mdLite(t) {
  let h = esc(rapikanLatex(t));
  h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*(\S.+?)\*(?=\s|$|[.,!?])/g, '$1<i>$2</i>');
  h = h.replace(/^\s*[-•]\s+(.+)$/gm, '<li>$1</li>').replace(/(<li>.*<\/li>)(?!\s*<li>)/gs, '<ul>$1</ul>');
  return h.replace(/\n/g, '<br>').replace(/<\/li><br>/g, '</li>').replace(/<ul><br>/g, '<ul>');
}
function toast(teks, jenis = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + jenis; t.textContent = teks;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('hilang'), 2600);
  setTimeout(() => t.remove(), 3100);
}
function tingkatNama(n) { return ['', 'Mulai berkembang', 'Berkembang', 'Cakap', 'Mahir'][n] || '-'; }

/* ---------------- Router ---------------- */
const APP = $('#app');
let bersihkan = [];
function rute() {
  bersihkan.forEach(f => f()); bersihkan = [];
  const [, hal, a, b] = (location.hash || '#/').split('/');
  $$('.nav a').forEach(x => x.classList.toggle('aktif', x.getAttribute('href') === '#/' + (hal || '')));
  document.body.classList.remove('menu-buka');
  window.scrollTo(0, 0);
  setKonteksTutor({ jenis: 'umum' });
  if (hal === 'misi' && a) return halMisi(a, b === '0' ? 0 : (+b || 1));
  if (hal === 'misi') return halDaftarMisi();
  if (hal === 'uji-nalar') return halUjiNalar();
  if (hal === 'tes') return halTes();
  if (hal === 'portofolio') return halPortofolio();
  if (hal === 'awal') return halSambut(true);
  if (hal === 'guru') return halGuru();
  if (hal === 'pengaturan') return halPengaturan();
  if (hal === 'kurasi') return halKurasi();
  if (hal === 'jejak') return halJejak();
  if (hal === 'admin-guru') return halAdminGuru();
  if (hal === 'tentang') return halSambut();
  // Halaman awal: tampil setiap kali aplikasi dibuka (sekali per sesi), Beranda ada di #/beranda
  if (!hal && !sudahDisambut()) return halSambut(true);
  if (hal === 'beranda') tandaiDisambut();
  halBeranda();
}
window.addEventListener('hashchange', rute);

/* ---------------- Beranda ---------------- */
// Gambar ilustrasi; bila berkasnya tidak ada, elemen penggantinya (emoji) yang tampil.
const GAMBAR = 'assets/img/';
function gambar(berkas, alt = '', kelas = '', malas = true) {
  return `<img class="${kelas}" src="${GAMBAR}${berkas}" alt="${esc(alt)}" ${malas ? 'loading="lazy" decoding="async"' : ''} onerror="this.parentNode.classList.add('tanpa-gambar');this.remove()">`;
}
function sampulMisi(m, kelas = 'km-sampul') {
  return `<div class="${kelas}">${gambar(`misi-${m.id}.jpg`, m.judul)}<span class="km-emoji">${m.ikon}</span></div>`;
}

// Daftar misi dengan judul pemisah per kelas (MISI sudah terurut 7 → 8 → 9 di data-2.js)
function gridMisiBerkelas() {
  const jumlah = {}; MISI.forEach(m => { const k = kelasMisi(m)[0]; jumlah[k] = (jumlah[k] || 0) + 1; });
  let sebelum = 0;
  return MISI.map(m => {
    const k = kelasMisi(m)[0], judul = k !== sebelum ? `<h3 class="judul-kelas">Kelas ${k} <small>${jumlah[k]} misi</small></h3>` : '';
    sebelum = k; return judul + kartuMisi(m);
  }).join('');
}

// Stepper misi: 0 · Pemanasan (apersepsi) + 7 langkah
function htmlStepper(m, st, aktif) {
  const ada0 = typeof APERSEPSI !== 'undefined' && APERSEPSI[m.id], siap0 = !!(st.apersepsi && st.apersepsi.siap);
  return `<nav class="stepper${ada0 ? ' dengan-0' : ''}" style="--aksen:${m.warna}">
    ${ada0 ? `<a href="#/misi/${m.id}/0" class="${aktif === 0 ? 'aktif' : ''} ${siap0 ? 'beres' : ''}"><span class="no">${siap0 ? '✓' : 0}</span><span class="nm">Pemanasan</span></a>` : ''}
    ${LANGKAH.map(x => `<a href="#/misi/${m.id}/${x.no}" class="${x.no === aktif ? 'aktif' : ''} ${langkahTerisi(m, st, x) ? 'beres' : ''}">
      <span class="no">${langkahTerisi(m, st, x) ? '✓' : x.no}</span><span class="nm">${x.judul}</span></a>`).join('')}
  </nav>`;
}

function kartuMisi(m) {
  const n = kemajuan(m);
  const awal = typeof APERSEPSI !== 'undefined' && APERSEPSI[m.id] && !(S.misi[m.id] && S.misi[m.id].apersepsi && S.misi[m.id].apersepsi.siap) && !n ? 0 : 1;
  return `<a class="kartu-misi" href="#/misi/${m.id}/${awal}" style="--aksen:${m.warna}">
    ${sampulMisi(m)}
    <div class="km-isi">
      <span class="km-kelas">${esc(m.kelas)}</span>
      <h3>${esc(m.judul)}</h3>
      <p>${esc(m.ringkas)}</p>
      <div class="bilah"><span style="width:${n / LANGKAH.length * 100}%"></span></div>
      <span class="km-status">${n === LANGKAH.length ? '✅ Selesai' : n ? `Langkah ${n}/${LANGKAH.length} selesai` : 'Belum dimulai'}</span>
    </div>
  </a>`;
}

function halBeranda() {
  const c = bacaAI();
  APP.innerHTML = `
  <section class="hero">
    <div class="hero-gambar">${gambar('hero.jpg', 'Murid SMP merancang roket air, kincir angin, jembatan stik, dan penjernih air di halaman sekolah tepi pantai', '', false)}</div>
    <div class="hero-teks">
      <span class="pil">Pembelajaran IPA berbasis STEM · Fase D</span>
      <h1>Berpikir kritis seperti <em>ilmuwan</em> dan <em>insinyur</em>.</h1>
      <p>Selesaikan masalah nyata di sekitarmu — banjir rob, air keruh, ikan cepat busuk, kebun sekolah, lomba roket — dengan merancang, menguji di laboratorium maya, dan menalar dari data. <b>Kak Nala</b>, AI Tutor-mu, tidak memberi jawaban: ia menuntunmu lewat pertanyaan.</p>
      <div class="hero-aksi">
        <a class="tombol utama" href="#/misi">Mulai Misi STEM →</a>
        <a class="tombol" href="#/uji-nalar">Coba Uji Nalar</a>
      </div>
    </div>
  </section>

  <section class="kenalan-nala kartu">
    <div class="nala-foto">${gambar('kak-nala.jpg', 'Kak Nala, AI Tutor')}<span class="km-emoji">🧑‍🔬</span></div>
    <div class="nala-teks">
      <span class="pil">AI Tutor Sokratik</span>
      <h2>Kenalan dengan Kak Nala</h2>
      <p class="redup">Kak Nala tidak memberi jawaban. Ia membaca data ujimu, lalu mengajukan pertanyaan yang membuatmu berpikir lebih tajam.</p>
      <div class="chat-contoh">
        <div class="gelembung siswa">Kak, jawabannya apa? Perahu yang paling bagus ukurannya berapa?</div>
        <div class="gelembung nala">Kakak yakin kamu bisa menemukannya sendiri! 😊 Di uji 1 perahumu tenggelam dengan muatan 3 kg. Di uji 2 kamu hanya memperbesar tinggi dinding. <b>Apa yang berubah pada kedalaman celupnya?</b></div>
      </div>
    </div>
  </section>

  <div id="kartuTes"></div>

  <section class="profil-kartu kartu">
    <div>
      <h2>👋 ${S.profil.nama ? `Halo, ${esc(S.profil.nama)}!` : 'Kenalan dulu, yuk!'}</h2>
      <p class="redup">Namamu dipakai Kak Nala untuk menyapamu dan dicetak di portofolio. ${S.profil.kodeKelas ? `<span class="status-kelas">🧭 Tergabung di kelas <b>${esc(S.profil.namaKelas || S.profil.kodeKelas)}</b> — jejak ujimu terkirim ke gurumu${S.jejakTerkirim ? ` (terakhir ${new Date(S.jejakTerkirim).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})` : ''}.</span>` : 'Data tersimpan di perangkat ini saja.'}</p>
    </div>
    <form id="fProfil" class="baris-form">
      <input id="pNama" placeholder="Nama lengkap" value="${esc(S.profil.nama)}" maxlength="60" required>
      <input id="pKelas" placeholder="Kelas (mis. 8B)" value="${esc(S.profil.kelas)}" maxlength="12">
      <input id="pKode" placeholder="Kode kelas dari guru (opsional)" value="${esc(S.profil.kodeKelas || '')}" maxlength="8" autocapitalize="characters" title="Bila diisi, nama dan jejak ujimu (bukan isi chat) terkirim ke gurumu">
      <button class="tombol utama">Simpan</button>
    </form>
  </section>

  <section>
    <h2 class="judul-bagian">Enam kebiasaan pemikir kritis</h2>
    <p class="redup">Setiap langkah misi melatih indikator berpikir kritis (Facione) berikut, dan Kak Nala menilainya dengan rubrik 1–4.</p>
    <div class="grid-ind">
      ${INDIKATOR.map(i => `<div class="kartu-ind" style="--c:${i.warna}"><b>${i.nama}</b><span>${i.arti}</span></div>`).join('')}
    </div>
  </section>

  <section>
    <h2 class="judul-bagian">Alur setiap misi</h2>
    <ol class="alur">
      ${LANGKAH.map(L => `<li><span class="no">${L.no}</span><b>${L.judul}</b><small>${L.edp}</small></li>`).join('')}
    </ol>
  </section>

  <section>
    <h2 class="judul-bagian">Misi STEM</h2>
    <div class="grid-misi">${gridMisiBerkelas()}</div>
  </section>

  <p class="catatan-ai">Status AI Tutor: <b>${c.sumber === 'lokal' ? 'Tutor lokal (tanpa AI)' : c.sumber === 'pribadi' ? 'Gemini — kunci pribadi' : 'Gemini — server sekolah'}</b> · <a href="#/pengaturan">ubah</a></p>`;
  pasangKartuTes();
  $('#fProfil').onsubmit = async e => {
    e.preventDefault();
    S.profil.nama = $('#pNama').value.trim(); S.profil.kelas = $('#pKelas').value.trim();
    simpan();
    const kode = $('#pKode').value.trim().toUpperCase();
    if (kode === (S.profil.kodeKelas || '')) { if (kode) Object.keys(S.misi).forEach(id => kirimJejak(id)); toast('Profil tersimpan'); halBeranda(); return; }
    try {
      const h = await gabungKelas(kode);
      toast(h.keluar ? 'Profil tersimpan — kamu keluar dari kelas' : `Profil tersimpan — bergabung ke kelas ${h.nama}`);
      halBeranda();
    } catch (err) { toast(err.message, 'peringatan'); }
  };
}

function halDaftarMisi() {
  APP.innerHTML = `<h1 class="judul-hal">Misi STEM</h1>
  <p class="redup">Pilih satu misi. Setiap misi memuat ${LANGKAH.length} langkah dan laboratorium maya. Kerjakan berurutan — jawabanmu tersimpan otomatis.</p>
  <div class="grid-misi">${gridMisiBerkelas()}</div>`;
}

/* ---------------- Halaman misi ---------------- */
function halMisi(id, no) {
  const m = MISI.find(x => x.id === id);
  if (!m) { location.hash = '#/misi'; return; }
  const st = ms(id);
  if (no === 0 && typeof halApersepsi === 'function') { setKonteksTutor({ jenis: 'misi', m, L: LANGKAH[0] }); return halApersepsi(m); }
  const L = LANGKAH[jepit(no, 1, LANGKAH.length) - 1];
  setKonteksTutor({ jenis: 'misi', m, L });

  APP.innerHTML = `
  <div class="kepala-misi" style="--aksen:${m.warna}">
    <a href="#/misi" class="kembali">← Semua misi</a>
    <div class="km-judul">${sampulMisi(m, 'km-ikon besar')}<div><span class="km-kelas">${esc(m.kelas)}</span><h1>${esc(m.judul)}</h1></div></div>
  </div>
  ${htmlStepper(m, st, L.no)}
  <div class="tata-misi">
    <div class="kolom-utama">
      <div class="arahan" style="--aksen:${m.warna}">
        <div class="arahan-kepala"><b>Langkah ${L.no} · ${L.judul}</b>
          <span class="ind-tag">${L.indikator.map(i => { const I = INDIKATOR.find(x => x.id === i); return `<span style="--c:${I.warna}">${I.nama}</span>`; }).join('')}</span></div>
        <p>${L.arahan}</p>
      </div>
      <div id="isiLangkah">${isiLangkah(m, st, L)}</div>
      <form class="kartu lembar" id="fIsian">
        <h3>✍️ Lembar kerja</h3>
        ${L.isian.map(f => `<label class="isian"><span>${f.label}</span>
          ${f.pendek ? `<input data-f="${f.id}" placeholder="${esc(f.ph)}" value="${esc(st.isian[f.id] || '')}">`
          : `<textarea data-f="${f.id}" rows="3" placeholder="${esc(f.ph)}">${esc(st.isian[f.id] || '')}</textarea>`}</label>`).join('')}
        <p class="galat" id="galatIsian" hidden></p>
        <div class="aksi-lembar">
          <button type="button" class="tombol utama" id="bPeriksa">🔍 Periksa dengan Kak Nala</button>
          <button type="button" class="tombol" id="bTanya">💬 Minta petunjuk</button>
          <span class="tersimpan" id="tersimpan"></span>
        </div>
        <div id="hasilNilai">${st.nilai[L.id] ? kartuNilai(st.nilai[L.id]) : ''}</div>
      </form>
      <div class="navigasi-langkah">
        ${L.no > 1 ? `<a class="tombol" href="#/misi/${id}/${L.no - 1}">← ${LANGKAH[L.no - 2].judul}</a>` : '<span></span>'}
        ${L.no < LANGKAH.length ? `<a class="tombol utama" href="#/misi/${id}/${L.no + 1}">${LANGKAH[L.no].judul} →</a>` : `<a class="tombol utama" href="#/portofolio">Lihat portofolio →</a>`}
      </div>
    </div>
    <aside class="kolom-samping">
      <div class="kartu">
        <h3>🎯 Kriteria keberhasilan</h3>
        <ul class="daftar-cek">${m.kriteria.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
        <h3>⛓️ Kendala</h3>
        <ul class="daftar-cek kendala">${m.kendala.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
      </div>
      ${st.isian.hipotesis ? `<div class="kartu"><h3>💡 Hipotesismu</h3><p class="kutip">${esc(st.isian.hipotesis)}</p></div>` : ''}
      <div class="kartu kecil"><h3>📊 Uji dilakukan</h3><p><b>${st.uji.length}</b> uji · <b>${st.uji.filter(u => u.adil === true).length}</b> uji adil</p></div>
    </aside>
  </div>`;

  // simpan otomatis
  let tunda;
  $$('#fIsian [data-f]').forEach(el => el.addEventListener('input', () => {
    st.isian[el.dataset.f] = el.value;
    $('#galatIsian').hidden = true;
    clearTimeout(tunda);
    tunda = setTimeout(() => { simpan(); $('#tersimpan').textContent = 'Tersimpan ✓'; perbaruiStepper(m, st); }, 500);
  }));
  $('#bTanya').onclick = () => bukaTutor(`Aku sedang di langkah "${L.judul}". Beri aku petunjuk kecil untuk memulai.`, 1);
  $('#bPeriksa').onclick = async () => {
    const kosong = L.isian.filter(f => (st.isian[f.id] || '').trim().length < 3);
    if (kosong.length) { const g = $('#galatIsian'); g.textContent = 'Isi dulu semua kolom lembar kerja sebelum diperiksa.'; g.hidden = false; return; }
    const b = $('#bPeriksa'); b.disabled = true; b.textContent = '⏳ Kak Nala sedang membaca…';
    konteksLokal = { langkah: L, misi: m, uji: st.uji };
    const hasil = await periksaIsian(konteksMisi(m, st, L), L, st.isian, m);
    hasil.waktu = Date.now();
    const ulang = !!st.nilai[L.id];
    st.nilai[L.id] = hasil; simpan(); catatPartisipasi(m.id, ulang ? 'periksaUlang' : 'periksa');
    $('#hasilNilai').innerHTML = kartuNilai(hasil);
    b.disabled = false; b.textContent = '🔍 Periksa lagi';
    if (hasil.galat) toast(hasil.sumber === 'memori' ? 'AI tidak tersambung — dinilai dari memori Kak Nala' : 'AI tidak tersambung — dinilai tutor lokal', 'peringatan');
  };
  if (L.id === 'uji') pasangLab(m, st);
  if (L.id === 'evaluasi') pasangGrafik(m, st);
  if (L.id === 'nyata') pasangNyata(m, st);
}

function perbaruiStepper(m, st) {
  // nomor langkah diambil dari tautan (ada tautan 0 · Pemanasan di depan, jadi indeks tidak sama dengan nomor)
  $$('.stepper a').forEach(a => {
    const no = +(a.getAttribute('href') || '').split('/').pop(), L = LANGKAH.find(x => x.no === no);
    if (!L) return;
    const ok = langkahTerisi(m, st, L);
    a.classList.toggle('beres', ok);
    $('.no', a).textContent = ok ? '✓' : no;
  });
}

function kartuNilai(h) {
  return `<div class="kartu-nilai">
    <div class="kn-kepala"><b class="kn-judul">${gambar('kak-nala-wajah.jpg', '', 'avatar-kecil')}Umpan balik Kak Nala</b><span class="sumber ${h.sumber}">${h.sumber === 'ai' ? '✨ AI Gemini' : h.sumber === 'memori' ? '🧠 Memori Kak Nala' : '⚙️ Tutor lokal'}</span></div>
    <div class="kn-skor">${Object.entries(h.skor).map(([id, n]) => {
      const I = INDIKATOR.find(x => x.id === id);
      return `<div class="skor" style="--c:${I.warna}"><span>${I.nama}</span><div class="titik">${[1, 2, 3, 4].map(k => `<i class="${k <= n ? 'isi' : ''}"></i>`).join('')}</div><small>${n} · ${tingkatNama(n)}</small></div>`;
    }).join('')}</div>
    ${h.kekuatan ? `<p><b>👍 Sudah baik:</b> ${esc(h.kekuatan)}</p>` : ''}
    ${h.perbaikan ? `<p><b>🔧 Perlu diperbaiki:</b> ${esc(h.perbaikan)}</p>` : ''}
    ${h.miskonsepsi ? `<p class="miskon"><b>⚠️ Periksa lagi idemu:</b> ${esc(h.miskonsepsi)}</p>` : ''}
    ${h.pemantik && h.pemantik.length ? `<div class="pemantik"><b>🤔 Pikirkan:</b><ul>${h.pemantik.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}
    ${h.galat ? `<p class="redup kecil">AI tidak tersambung (${esc(h.galat)}), jadi dinilai tutor lokal.</p>` : ''}
  </div>`;
}

function isiLangkah(m, st, L) {
  if (L.id === 'pahami') return `<div class="kartu kisah" style="--aksen:${m.warna}">${sampulMisi(m, 'kisah-gambar')}<h3>📖 Kisah masalah</h3><p>${m.kisah}</p></div>`;
  if (L.id === 'konsep') return `<div class="kartu konsep"><h3>🔬 Kartu konsep</h3>${m.konsep}</div>`;
  if (L.id === 'hipotesis') return `<div class="kartu"><h3>🧪 Hal yang bisa kamu atur di laboratorium maya</h3>
    <div class="chip-var">${m.variabel.map(v => `<span>${esc(v.label)}${v.tipe === 'range' ? ` (${v.min}–${v.max} ${v.satuan})` : ''}</span>`).join('')}</div>
    <h3>📏 Hal yang bisa kamu ukur</h3>
    <div class="chip-var ukur">${m.keluaran.map(k => `<span>${esc(k.label)}</span>`).join('')}</div></div>`;
  if (L.id === 'uji') return htmlLab(m, st);
  if (L.id === 'evaluasi') return htmlTabelUji(m, st) + htmlGrafik(m);
  if (L.id === 'nyata') return htmlNyata(m, st);
  if (L.id === 'simpulkan') {
    const terbaik = ujiTerbaik(st);
    return `<div class="kartu"><h3>🏆 Uji terbaikmu</h3>${terbaik
      ? `<p>Uji ke-${terbaik.no} memenuhi <b>${terbaik.lulus}/${terbaik.total}</b> kriteria.</p><div class="ringkas-uji">${m.variabel.map(v => `<span><small>${esc(v.label)}</small>${esc(tampilVar(v, terbaik.v[v.id]))}</span>`).join('')}</div>`
      : '<p class="redup">Belum ada uji. Kembali ke Langkah 4.</p>'}</div>
      ${typeof htmlTebakanAwal === 'function' ? htmlTebakanAwal(m, st) : ''}
      <div class="kartu cer"><b>Pola CER:</b> <span>Klaim</span> → <span>Bukti</span> → <span>Penalaran</span>. Klaim tanpa bukti hanyalah pendapat; bukti tanpa penalaran belum menjelaskan <i>mengapa</i>.</div>`;
  }
  return '';
}
function ujiTerbaik(st) {
  if (!st.uji.length) return null;
  return [...st.uji].sort((a, b) => (b.lulus - a.lulus) || (b.no - a.no))[0];
}

/* ---------------- Langkah 7: dunia nyata ---------------- */
function selisihPersen(nyata, sim) {
  if (!isFinite(nyata) || !isFinite(sim) || sim === 0) return null;
  return (nyata - sim) / Math.abs(sim) * 100;
}
function lencanaSelisih(d) {
  if (d === null) return '';
  const kelas = Math.abs(d) <= 20 ? 'hijau' : Math.abs(d) <= 50 ? 'kuning' : 'merah';
  return `<span class="lencana ${kelas}">${d > 0 ? '+' : ''}${Math.round(d)}%</span>`;
}
function tampilUkur(u, nilai) {
  if (nilai === '' || nilai === undefined || nilai === null) return '—';
  return u.satuan === 'Rp' ? rp(nilai) : `${String(nilai).replace('.', ',')} ${u.satuan}`.trim();
}

function htmlNyata(m, st) {
  const N = NYATA[m.id], ny = st.nyata;
  const aman = N.keselamatan.every((_, i) => ny.cek[i]);
  return `
  <div class="kartu"><div class="lab-kepala"><h3>🧰 Alat &amp; bahan</h3><span class="pil">⏱️ ${esc(N.waktu)}</span></div>
    <ul class="daftar-alat">${N.alat.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>
  <div class="kartu kartu-aman"><h3>🦺 Cek keselamatan</h3>
    <p class="redup kecil">Baca bersama kelompok dan guru, lalu centang semuanya. Langkah kerja baru terbuka setelah semua poin dicentang.</p>
    ${N.keselamatan.map((k, i) => `<label class="cek-aman"><input type="checkbox" data-aman="${i}" ${ny.cek[i] ? 'checked' : ''}><span>${esc(k)}</span></label>`).join('')}
  </div>
  <div id="isiNyata">${aman ? htmlIsiNyata(m, st) : '<div class="kartu terkunci">🔒 Centang semua poin keselamatan untuk membuka langkah kerja, rencana takaran, dan tabel uji nyata.</div>'}</div>
  <div class="kartu kartu-presentasi" style="--aksen:${m.warna}">
    <div class="lab-kepala"><h3>🎤 Presentasikan proyekmu</h3><span class="pil">salindia otomatis</span></div>
    <p class="redup kecil">Salindia disusun otomatis dari lembar kerja, data uji maya, rencana kerja, dan hasil uji nyatamu — makin lengkap langkahmu, makin utuh presentasinya. Bisa ditayangkan layar penuh atau dicetak/disimpan sebagai PDF.</p>
    <label class="ctl"><span>Nama kelompok &amp; anggota</span><input id="nTim" maxlength="160" value="${esc(ny.tim || '')}" placeholder="Contoh: Kelompok 3 — Ani, Budi, Citra"></label>
    <button type="button" class="tombol utama" data-presentasi>▶ Mulai presentasi</button>
  </div>`;
}

function htmlIsiNyata(m, st) {
  const N = NYATA[m.id], ny = st.nyata;
  const acuan = ujiTerbaik(st);
  return `
  <div class="kartu" id="kartuRencana">${htmlRencana(m, st)}</div>
  <div class="kartu rencana-nyata"><h3>📐 Rencana takaran dari simulasi</h3>
    ${acuan ? `<p class="redup kecil">Dihitung dari uji terbaikmu di laboratorium maya: <b>uji ke-${acuan.no}</b> (memenuhi ${acuan.lulus}/${acuan.total} kriteria). Sesuaikan dengan bahan yang benar-benar ada, lalu tulis penyesuaianmu di lembar kerja.</p>
      <ul>${N.takaran(acuan.v).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="kecil"><b>Prediksi simulasi:</b> ${N.ukur.filter(u => u.sim).map(u => { const k = m.keluaran.find(x => x.id === u.sim); return `${esc(k.label)} ${esc(tampilKeluaran(k, acuan.h[u.sim]))}`; }).join(' · ')}</p>
      ${acuan.lulus < acuan.total ? `<p class="peringatan kecil">Rancangan ini baru memenuhi ${acuan.lulus} dari ${acuan.total} kriteria. Sebaiknya perbaiki dulu di <a href="#/misi/${m.id}/4">laboratorium maya</a> sebelum membuat prototipe agar bahan tidak terbuang.</p>` : ''}`
      : `<p class="redup">Belum ada uji di laboratorium maya. <a href="#/misi/${m.id}/4">Lakukan uji di Langkah 4</a> agar takarannya bisa dihitung.</p>`}
  </div>
  <div class="kartu"><div class="lab-kepala"><h3>📋 Data uji nyata</h3><span class="redup kecil">Ulangi uji minimal 2–3 kali agar datamu bisa dipercaya</span></div>
    <form id="fNyata" class="form-nyata">
      <label class="ctl"><span>Rancangan simulasi acuan</span><select id="nAcuan">
        ${st.uji.length ? [...st.uji].reverse().map(u => `<option value="${u.no}" ${acuan && u.no === acuan.no ? 'selected' : ''}>Uji simulasi ke-${u.no} (${u.lulus}/${u.total} kriteria)</option>`).join('') : '<option value="">(belum ada uji simulasi)</option>'}
      </select></label>
      ${N.ukur.map(u => `<label class="ctl"><span>${esc(u.label)}${u.satuan ? ` (${esc(u.satuan)})` : ''}</span><input type="number" step="any" inputmode="decimal" data-ukur="${u.id}" placeholder="angka hasil ukur"></label>`).join('')}
      <label class="ctl lebar-penuh"><span>Catatan pengamatan (kondisi, kejadian tak terduga)</span><input id="nCatatan" maxlength="300" placeholder="Contoh: ada angin dari kiri, sumbat agak longgar ..."></label>
      <label class="ctl lebar-penuh"><span>Foto prototipe/hasil (opsional)</span><input type="file" id="nFoto" accept="image/*" capture="environment"></label>
      <p class="galat lebar-penuh" id="galatNyata" hidden></p>
      <button class="tombol utama lebar-penuh" id="bSimpanNyata">💾 Simpan hasil uji nyata</button>
    </form>
    <div id="tabelNyata">${htmlTabelNyata(m, st)}</div>
  </div>
  <div class="kartu"><h3>🆘 Ada masalah dengan prototipemu?</h3>
    <p class="redup kecil">Pilih masalahnya — Kak Nala akan membantumu mencari penyebab lewat pertanyaan. Untuk urusan keselamatan, ikuti arahan guru.</p>
    <div class="daftar-masalah">${N.masalah.map((q, i) => `<button type="button" class="tombol" data-masalah="${i}">${esc(q.gejala)}</button>`).join('')}</div>
  </div>`;
}

/* Rencana langkah kerja yang disusun murid bersama Kak Nala.
   ny.rencana = [{ id, teks, oleh: 'murid' | 'panduan' | 'nala' }]
   ny.tinjau  = { pujian, pertanyaan[], saran[{ jenis, no, ref, teks, alasan, status }], sumber } */
const idAcak = () => Math.random().toString(36).slice(2, 9);
function htmlRencana(m, st) {
  const N = NYATA[m.id], ny = st.nyata, R = ny.rencana;
  const dariNala = R.filter(r => r.oleh === 'nala').length;
  return `<div class="lab-kepala"><h3>🛠️ Langkah kerja — susun bersama Kak Nala</h3><span class="pil">${R.length} langkah${dariNala ? ` · ✨ ${dariNala}` : ''}</span></div>
    <p class="redup kecil">Tulis urutan kerja kelompokmu dengan kata-katamu sendiri. Kak Nala akan meninjau keselamatan, takaran, pengukuran, dan keadilan ujinya. Kamu yang memutuskan saran mana yang diterima.</p>
    <details class="panduan-langkah"><summary>📘 Lihat panduan langkah dari NalarSTEM</summary>
      <ol class="langkah-kerja">${N.langkah.map(l => `<li>${esc(l)}</li>`).join('')}</ol>
      ${R.length ? '' : '<button type="button" class="tombol kecil" data-rencana="panduan">Pakai panduan sebagai titik awal</button>'}
    </details>
    ${R.length ? `<ol class="rencana-daftar">${R.map((r, i) => `<li class="rencana-baris ${r.oleh}" data-rid="${r.id}">
        <span class="rb-no">${i + 1}</span>
        <textarea rows="1" data-teks-rencana aria-label="Langkah ${i + 1}" placeholder="Tulis langkah ${i + 1}…">${esc(r.teks)}</textarea>
        ${r.oleh === 'nala' ? '<span class="rb-tanda" title="Saran Kak Nala yang kamu terima">✨</span>' : ''}
        <span class="rb-aksi"><button type="button" data-rencana="naik" aria-label="Naikkan" ${i ? '' : 'disabled'}>↑</button><button type="button" data-rencana="turun" aria-label="Turunkan" ${i < R.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-rencana="hapus" aria-label="Hapus langkah">✕</button></span>
      </li>`).join('')}</ol>`
    : '<p class="rencana-kosong">Belum ada langkah. Tulis langkah pertamamu, atau buka panduan di atas sebagai titik awal.</p>'}
    <div class="aksi-rencana">
      <button type="button" class="tombol" data-rencana="tambah">＋ Tambah langkah</button>
      <button type="button" class="tombol utama" data-rencana="tinjau">🤖 Tinjau bersama Kak Nala</button>
      <button type="button" class="tombol" data-rencana="diskusi">💬 Diskusikan di chat</button>
    </div>
    <div id="hasilTinjau">${htmlTinjau(ny.tinjau, R)}</div>`;
}
function htmlTinjau(t, R) {
  if (!t) return '';
  // nomor langkah dihitung dari posisi SEKARANG (bisa bergeser setelah saran lain diterima)
  const posisi = s => { const k = R.findIndex(x => x.id === s.ref); return k >= 0 ? k + 1 : null; };
  const nama = {
    tambah: s => s.ref ? `➕ Tambah setelah langkah ${posisi(s) || s.no}` : '➕ Tambah di awal',
    ubah: s => `✏️ Ubah langkah ${posisi(s) || s.no}`,
    hapus: s => `🗑️ Hapus langkah ${posisi(s) || s.no}`
  };
  return `<div class="kartu-nilai tinjau-rencana">
    <div class="kn-kepala"><b class="kn-judul">${gambar('kak-nala-wajah.jpg', '', 'avatar-kecil')}Tinjauan Kak Nala</b><span class="sumber ${t.sumber}">${t.sumber === 'ai' ? '✨ AI Gemini' : '⚙️ Tutor lokal'}</span></div>
    ${t.pujian ? `<p><b>👍 Sudah baik:</b> ${esc(t.pujian)}</p>` : ''}
    ${t.saran.length ? `<div class="daftar-saran">${t.saran.map((s, i) => `<div class="saran ${s.status}">
        <span class="saran-jenis">${nama[s.jenis](s)}</span>
        ${s.teks ? `<p class="saran-teks">${esc(s.teks)}</p>` : ''}
        <p class="saran-alasan">💡 ${esc(s.alasan)}</p>
        ${s.status === 'baru' ? `<div class="saran-aksi"><button type="button" class="tombol kecil utama" data-saran="terima" data-i="${i}">✔ Terima</button><button type="button" class="tombol kecil" data-saran="abaikan" data-i="${i}">Abaikan</button></div>`
          : `<span class="saran-status">${s.status === 'diterima' ? '✔ Diterima' : s.status === 'basi' ? 'Langkahnya sudah berubah' : 'Diabaikan'}</span>`}
      </div>`).join('')}</div>` : '<p>Kak Nala tidak punya saran perubahan untuk rencana ini. 🎉</p>'}
    ${t.pertanyaan.length ? `<div class="pemantik"><b>🤔 Pikirkan bersama kelompokmu:</b><ul>${t.pertanyaan.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}
    ${t.galat ? `<p class="redup kecil">AI tidak tersambung (${esc(t.galat)}), jadi ditinjau tutor lokal.</p>` : ''}
  </div>`;
}

function pasangRencana(m, st) {
  const kartu = $('#kartuRencana'); if (!kartu) return;
  const ny = st.nyata, R = ny.rencana;
  const gambarUlang = (fokusId) => {
    kartu.innerHTML = htmlRencana(m, st);
    $$('[data-teks-rencana]', kartu).forEach(tinggiOtomatis);
    if (fokusId) { const t = $(`[data-rid="${fokusId}"] textarea`, kartu); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
  };
  const tinggiOtomatis = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  $$('[data-teks-rencana]', kartu).forEach(tinggiOtomatis);
  let tunda;
  kartu.oninput = e => {
    const t = e.target.closest('[data-teks-rencana]'); if (!t) return;
    const r = R.find(x => x.id === t.closest('[data-rid]').dataset.rid); if (!r) return;
    r.teks = t.value; if (r.oleh === 'panduan') r.oleh = 'murid';
    tinggiOtomatis(t);
    clearTimeout(tunda); tunda = setTimeout(simpan, 400);
  };
  kartu.onkeydown = e => { // Enter di akhir baris = langkah baru di bawahnya
    const t = e.target.closest('[data-teks-rencana]');
    if (!t || e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    const i = R.findIndex(x => x.id === t.closest('[data-rid]').dataset.rid);
    const baru = { id: idAcak(), teks: '', oleh: 'murid' };
    R.splice(i + 1, 0, baru); simpan(); gambarUlang(baru.id);
  };
  kartu.onclick = async e => {
    const b = e.target.closest('[data-rencana], [data-saran]'); if (!b) return;
    const baris = b.closest('[data-rid]'), i = baris ? R.findIndex(x => x.id === baris.dataset.rid) : -1;
    const aksi = b.dataset.rencana;
    if (aksi === 'panduan') { NYATA[m.id].langkah.forEach(l => R.push({ id: idAcak(), teks: l, oleh: 'panduan' })); simpan(); gambarUlang(); toast('Panduan disalin — ubah sesuai bahan dan alat kelompokmu'); return; }
    if (aksi === 'tambah') { const baru = { id: idAcak(), teks: '', oleh: 'murid' }; R.push(baru); simpan(); gambarUlang(baru.id); return; }
    if (aksi === 'naik' && i > 0) { [R[i - 1], R[i]] = [R[i], R[i - 1]]; simpan(); gambarUlang(); return; }
    if (aksi === 'turun' && i < R.length - 1) { [R[i + 1], R[i]] = [R[i], R[i + 1]]; simpan(); gambarUlang(); return; }
    if (aksi === 'hapus' && i >= 0) { if (R[i].teks.trim() && !confirm('Hapus langkah ini?')) return; R.splice(i, 1); simpan(); gambarUlang(); return; }
    if (aksi === 'diskusi') { bukaTutor('Ini rencana langkah kerja kelompokku untuk prototipe nyata. Bantu aku menemukan bagian yang masih kurang aman atau kurang jelas.', 2); return; }
    if (aksi === 'tinjau') {
      for (let k = R.length - 1; k >= 0; k--) if (!R[k].teks.trim()) R.splice(k, 1); // buang langkah kosong
      b.disabled = true; b.textContent = '⏳ Kak Nala sedang membaca rencanamu…';
      const hasil = await tinjauRencana(konteksMisi(m, st, LANGKAH.find(L => L.id === 'nyata')), R, m);
      hasil.saran.forEach(s => { s.status = 'baru'; s.ref = s.no >= 1 && R[s.no - 1] ? R[s.no - 1].id : null; });
      hasil.waktu = Date.now();
      ny.tinjau = hasil; ny.jumlahTinjau = (ny.jumlahTinjau || 0) + 1; simpan(); gambarUlang();
      if (hasil.galat) toast('AI tidak tersambung — rencana ditinjau tutor lokal', 'peringatan');
      return;
    }
    if (b.dataset.saran && ny.tinjau) {
      const s = ny.tinjau.saran[+b.dataset.i]; if (!s || s.status !== 'baru') return;
      if (b.dataset.saran === 'abaikan') { s.status = 'diabaikan'; simpan(); gambarUlang(); return; }
      const k = s.ref ? R.findIndex(x => x.id === s.ref) : -1;
      if (s.jenis === 'tambah') {
        // sisipkan setelah langkah acuan, dan setelah saran lain yang sudah diterima untuk acuan yang sama (urutan terjaga)
        let pos = s.ref ? (k >= 0 ? k + 1 : R.length) : 0;
        while (pos < R.length && R[pos].setelah === (s.ref || 'awal')) pos++;
        R.splice(pos, 0, { id: idAcak(), teks: s.teks, oleh: 'nala', setelah: s.ref || 'awal' });
      }
      else if (k < 0) { s.status = 'basi'; simpan(); gambarUlang(); toast('Langkah yang dimaksud sudah dihapus. Tinjau ulang rencanamu.', 'peringatan'); return; }
      else if (s.jenis === 'ubah') { R[k].teks = s.teks; R[k].oleh = 'nala'; }
      else R.splice(k, 1);
      s.status = 'diterima'; simpan(); gambarUlang();
    }
  };
}

function htmlTabelNyata(m, st) {
  const N = NYATA[m.id], ny = st.nyata;
  if (!ny.uji.length) return '<div class="kosong">' + gambar('kosong.jpg', '', 'kosong-gambar') + '<p class="redup">Belum ada hasil uji nyata. Catat hasil pengukuran prototipemu di atas.</p></div>';
  return `<div class="tabel-gulir"><table class="tabel">
    <thead><tr><th>Uji</th><th>Acuan</th>${N.ukur.map(u => `<th>${esc(u.label)}</th>`).join('')}<th>Catatan</th><th>Foto</th><th></th></tr></thead>
    <tbody>${ny.uji.map((u, i) => {
      const acuan = st.uji.find(x => x.no === u.acuan);
      return `<tr><td><b>${u.no}</b></td><td>${acuan ? `sim ke-${acuan.no}` : '—'}</td>
        ${N.ukur.map(k => {
          const simNilai = k.sim && acuan ? +acuan.h[k.sim] : null;
          const d = simNilai !== null && u.nilai[k.id] !== '' ? selisihPersen(+u.nilai[k.id], simNilai) : null;
          return `<td>${esc(tampilUkur(k, u.nilai[k.id]))}${simNilai !== null ? `<br><small class="redup">sim: ${esc(tampilUkur(k, simNilai))}</small> ${lencanaSelisih(d)}` : ''}</td>`;
        }).join('')}
        <td class="kecil">${esc(u.catatan || '')}</td>
        <td>${u.foto ? `<img class="foto-uji" src="${u.foto}" alt="Foto uji nyata ${u.no}">` : '—'}</td>
        <td><button type="button" class="tombol kecil" data-hapus-nyata="${i}" aria-label="Hapus uji ${u.no}">✕</button></td></tr>`;
    }).join('')}</tbody></table></div>
    <p class="redup kecil">Lencana = selisih hasil nyata terhadap prediksi simulasi (hijau ≤ 20%, kuning ≤ 50%, merah &gt; 50%). Selisih besar adalah petunjuk: faktor apa yang tidak dihitung model?</p>`;
}

function kecilkanFoto(berkas) {
  return new Promise((ok, gagal) => {
    const r = new FileReader();
    r.onerror = gagal;
    r.onload = () => {
      const img = new Image();
      img.onerror = gagal;
      img.onload = () => {
        const k = Math.min(1, 480 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.6));
      };
      img.src = r.result;
    };
    r.readAsDataURL(berkas);
  });
}

function pasangNyata(m, st) {
  const N = NYATA[m.id], ny = st.nyata;
  const tim = $('#nTim');
  if (tim) tim.oninput = () => { ny.tim = tim.value; simpan(); };
  $('[data-presentasi]').onclick = () => bukaPresentasi(m, st);
  $$('[data-aman]').forEach(c => c.onchange = () => {
    ny.cek[c.dataset.aman] = c.checked; simpan();
    const aman = N.keselamatan.every((_, i) => ny.cek[i]);
    const wadah = $('#isiNyata');
    const sudahTerbuka = !!$('#fNyata');
    if (aman && !sudahTerbuka) { wadah.innerHTML = htmlIsiNyata(m, st); pasangIsiNyata(m, st); toast('Langkah kerja terbuka. Selamat berkarya dengan aman!'); }
    if (!aman && sudahTerbuka) wadah.innerHTML = '<div class="kartu terkunci">🔒 Centang semua poin keselamatan untuk membuka langkah kerja, rencana takaran, dan tabel uji nyata.</div>';
    perbaruiStepper(m, st);
  });
  if ($('#fNyata')) pasangIsiNyata(m, st);
}

function pasangIsiNyata(m, st) {
  const N = NYATA[m.id], ny = st.nyata;
  pasangRencana(m, st);
  const pasangTabel = () => {
    $$('[data-hapus-nyata]').forEach(b => b.onclick = () => {
      if (!confirm('Hapus hasil uji nyata ini?')) return;
      ny.uji.splice(+b.dataset.hapusNyata, 1);
      ny.uji.forEach((u, i) => { u.no = i + 1; });
      simpan(); $('#tabelNyata').innerHTML = htmlTabelNyata(m, st); pasangTabel(); perbaruiStepper(m, st);
    });
  };
  pasangTabel();
  $$('[data-ukur], #nCatatan').forEach(el => el.addEventListener('input', () => { $('#galatNyata').hidden = true; }));
  $('#fNyata').onsubmit = async e => {
    e.preventDefault();
    const nilai = {};
    $$('[data-ukur]').forEach(el => { nilai[el.dataset.ukur] = el.value.trim() === '' ? '' : +el.value; });
    const g = $('#galatNyata');
    if (Object.values(nilai).every(x => x === '')) { g.textContent = 'Isi minimal satu hasil pengukuran.'; g.hidden = false; return; }
    if (Object.values(nilai).some(x => x !== '' && !isFinite(x))) { g.textContent = 'Hasil pengukuran harus berupa angka.'; g.hidden = false; return; }
    const b = $('#bSimpanNyata'); b.disabled = true;
    let foto = '';
    const berkas = $('#nFoto').files[0];
    if (berkas) { try { foto = await kecilkanFoto(berkas); } catch (err) { toast('Foto tidak bisa dibaca', 'peringatan'); } }
    const baris = { no: ny.uji.length + 1, acuan: +$('#nAcuan').value || null, nilai, catatan: $('#nCatatan').value.trim(), foto, waktu: Date.now() };
    ny.uji.push(baris); catatPartisipasi(m.id, 'nyata');
    if (!simpan()) {
      baris.foto = '';
      if (simpan()) toast('Penyimpanan penuh — hasil disimpan tanpa foto', 'peringatan');
      else { ny.uji.pop(); g.textContent = 'Penyimpanan perangkat penuh. Hapus beberapa foto uji lama lalu coba lagi.'; g.hidden = false; b.disabled = false; return; }
    } else toast('Hasil uji nyata tersimpan');
    $('#fNyata').reset();
    const pilih = $('#nAcuan'); if (pilih && baris.acuan) pilih.value = baris.acuan;
    $('#tabelNyata').innerHTML = htmlTabelNyata(m, st); pasangTabel(); perbaruiStepper(m, st);
    b.disabled = false;
  };
  $$('[data-masalah]').forEach(b => b.onclick = () => {
    const q = N.masalah[+b.dataset.masalah];
    bukaTutor(`Masalah pada prototipe nyataku: ${q.gejala}. Bantu aku mencari penyebabnya.`, 2);
  });
}

/* ---------------- Laboratorium maya ---------------- */
// Tampilan 3D hanya untuk misi yang punya adegan 3D (js/sim-3d.js) di perangkat yang mendukung WebGL2.
const KUNCI_TAMPILAN = 'nalarstem-tampilan-lab';
const adaTiga = m => !!(SIM[m.id].tiga && Tiga.bisa());
const pilihTiga = () => { try { return localStorage.getItem(KUNCI_TAMPILAN) !== '2d'; } catch (e) { return true; } };
function htmlLab(m, st) {
  return `<div class="kartu lab">
    <div class="lab-kepala"><h3>🧪 Laboratorium maya</h3><span class="redup kecil">Atur rancangan → tulis prediksi → Uji</span>
      ${adaTiga(m) ? `<div class="alat-lab">
        <div class="alat-3d" id="alat3d" role="group" aria-label="Sudut pandang" hidden>
          <button type="button" data-kam="kecil" aria-label="Perkecil" title="Perkecil">－</button>
          <button type="button" data-kam="besar" aria-label="Perbesar" title="Perbesar">＋</button>
          <button type="button" data-kam="ulang" aria-label="Kembalikan sudut pandang" title="Kembalikan sudut pandang">⟲</button></div>
        <div class="pilih-tampilan" role="group" aria-label="Tampilan laboratorium"><button type="button" data-tampil="3d">3D</button><button type="button" data-tampil="2d">2D</button></div>
      </div>` : ''}</div>
    <div class="lab-tata">
      <div class="kontrol">
        ${m.variabel.map(v => v.tipe === 'range'
          ? `<label class="ctl"><span>${esc(v.label)} <b data-nilai="${v.id}">${esc(tampilVar(v, st.v[v.id]))}</b></span>
             <input type="range" data-v="${v.id}" min="${v.min}" max="${v.max}" step="${v.step}" value="${st.v[v.id]}"></label>`
          : `<label class="ctl"><span>${esc(v.label)}</span><select data-v="${v.id}">${opsiVar(v).map(o => `<option value="${o[0]}" ${o[0] === st.v[v.id] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`).join('')}
      </div>
      <div class="panggung-wrap">
        <div class="panggung" id="panggung">
          ${adaTiga(m) ? '<canvas id="kanvas3d" aria-hidden="true" hidden></canvas>' : ''}
          <canvas id="kanvas" aria-label="Simulasi ${esc(m.judul)}"></canvas>
          ${adaTiga(m) ? '<p class="petunjuk-3d" id="petunjuk3d" hidden>👆 Geser ke samping untuk memutar</p>' : ''}
        </div>
        <div class="bilah-uji">
          <input id="prediksi" placeholder="Prediksimu (opsional): aku menduga …" maxlength="200" aria-label="Prediksimu sebelum menguji">
          <button class="tombol utama" id="bUji">▶ Uji Rancangan</button>
          ${SIM[m.id].suara ? '<button class="tombol" id="bDengar" type="button">🔊 Dengarkan nada</button>' : ''}
        </div>
        <p id="adilInfo" class="adil-info" hidden></p>
        <div class="hasil-grid" id="hasilGrid">${m.keluaran.map(k => `<div><small>${esc(k.label)}</small><b data-k="${k.id}">—</b></div>`).join('')}</div>
        <div id="cekKriteria" class="cek-kriteria"></div>
      </div>
    </div>
  </div>
  <div id="tabelUji">${htmlTabelUji(m, st)}</div>
  ${htmlGrafik(m)}`;
}

function htmlTabelUji(m, st) {
  if (!st.uji.length) return `<div class="kartu"><h3>📋 Tabel data uji</h3><div class="kosong">${gambar('kosong.jpg', '', 'kosong-gambar')}<p class="redup">Belum ada data. Lakukan uji di laboratorium maya.</p></div></div>`;
  return `<div class="kartu"><div class="lab-kepala"><h3>📋 Tabel data uji</h3>
    <button class="tombol kecil" id="bHapusUji" type="button">Hapus semua uji</button></div>
    <div class="tabel-gulir"><table class="tabel">
      <thead><tr><th>Uji</th>${m.variabel.map(v => `<th>${esc(v.label)}</th>`).join('')}${m.keluaran.map(k => `<th class="kel">${esc(k.label)}</th>`).join('')}<th>Kriteria</th><th>Uji adil?</th></tr></thead>
      <tbody>${st.uji.map(u => `<tr>
        <td><b>${u.no}</b></td>
        ${m.variabel.map(v => `<td class="${u.ubah && u.ubah.includes(v.label) ? 'diubah' : ''}">${esc(tampilVar(v, u.v[v.id]))}</td>`).join('')}
        ${m.keluaran.map(k => `<td class="kel">${esc(tampilKeluaran(k, u.h[k.id]))}</td>`).join('')}
        <td>${u.lulus}/${u.total}</td>
        <td>${u.adil === null ? '<span class="lencana">awal</span>' : u.adil ? '<span class="lencana hijau">adil</span>' : `<span class="lencana merah" title="Mengubah: ${esc(u.ubah.join(', '))}">tidak adil</span>`}</td>
      </tr>${u.prediksi ? `<tr class="baris-prediksi"><td></td><td colspan="${m.variabel.length + m.keluaran.length + 2}">Prediksi: <i>${esc(u.prediksi)}</i></td></tr>` : ''}`).join('')}</tbody>
    </table></div>
    <p class="redup kecil">Sel berwarna = variabel yang diubah dari uji sebelumnya. Uji adil hanya mengubah satu variabel.</p></div>`;
}

function htmlGrafik(m) {
  const sim = SIM[m.id];
  const vx = sim.sumbuX.map(id => m.variabel.find(v => v.id === id));
  const ky = sim.sumbuY.map(id => m.keluaran.find(k => k.id === id));
  return `<div class="kartu"><div class="lab-kepala"><h3>📈 Grafik data</h3>
    <div class="pilih-sumbu"><label>X <select id="gX">${vx.map(v => `<option value="${v.id}">${esc(v.label)}</option>`).join('')}</select></label>
    <label>Y <select id="gY">${ky.map(k => `<option value="${k.id}">${esc(k.label)}</option>`).join('')}</select></label></div></div>
    <canvas id="grafik" class="grafik"></canvas>
    <p class="redup kecil">Titik hijau = uji adil, oranye = uji tidak adil. Hanya bandingkan titik yang variabel lainnya sama!</p></div>`;
}

function siapkanKanvas(cv, tinggi) {
  const gaya = getComputedStyle(cv.parentElement);
  const w = cv.parentElement.clientWidth - parseFloat(gaya.paddingLeft) - parseFloat(gaya.paddingRight);
  const dpr = window.devicePixelRatio || 1;
  cv.width = w * dpr; cv.height = tinggi * dpr;
  cv.style.width = w + 'px'; cv.style.height = tinggi + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W: w, H: tinggi };
}

function pasangLab(m, st) {
  const sim = SIM[m.id];
  const cv = $('#kanvas');
  let anim = null;
  const tinggiKanvas = () => (window.innerWidth < 640 ? 300 : 360) + (lab3 ? 60 : 0);
  // lukis(): satu pintu untuk menggambar lab. Pada tampilan 3D, #kanvas hanya memuat tulisan & bilah angka
  // (latarnya tembus), sedangkan bendanya digambar Tiga di #kanvas3d di belakangnya.
  let lab3 = null, kini = null, diubah = null;
  const hias3d = () => {
    const { v, h, p, piala } = kini, { ctx, W, H } = siapkanKanvas(cv, tinggiKanvas());
    lab3.ukuran(W, H);
    sim.tiga.hias(ctx, W, H, v, h, p, lab3.titik);
    const t = diubah && sim.tiga.titik(v)[diubah], q = t && lab3.titik(t[0], t[1], t[2]);
    if (q) { // label penunjuk pada benda yang baru saja diubah murid
      ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
      const l = ctx.measureText(t[3]).width / 2 + 10, x = jepit(q[0], l, W - l), y = jepit(q[1] - 26, 122, H - 44);
      ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(q[0], q[1]); ctx.stroke();
      ctx.fillStyle = '#0f766e'; ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, 7); ctx.fill();
      label(ctx, t[3], x, y, { ukuran: 11, tebal: true, rata: 'center', warna: '#fff', latar: '#0f766e' });
    }
    if (piala) benda(ctx, 'piala', 12, H - 28, 28, { ax: 0, ay: 1 });
  };
  const lukis = (h, p) => {
    const piala = p >= 1 && sim.kriteria(st.v, h).every(k => k.lulus); // semua kriteria terpenuhi
    kini = { v: { ...st.v }, h, p, piala };
    if (lab3) { lab3.cepat = p > 0 && p < 1; hias3d(); return; }
    const { ctx, W, H } = siapkanKanvas(cv, tinggiKanvas());
    sim.gambar(ctx, W, H, st.v, h, p);
    if (piala) benda(ctx, 'piala', 12, H - 6, 28, { ax: 0, ay: 1 });
  };
  const gambar = p => { lukis(sim.hitung(st.v), p); if (lab3) lab3.lukis(); };
  const aturTampilan = tiga => {
    const cv3 = $('#kanvas3d'); if (!cv3) return;
    if (lab3) { lab3.hancur(); lab3 = null; }
    // konteks WebGL tidak bisa dipakai ulang setelah dilepas, jadi kanvasnya diganti baru
    const baru = cv3.cloneNode(false); cv3.replaceWith(baru);
    if (tiga) lab3 = Tiga.pasang(baru, { ...sim.tiga, adegan: (g, waktu) => { if (kini) sim.tiga.adegan(g, kini.v, kini.h, kini.p, waktu); }, saatGerak: () => { if (kini) hias3d(); }, saatGagal: () => { lab3 = null; tandai(); gambar(samaDenganTerakhir() ? 1 : 0); } });
    tandai();
  };
  const tandai = () => {
    $('#kanvas3d').hidden = $('#alat3d').hidden = !lab3; $('#panggung').classList.toggle('mode-3d', !!lab3);
    if (!lab3) $('#petunjuk3d').hidden = true;
    $$('[data-tampil]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.tampil === '3d') === !!lab3)));
  };
  const tampilkanHasil = () => {
    const h = sim.hitung(st.v), krit = sim.kriteria(st.v, h);
    m.keluaran.forEach(k => { const el = $(`#hasilGrid [data-k="${k.id}"]`); if (el) el.textContent = tampilKeluaran(k, h[k.id]); });
    $('#cekKriteria').innerHTML = krit.map(k => `<span class="${k.lulus ? 'lulus' : 'gagal'}">${k.lulus ? '✔' : '✘'} ${esc(k.teks)} <small>(${esc(String(k.nilai).replace(/(\d)\.(\d)(?!\d\d)/g, '$1,$2'))})</small></span>`).join('');
  };
  const samaDenganTerakhir = () => { const u = st.uji[st.uji.length - 1]; return u && m.variabel.every(v => String(u.v[v.id]) === String(st.v[v.id])); };
  if (adaTiga(m)) { aturTampilan(pilihTiga()); if (lab3) { const t = $('#petunjuk3d'); t.hidden = false; setTimeout(() => { t.hidden = true; }, 7000); } pasangPutar(); }
  if (samaDenganTerakhir()) { gambar(1); tampilkanHasil(); } else gambar(0);
  $$('[data-v]').forEach(el => el.addEventListener('input', () => {
    const v = m.variabel.find(x => x.id === el.dataset.v);
    st.v[v.id] = v.tipe === 'range' ? +el.value : el.value;
    const lbl = $(`[data-nilai="${v.id}"]`); if (lbl) lbl.textContent = tampilVar(v, st.v[v.id]);
    $$('#hasilGrid [data-k]').forEach(b => { b.textContent = '—'; });
    $('#cekKriteria').innerHTML = '';
    diubah = v.id;
    simpan(); cancelAnimationFrame(anim); gambar(0);
  }));
  $('#bUji').onclick = () => {
    const h = sim.hitung(st.v);
    const krit = sim.kriteria(st.v, h);
    const sebelum = st.uji[st.uji.length - 1];
    const ubah = sebelum ? m.variabel.filter(v => String(sebelum.v[v.id]) !== String(st.v[v.id])).map(v => v.label) : [];
    const hBersih = Object.fromEntries(m.keluaran.map(k => [k.id, h[k.id]]));
    const uji = { no: st.uji.length + 1, v: { ...st.v }, h: hBersih, lulus: krit.filter(k => k.lulus).length, total: krit.length, adil: sebelum ? ubah.length <= 1 : null, ubah, prediksi: $('#prediksi').value.trim(), waktu: Date.now() };
    const info = $('#adilInfo');
    if (sebelum && ubah.length === 0) { info.hidden = false; info.className = 'adil-info kuning'; info.textContent = 'Rancangan sama persis dengan uji sebelumnya. Ubah satu variabel dulu.'; return; }
    st.uji.push(uji); simpan(); catatPartisipasi(m.id, 'uji');
    if (sim.suara) { try { sim.suara(st.v, h); } catch (e) { /* audio tidak tersedia */ } }
    info.hidden = false;
    if (!sebelum) { info.className = 'adil-info'; info.textContent = 'Uji pertama tercatat sebagai data awal (pembanding).'; }
    else if (uji.adil) { info.className = 'adil-info hijau'; info.textContent = `✔ Uji adil: kamu hanya mengubah ${ubah[0]}.`; }
    else { info.className = 'adil-info merah'; info.textContent = `⚠ Kamu mengubah ${ubah.length} variabel sekaligus (${ubah.join(', ')}). Penyebab perubahan hasil jadi sulit dipastikan.`; }
    $('#prediksi').value = '';
    const b = $('#bUji'); b.disabled = true; diubah = null;
    const mulai = performance.now(), durasi = lab3 && sim.tiga.lama ? sim.tiga.lama(h) : 2400;
    const langkahAnim = (t) => {
      const p = Math.min(1, (t - mulai) / durasi);
      lukis(h, p);
      if (p < 1) anim = requestAnimationFrame(langkahAnim);
      else {
        b.disabled = false;
        tampilkanHasil();
        $('#tabelUji').innerHTML = htmlTabelUji(m, st);
        pasangHapusUji(m, st);
        gambarGrafik(m, st);
        perbaruiStepper(m, st);
        const sampingUji = $$('.kolom-samping .kartu.kecil p')[0];
        if (sampingUji) sampingUji.innerHTML = `<b>${st.uji.length}</b> uji · <b>${st.uji.filter(u => u.adil === true).length}</b> uji adil`;
        konteksLokal.uji = st.uji;
      }
    };
    anim = requestAnimationFrame(langkahAnim);
  };
  const bDengar = $('#bDengar');
  if (bDengar) bDengar.onclick = () => { try { sim.suara(st.v, sim.hitung(st.v)); } catch (e) { toast('Suara tidak dapat diputar di perangkat ini', 'peringatan'); } };
  pasangHapusUji(m, st);
  pasangGrafik(m, st);
  const ukur = () => { if (!$('#bUji').disabled) gambar(samaDenganTerakhir() ? 1 : 0); gambarGrafik(m, st); }; // saat animasi uji, bingkai berikutnya sudah memakai ukuran baru
  // gambar ilustrasi dimuat bertahap: gambar ulang kanvas saat tiba (kecuali sedang animasi)
  const asetTiba = () => { const b = $('#bUji'); if (b && !b.disabled) gambar(samaDenganTerakhir() ? 1 : 0); };
  window.addEventListener('resize', ukur);
  window.addEventListener('aset-sim', asetTiba);
  bersihkan.push(() => { window.removeEventListener('resize', ukur); window.removeEventListener('aset-sim', asetTiba); cancelAnimationFrame(anim); if (lab3) { lab3.hancur(); lab3 = null; } });

  // memutar maket: geser mendatar (jari) atau ke segala arah (tetikus), tombol panah saat kanvas terpilih.
  // Geseran jari ke atas/bawah tetap menggulir halaman (touch-action: pan-y).
  function pasangPutar() {
    let asal = null;
    cv.addEventListener('pointerdown', e => { if (lab3 && e.button === 0) { asal = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* penunjuk sudah lepas */ } } });
    cv.addEventListener('pointermove', e => {
      if (!asal || !lab3) return;
      lab3.geser(e.clientX - asal[0], e.pointerType === 'touch' ? 0 : e.clientY - asal[1]); asal = [e.clientX, e.clientY]; $('#petunjuk3d').hidden = true;
    });
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { asal = null; }));
    cv.tabIndex = 0;
    cv.addEventListener('keydown', e => { const g = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (g && lab3) { e.preventDefault(); lab3.geser(...g); $('#petunjuk3d').hidden = true; } });
    $$('[data-kam]').forEach(b => b.onclick = () => { if (!lab3) return; if (b.dataset.kam === 'ulang') lab3.ulang(); else lab3.perbesar(b.dataset.kam === 'besar' ? 1.35 : 1 / 1.35); });
    $$('[data-tampil]').forEach(b => b.onclick = () => {
      if ($('#bUji').disabled) return; // tunggu animasi uji selesai
      const tiga = b.dataset.tampil === '3d'; if (tiga === !!lab3) return;
      try { localStorage.setItem(KUNCI_TAMPILAN, b.dataset.tampil); } catch (e) { /* pilihan tidak tersimpan */ }
      aturTampilan(tiga); if (tiga && !lab3) toast('Tampilan 3D tidak didukung perangkat ini', 'peringatan');
      gambar(samaDenganTerakhir() ? 1 : 0);
    });
  }
}

function pasangHapusUji(m, st) {
  const b = $('#bHapusUji');
  if (b) b.onclick = () => {
    if (!confirm('Hapus semua data uji misi ini?')) return;
    st.uji = []; simpan(); kirimJejak(m.id); rute();
  };
}

function pasangGrafik(m, st) {
  const gx = $('#gX'), gy = $('#gY');
  if (!gx) return;
  gx.onchange = gy.onchange = () => gambarGrafik(m, st);
  gambarGrafik(m, st);
  pasangHapusUji(m, st);
  if (!$('#kanvas')) {
    const ukur = () => gambarGrafik(m, st);
    window.addEventListener('resize', ukur);
    bersihkan.push(() => window.removeEventListener('resize', ukur));
  }
}

function gambarGrafik(m, st) {
  const cv = $('#grafik'); if (!cv) return;
  const { ctx, W, H } = siapkanKanvas(cv, 240);
  const vx = m.variabel.find(v => v.id === $('#gX').value), ky = m.keluaran.find(k => k.id === $('#gY').value);
  const tt = st.uji.map(u => ({ x: +u.v[vx.id], y: +u.h[ky.id], u })).filter(t => isFinite(t.x) && isFinite(t.y));
  const kiri = 56, bawah = H - 34, atas = 14, kanan = W - 14;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(kiri, atas); ctx.lineTo(kiri, bawah); ctx.lineTo(kanan, bawah); ctx.stroke();
  label(ctx, `${vx.label}${vx.satuan ? ` (${vx.satuan})` : ''}`, (kiri + kanan) / 2, H - 10, { rata: 'center', ukuran: 11, warna: '#475569' });
  ctx.save(); ctx.translate(12, (atas + bawah) / 2); ctx.rotate(-Math.PI / 2);
  label(ctx, `${ky.label}${ky.satuan ? ` (${ky.satuan})` : ''}`, 0, 0, { rata: 'center', ukuran: 11, warna: '#475569' }); ctx.restore();
  if (!tt.length) { label(ctx, 'Belum ada data', (kiri + kanan) / 2, (atas + bawah) / 2, { rata: 'center', warna: '#94a3b8' }); return; }
  // variabel pilihan berisi angka (mis. resistor 0/22/47 Ω) tidak punya min/maks → ambil dari daftar pilihannya
  const angkaOpsi = vx.tipe === 'select' ? opsiVar(vx).map(o => +o[0]).filter(isFinite) : [];
  const x0 = vx.min ?? Math.min(...angkaOpsi), x1 = vx.max ?? Math.max(...angkaOpsi);
  const langkahRapi = x => { const e = 10 ** Math.floor(Math.log10(x)); return [1, 2, 2.5, 5, 10].map(k => k * e).find(k => k >= x); };
  const y0 = Math.min(0, ...tt.map(t => t.y));
  const y1 = y0 + 4 * langkahRapi(Math.max((Math.max(...tt.map(t => t.y)) - y0) * 1.05, 1e-6) / 4);
  const px = x => kiri + (x - x0) / (x1 - x0 || 1) * (kanan - kiri - 10) + 5;
  const py = y => bawah - (y - y0) / (y1 - y0) * (bawah - atas);
  for (let i = 0; i <= 4; i++) {
    const yv = y0 + (y1 - y0) * i / 4;
    label(ctx, yv >= 1000 ? Math.round(yv / 1000) + 'rb' : bulat(yv, 1).toLocaleString('id-ID'), kiri - 6, py(yv), { rata: 'right', ukuran: 10, warna: '#64748b' });
    ctx.strokeStyle = '#f1f5f9'; ctx.beginPath(); ctx.moveTo(kiri + 1, py(yv)); ctx.lineTo(kanan, py(yv)); ctx.stroke();
  }
  [x0, (x0 + x1) / 2, x1].forEach(xv => label(ctx, String(bulat(xv, 1)).replace('.', ','), px(xv), bawah + 10, { rata: 'center', ukuran: 10, warna: '#64748b' }));
  tt.forEach(t => {
    ctx.fillStyle = t.u.adil === false ? '#f97316' : '#16a34a';
    ctx.beginPath(); ctx.arc(px(t.x), py(t.y), 6, 0, 7); ctx.fill();
    label(ctx, String(t.u.no), px(t.x) + 8, py(t.y) - 8, { ukuran: 10, warna: '#0f172a' });
  });
}

/* ---------------- Konteks untuk tutor ---------------- */
function konteksMisi(m, st, L) {
  const baris = [];
  baris.push(`Misi: ${m.judul} (${m.kelas}).`);
  baris.push(`Masalah: ${polos(m.kisah)}`);
  baris.push(`Kriteria: ${m.kriteria.join('; ')}. Kendala: ${m.kendala.join('; ')}.`);
  baris.push(`Konsep kunci (untuk acuan tutor, jangan dibacakan utuh): ${polos(m.konsepRingkas || m.konsep)}`);
  baris.push(`Murid sedang di Langkah ${L.no} "${L.judul}" (EDP: ${L.edp}). Arahan: ${L.arahan}`);
  const isianLangkah = L.isian.map(f => `- ${f.label} → ${st.isian[f.id] ? `"${st.isian[f.id]}"` : '(belum diisi)'}`).join('\n');
  baris.push(`Isian murid di langkah ini:\n${isianLangkah}`);
  if (L.id !== 'hipotesis' && st.isian.hipotesis) baris.push(`Hipotesis murid: "${st.isian.hipotesis}" (variabel bebas: ${st.isian.vbebas || '-'}; terikat: ${st.isian.vterikat || '-'}).`);
  if (st.uji.length) {
    baris.push('Data uji murid (terbaru di akhir):');
    st.uji.slice(-8).forEach(u => {
      baris.push(`Uji ${u.no}: ${m.variabel.map(v => `${v.label}=${tampilVar(v, u.v[v.id])}`).join(', ')} → ${m.keluaran.map(k => `${k.label}=${tampilKeluaran(k, u.h[k.id])}`).join(', ')}; kriteria terpenuhi ${u.lulus}/${u.total}; ${u.adil === null ? 'uji awal' : u.adil ? 'uji adil' : `TIDAK adil (mengubah ${u.ubah.join(', ')})`}${u.prediksi ? `; prediksi murid: "${u.prediksi}"` : ''}.`);
    });
  } else baris.push('Murid belum melakukan uji di laboratorium maya.');
  if (L.id === 'nyata') {
    const N = NYATA[m.id], ny = st.nyata || { cek: {}, uji: [] };
    const acuan = ujiTerbaik(st);
    baris.push('MURID SEDANG MEMBUAT & MENGUJI PROTOTIPE NYATA (bukan simulasi).');
    baris.push(`Aturan keselamatan wajib misi ini: ${N.keselamatan.join(' | ')}`);
    baris.push(`Alat & bahan yang disarankan: ${N.alat.join('; ')}`);
    baris.push(`Panduan langkah kerja dari aplikasi (acuan tutor): ${N.langkah.map((l, i) => `${i + 1}) ${l}`).join(' ')}`);
    const R = (ny.rencana || []).filter(x => x.teks.trim());
    baris.push(R.length ? `RENCANA LANGKAH KERJA YANG DISUSUN MURID (milik murid, tinjau yang ini): ${R.map((x, i) => `${i + 1}) ${x.teks}`).join(' ')}` : 'Murid belum menyusun rencana langkah kerja sendiri.');
    if (acuan) baris.push(`Takaran praktis dari uji simulasi terbaik (uji ${acuan.no}): ${N.takaran(acuan.v).join(' ')}`);
    baris.push(`Masalah umum & arah petunjuk (untuk tutor): ${N.masalah.map(q => `${q.gejala}: ${q.petunjuk.join(' ')}`).join(' || ')}`);
    if (ny.uji.length) {
      baris.push('Data uji nyata murid:');
      ny.uji.forEach(u => {
        const a = st.uji.find(x => x.no === u.acuan);
        baris.push(`Uji nyata ${u.no}: ${N.ukur.map(k => `${k.label}=${tampilUkur(k, u.nilai[k.id])}${k.sim && a ? ` (prediksi simulasi ${tampilUkur(k, a.h[k.sim])})` : ''}`).join(', ')}${u.catatan ? `; catatan: "${u.catatan}"` : ''}.`);
      });
    } else baris.push('Murid belum mencatat hasil uji nyata.');
  }
  return baris.join('\n');
}

let KONTEKS_TUTOR = { jenis: 'umum' };
function setKonteksTutor(k) {
  KONTEKS_TUTOR = k;
  if (k.jenis === 'misi') konteksLokal = { langkah: k.L, misi: k.m, uji: ms(k.m.id).uji };
  else konteksLokal = { langkah: null, misi: null, uji: [] };
  const sub = $('#tutorSub');
  if (sub) sub.textContent = k.jenis === 'misi' ? `${k.m.judul} · Langkah ${k.L.no}` : k.jenis === 'kuis' ? 'Uji Nalar' : k.jenis === 'tes' ? 'Mode Tes — Kak Nala istirahat dulu' : 'Tanya apa saja tentang IPA';
  gambarChat();
}
function kunciChat() { return KONTEKS_TUTOR.jenis === 'misi' ? 'misi-' + KONTEKS_TUTOR.m.id : KONTEKS_TUTOR.jenis; }
function teksKonteks() {
  const k = KONTEKS_TUTOR;
  if (k.jenis === 'misi') return konteksMisi(k.m, ms(k.m.id), k.L);
  if (k.jenis === 'kuis') return `Murid sedang mengerjakan "Uji Nalar": soal pilihan ganda tentang berpikir kritis dalam IPA (mengevaluasi klaim/hoaks, variabel, korelasi vs sebab-akibat, membaca grafik, kesimpulan berbasis bukti).${k.soal ? `\nSoal yang ditanyakan: ${k.soal}` : ''}`;
  return 'Murid membuka Kak Nala dari halaman umum aplikasi NalarSTEM (pembelajaran IPA berbasis STEM untuk SMP). Bantu pertanyaan IPA-nya secara Sokratik dan sarankan ia mencoba Misi STEM di menu Misi (jangan mengarang nama misi).';
}

/* ---------------- Laci AI Tutor ---------------- */
function gambarChat() {
  const box = $('#chatIsi'); if (!box) return;
  const riwayat = S.chat[kunciChat()] || [];
  if (!riwayat.length) {
    box.innerHTML = `<div class="gelembung nala">Hai${S.profil.nama ? ' ' + esc(S.profil.nama.split(' ')[0]) : ''}! Aku <b>Kak Nala</b> 👋 Aku tidak akan memberi jawaban langsung, tapi aku akan menemanimu berpikir lewat pertanyaan. Mau mulai dari mana?</div>`;
  } else {
    box.innerHTML = riwayat.map((r, i) => `<div class="gelembung ${r.peran === 'model' ? 'nala' : 'siswa'}">${r.peran === 'model' ? mdLite(r.teks) : esc(r.teks)}${r.peran === 'model' && typeof bisaSuara === 'function' && bisaSuara() ? `<button type="button" class="bacakan" data-bacakan="${i}" aria-label="Bacakan jawaban ini" title="Bacakan">🔊</button>` : ''}${r.memori ? '<small class="tanda-lokal">🧠 dari memori Kak Nala</small>' : r.lokal ? '<small class="tanda-lokal">tutor lokal</small>' : ''}</div>`).join('');
  }
  box.scrollTop = box.scrollHeight;
  const c = bacaAI();
  const st = $('#tutorStatus');
  const terakhir = [...riwayat].reverse().find(r => r.peran === 'model');
  const lokal = c.sumber === 'lokal' || (terakhir && (terakhir.lokal || terakhir.memori));
  if (st) { st.textContent = c.sumber === 'lokal' ? 'Tutor lokal' : terakhir && terakhir.memori ? 'Memori (AI belum tersambung)' : lokal ? 'AI belum tersambung' : 'AI Gemini'; st.className = 'status-ai ' + (lokal ? 'lokal' : ''); }
}

function bukaTutor(pesanAwal, tingkat) {
  if (document.body.classList.contains('mode-tes')) { toast('Selama tes, Kak Nala tidak tersedia. Kerjakan sendiri, ya!'); return; }
  document.body.classList.add('tutor-buka');
  gambarChat();
  if (pesanAwal) kirimChat(pesanAwal, tingkat, true);
  else setTimeout(() => $('#chatMasuk').focus(), 150);
}
function tutupTutor() { document.body.classList.remove('tutor-buka'); }

let sedangKirim = false;
async function kirimChat(teks, tingkat = 1, otomatis = false) {
  teks = (teks || '').trim();
  if (!teks || sedangKirim) return;
  sedangKirim = true;
  const k = kunciChat();
  S.chat[k] = S.chat[k] || [];
  S.chat[k].push({ peran: 'user', teks, otomatis: otomatis || undefined });
  if (KONTEKS_TUTOR.jenis === 'misi') catatPartisipasi(KONTEKS_TUTOR.m.id, otomatis ? 'tombol' : 'tanya');
  gambarChat();
  const box = $('#chatIsi');
  box.insertAdjacentHTML('beforeend', '<div class="gelembung nala mengetik"><span></span><span></span><span></span></div>');
  box.scrollTop = box.scrollHeight;
  // Pengingat di pesan terakhir: model cadangan (lite) lebih patuh pada instruksi yang paling dekat dengan pertanyaan
  const riwayat = S.chat[k].map((r, i, a) => ({ peran: r.peran, teks: i === a.length - 1 ? `[Tingkat petunjuk: ${tingkat}] [Pengingat untuk Kak Nala: jangan sebut jawaban/nama/istilah/rumusnya, tuntun dengan pertanyaan balik. Kecuali: bila murid sudah menebak/menyebut jawaban yang tepat, benarkan dan puji; dan soal keselamatan] ${r.teks}` : r.teks }));
  const K = KONTEKS_TUTOR;
  const info = { misi: K.jenis === 'misi' ? K.m.id : K.jenis, langkah: K.jenis === 'misi' ? K.L.id : '', pertanyaan: teks };
  // Mode suara: jawaban lebih ringkas agar suara Kak Nala cepat dibuat dan enak didengar
  const suaraAktif = typeof modeSuara !== 'undefined' && modeSuara;
  const konteks = teksKonteks() + (suaraAktif ? '\n\nMODE SUARA: jawabanmu akan DIBACAKAN dengan suara kepada murid. Balas maksimal 40 kata dalam 2–3 kalimat pendek yang enak didengar, tanpa daftar berpoin, tanpa simbol atau rumus rumit. Tetap Sokratik: jangan sebut jawabannya, akhiri dengan TEPAT SATU pertanyaan pemantik yang menuntun.' : '');
  const hasil = await tutorBalas(konteks, S.profil.nama, riwayat, info);
  S.chat[k].push({ peran: 'model', teks: hasil.teks, lokal: hasil.sumber === 'lokal', memori: hasil.sumber === 'memori' });
  if (S.chat[k].length > 40) S.chat[k] = S.chat[k].slice(-40);
  simpan(); gambarChat();
  if (typeof setelahBalasNala === 'function') setelahBalasNala(hasil.teks);
  if (hasil.galat) toast(hasil.sumber === 'memori' ? 'AI tidak tersambung — Kak Nala menjawab dari memori' : 'AI tidak tersambung: ' + hasil.galat, 'peringatan');
  sedangKirim = false;
}

function pasangTutor() {
  $('#fabTutor').onclick = () => bukaTutor();
  $('#tutupTutor').onclick = tutupTutor;
  $('#latarTutor').onclick = tutupTutor;
  $('#fChat').onsubmit = e => { e.preventDefault(); const t = $('#chatMasuk').value; $('#chatMasuk').value = ''; kirimChat(t, 1); };
  $('#chatMasuk').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#fChat').requestSubmit(); } });
  $$('.chip-cepat button').forEach(b => b.onclick = () => kirimChat(b.dataset.pesan, +b.dataset.tingkat, true));
  $('#bBersihChat').onclick = () => { if (confirm('Hapus percakapan ini?')) { S.chat[kunciChat()] = []; simpan(); gambarChat(); } };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupTutor(); });
  if (typeof pasangSuara === 'function') pasangSuara();
}

/* ---------------- Uji Nalar ---------------- */
function acak(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

function halUjiNalar() {
  setKonteksTutor({ jenis: 'kuis' });
  const K = S.kuis;
  if (!K.urutan || K.urutan.length !== UJI_NALAR.length) { K.urutan = UJI_NALAR.map(() => acak([0, 1, 2, 3])); simpan(); }
  const benar = UJI_NALAR.filter((q, i) => K.jawab[i] === 0).length;
  APP.innerHTML = `<div class="spanduk-hal">${gambar('uji-nalar.jpg', '')}</div><h1 class="judul-hal">Uji Nalar</h1>
  <p class="redup">${UJI_NALAR.length} soal tentang cara ilmuwan berpikir: menilai klaim, membaca data, dan menarik kesimpulan. Pilih jawaban paling tepat, lalu tekan <b>Periksa</b>.</p>
  ${K.diperiksa ? `<div class="kartu skor-kuis"><span><b>Skormu: ${benar}/${UJI_NALAR.length}</b> · nilai ${Math.round(benar / UJI_NALAR.length * 100)}</span><button class="tombol" id="bUlangKuis">Ulangi dengan urutan baru</button></div>` : ''}
  <div class="daftar-soal">${UJI_NALAR.map((q, i) => {
    const I = INDIKATOR.find(x => x.id === q.ind);
    return `<div class="kartu soal ${K.diperiksa ? (K.jawab[i] === 0 ? 'benar' : 'salah') : ''}">
      <div class="soal-kepala"><span class="nomor">${i + 1}</span><span class="ind-tag"><span style="--c:${I.warna}">${I.nama}</span></span></div>
      <p>${esc(q.soal)}</p>
      <div class="opsi">${K.urutan[i].map(o => `<label class="${K.diperiksa && o === 0 ? 'kunci' : ''} ${K.diperiksa && K.jawab[i] === o && o !== 0 ? 'keliru' : ''}">
        <input type="radio" name="q${i}" value="${o}" ${K.jawab[i] === o ? 'checked' : ''} ${K.diperiksa ? 'disabled' : ''}><span>${esc(q.opsi[o])}</span></label>`).join('')}</div>
      ${K.diperiksa ? `<div class="bahas"><b>Pembahasan:</b> ${esc(q.bahas)}<button class="tombol kecil" data-tanya="${i}">💬 Diskusikan dengan Kak Nala</button></div>` : ''}
    </div>`;
  }).join('')}</div>
  ${K.diperiksa ? '' : '<p class="galat" id="galatKuis" hidden></p><button class="tombol utama" id="bPeriksaKuis">Periksa jawaban</button>'}`;
  $$('.opsi input').forEach(r => r.onchange = () => { K.jawab[+r.name.slice(1)] = +r.value; simpan(); const g = $('#galatKuis'); if (g) g.hidden = true; });
  const bp = $('#bPeriksaKuis');
  if (bp) bp.onclick = () => {
    const kosong = UJI_NALAR.map((q, i) => i).filter(i => K.jawab[i] === undefined);
    if (kosong.length) { const g = $('#galatKuis'); g.textContent = `Masih ada ${kosong.length} soal yang belum dijawab (nomor ${kosong.map(i => i + 1).join(', ')}).`; g.hidden = false; return; }
    K.diperiksa = true; simpan();
    catatUjiNalar(UJI_NALAR.filter((q, i) => K.jawab[i] === 0).length, UJI_NALAR.length);
    halUjiNalar();
  };
  const bu = $('#bUlangKuis');
  if (bu) bu.onclick = () => { S.kuis = { jawab: {}, diperiksa: false, urutan: null }; simpan(); halUjiNalar(); };
  $$('[data-tanya]').forEach(b => b.onclick = () => {
    const i = +b.dataset.tanya, q = UJI_NALAR[i];
    setKonteksTutor({ jenis: 'kuis', soal: `${q.soal} | Jawaban benar: ${q.opsi[0]} | Pembahasan: ${q.bahas}` });
    bukaTutor(`Soal nomor ${i + 1}: aku memilih "${q.opsi[K.jawab[i]]}". ${K.jawab[i] === 0 ? 'Jawabanku benar, tapi bantu aku memahami lebih dalam alasannya.' : 'Jawabanku keliru. Bantu aku memahami di mana letak kekeliruan cara berpikirku.'}`, 2);
  });
}

/* ---------------- Portofolio ---------------- */
function rataIndikator() {
  const kumpul = Object.fromEntries(INDIKATOR.map(i => [i.id, []]));
  Object.values(S.misi).forEach(st => Object.values(st.nilai || {}).forEach(n => Object.entries(n.skor || {}).forEach(([id, s]) => kumpul[id] && kumpul[id].push(s))));
  return Object.fromEntries(Object.entries(kumpul).map(([id, a]) => [id, a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0]));
}

function halPortofolio() {
  setKonteksTutor({ jenis: 'umum' });
  const rata = rataIndikator();
  const K = S.kuis;
  const benar = UJI_NALAR.filter((q, i) => K.jawab[i] === 0).length;
  const semuaUji = Object.values(S.misi).flatMap(s => s.uji || []);
  const nonAwal = semuaUji.filter(u => u.adil !== null);
  const persenAdil = nonAwal.length ? Math.round(nonAwal.filter(u => u.adil).length / nonAwal.length * 100) : null;
  APP.innerHTML = `<div class="kepala-porto">
    <div class="spanduk-hal no-print">${gambar('portofolio.jpg', '')}</div>
    <div><h1 class="judul-hal">Portofolio Berpikir Kritis</h1>
    <p class="redup">${S.profil.nama ? `<b>${esc(S.profil.nama)}</b>${S.profil.kelas ? ' · Kelas ' + esc(S.profil.kelas) : ''}` : 'Isi namamu di Beranda agar tercetak di sini.'} · dicetak ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</p></div>
    <div class="aksi-porto no-print"><button class="tombol utama" onclick="window.print()">🖨️ Cetak / simpan PDF</button><button class="tombol" id="bSalin">📋 Salin ringkasan</button></div>
  </div>
  <div class="grid-porto">
    <div class="kartu"><h3>Profil indikator (rata-rata rubrik 1–4)</h3><canvas id="radar" class="radar"></canvas></div>
    <div class="kartu">
      <h3>Ringkasan</h3>
      <div class="statistik">
        <div><b>${MISI.filter(m => kemajuan(m) === LANGKAH.length).length}/${MISI.length}</b><small>Misi selesai</small></div>
        <div><b>${semuaUji.length}</b><small>Uji dilakukan</small></div>
        <div><b>${persenAdil === null ? '—' : persenAdil + '%'}</b><small>Uji adil</small></div>
        <div><b>${K.diperiksa ? `${benar}/${UJI_NALAR.length}` : '—'}</b><small>Uji Nalar</small></div>
      </div>
      <table class="tabel ringkas">${INDIKATOR.map(i => `<tr><td><span class="titik-warna" style="background:${i.warna}"></span>${i.nama}</td><td>${rata[i.id] ? bulat(rata[i.id], 1).toString().replace('.', ',') : '—'}</td><td class="redup">${rata[i.id] ? tingkatNama(Math.round(rata[i.id])) : 'belum dinilai'}</td></tr>`).join('')}</table>
    </div>
  </div>
  ${MISI.map(m => {
    const st = S.misi[m.id];
    if (!st) return '';
    const t = ujiTerbaik(st);
    return `<div class="kartu porto-misi" style="--aksen:${m.warna}">
      <h3>${m.ikon} ${esc(m.judul)} <span class="redup kecil">· ${kemajuan(m)}/${LANGKAH.length} langkah</span>${st.uji.length ? `<button type="button" class="tombol kecil no-print tombol-presentasi" data-presentasi="${m.id}">🎤 Presentasi</button>` : ''}</h3>
      ${t ? `<p><b>Rancangan terbaik:</b> uji ke-${t.no}, memenuhi ${t.lulus}/${t.total} kriteria (${m.variabel.map(v => `${v.label.toLowerCase()} ${tampilVar(v, t.v[v.id])}`).join(', ')}).</p>` : ''}
      ${st.nyata && st.nyata.uji.length ? `<div class="porto-nyata"><p><b>🔧 Prototipe nyata:</b> ${st.nyata.uji.length} kali uji.</p>${htmlTabelNyata(m, st).replace(/<td><button[^>]*data-hapus-nyata[^>]*>.*?<\/button><\/td>/g, '<td></td>')}</div>` : ''}
      ${LANGKAH.map(L => {
        const ada = L.isian.some(f => st.isian[f.id]);
        if (!ada) return '';
        const n = st.nilai[L.id];
        return `<details open><summary>Langkah ${L.no}: ${L.judul}${n ? ` — ${Object.entries(n.skor).map(([id, s]) => `${INDIKATOR.find(x => x.id === id).nama} ${s}`).join(', ')}` : ''}</summary>
          ${L.isian.map(f => st.isian[f.id] ? `<p class="jawab"><small>${esc(f.label)}</small>${esc(st.isian[f.id])}</p>` : '').join('')}</details>`;
      }).join('')}
    </div>`;
  }).join('') || '<div class="kartu kosong">' + gambar('kosong.jpg', '', 'kosong-gambar') + '<p class="redup">Belum ada misi yang dikerjakan. <a href="#/misi">Mulai misi pertamamu →</a></p></div>'}
  <p class="kredit-cetak">NalarSTEM · Dikembangkan oleh PakBay07 — spentribes</p>
  <div class="no-print zona-bahaya"><button class="tombol bahaya" id="bReset">Hapus semua data belajarku</button></div>`;
  gambarRadar($('#radar'), rata);
  $$('[data-presentasi]').forEach(b => b.onclick = () => bukaPresentasi(MISI.find(m => m.id === b.dataset.presentasi), ms(b.dataset.presentasi)));
  $('#bSalin').onclick = () => {
    const teks = [`Portofolio NalarSTEM — ${S.profil.nama || '(tanpa nama)'} ${S.profil.kelas || ''}`,
      ...INDIKATOR.map(i => `${i.nama}: ${rata[i.id] ? bulat(rata[i.id], 1) : '-'}`),
      ...MISI.map(m => `${m.judul}: ${kemajuan(m)}/${LANGKAH.length} langkah, ${(S.misi[m.id]?.uji || []).length} uji`),
      `Uji adil: ${persenAdil ?? '-'}%`, `Uji Nalar: ${K.diperiksa ? benar + '/' + UJI_NALAR.length : '-'}`].join('\n');
    navigator.clipboard.writeText(teks).then(() => toast('Ringkasan disalin — tempel ke guru/grup kelas'), () => toast('Gagal menyalin', 'peringatan'));
  };
  $('#bReset').onclick = () => {
    if (!confirm('Semua jawaban, data uji, nilai, dan percakapan akan dihapus dari perangkat ini. Lanjutkan?')) return;
    const profil = S.profil;
    S = { profil, misi: {}, kuis: { jawab: {}, diperiksa: false, urutan: null }, chat: {} };
    simpan(); toast('Data dihapus'); halPortofolio();
  };
  const ukur = () => gambarRadar($('#radar'), rata);
  window.addEventListener('resize', ukur);
  bersihkan.push(() => window.removeEventListener('resize', ukur));
}

function gambarRadar(cv, rata) {
  if (!cv) return;
  const g = getComputedStyle(cv.parentElement);
  const W = Math.min(cv.parentElement.clientWidth - parseFloat(g.paddingLeft) - parseFloat(g.paddingRight), 420);
  const dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = W * 0.86 * dpr; cv.style.width = W + 'px'; cv.style.height = W * 0.86 + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const H = W * 0.86, cx = W / 2, cy = H / 2 + 4, R = Math.min(W, H) * 0.32;
  const sudut = i => -Math.PI / 2 + i * Math.PI * 2 / INDIKATOR.length;
  for (let lv = 1; lv <= 4; lv++) {
    ctx.beginPath();
    INDIKATOR.forEach((_, i) => ctx.lineTo(cx + Math.cos(sudut(i)) * R * lv / 4, cy + Math.sin(sudut(i)) * R * lv / 4));
    ctx.closePath(); ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.beginPath();
  INDIKATOR.forEach((ind, i) => ctx.lineTo(cx + Math.cos(sudut(i)) * R * rata[ind.id] / 4, cy + Math.sin(sudut(i)) * R * rata[ind.id] / 4));
  ctx.closePath(); ctx.fillStyle = 'rgba(13,148,136,.22)'; ctx.fill(); ctx.strokeStyle = '#0d9488'; ctx.lineWidth = 2.5; ctx.stroke();
  INDIKATOR.forEach((ind, i) => {
    const x = cx + Math.cos(sudut(i)) * R * rata[ind.id] / 4, y = cy + Math.sin(sudut(i)) * R * rata[ind.id] / 4;
    ctx.fillStyle = ind.warna; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
    const lx = cx + Math.cos(sudut(i)) * (R + 26), ly = cy + Math.sin(sudut(i)) * (R + 18);
    label(ctx, ind.nama, lx, ly, { rata: Math.abs(Math.cos(sudut(i))) < 0.2 ? 'center' : Math.cos(sudut(i)) > 0 ? 'left' : 'right', ukuran: 11, warna: ind.warna, tebal: true });
  });
}

/* ---------------- Panduan guru ---------------- */
// halGuru() (Buku Panduan Guru) ada di js/panduan.js

/* ---------------- Kurasi memori Kak Nala (guru) ---------------- */
const SANDI_GURU = 'nalarstem-guru';
let filterKurasi = { status: 'baru', filterMisi: '', filterJenis: '', cari: '', lewati: 0 };

function sandiGuru() { try { return sessionStorage.getItem(SANDI_GURU) || ''; } catch (e) { return ''; } }
function setSandiGuru(s) { try { if (s) sessionStorage.setItem(SANDI_GURU, s); else sessionStorage.removeItem(SANDI_GURU); } catch (e) { /* abaikan */ } }
function namaMisi(id) { const m = MISI.find(x => x.id === id); return m ? `${m.ikon} ${m.judul}` : id === 'kuis' ? '🧩 Uji Nalar' : '💬 Umum'; }
function namaLangkah(id) { const L = LANGKAH.find(x => x.id === id); return L ? `Langkah ${L.no}: ${L.judul}` : ''; }

function halKurasi() {
  if (location.protocol === 'file:') { APP.innerHTML = '<h1 class="judul-hal">Kurasi Memori</h1><p class="peringatan">Kurasi memori memerlukan server — buka aplikasi lewat alamat web.</p>'; return; }
  if (!sandiGuru()) {
    APP.innerHTML = `<h1 class="judul-hal">🔐 Kurasi Memori Kak Nala</h1>
    <div class="kartu prosa" style="max-width:520px">
      <p>Halaman ini khusus guru. Di sini guru memeriksa tanya-jawab yang direkam dari AI: menyetujui yang baik (akan diutamakan saat AI tidak tersedia), mengedit, atau menolak yang kurang tepat.</p>
      <form id="fSandi" class="baris-form"><input type="password" id="sandiGuru" placeholder="Sandi guru" autocomplete="current-password" required><button class="tombol utama">Masuk</button></form>
      <p class="galat" id="galatSandi" hidden></p>
    </div>`;
    $('#fSandi').onsubmit = async e => {
      e.preventDefault();
      const s = $('#sandiGuru').value, g = $('#galatSandi'); g.hidden = true;
      try {
        const d = await memoriApi({ aksi: 'guru_cek', sandi: s }, 15000);
        if (!d.ok) { g.textContent = 'Sandi salah.'; g.hidden = false; return; }
        setSandiGuru(s); halKurasi();
      } catch (err) { g.textContent = 'Tidak bisa menghubungi server: ' + err.message; g.hidden = false; }
    };
    return;
  }
  const f = filterKurasi;
  APP.innerHTML = `<div class="kepala-porto"><h1 class="judul-hal">🧠 Kurasi Memori Kak Nala</h1>
    <div class="aksi-porto"><button class="tombol" id="bKeluarGuru">Keluar</button></div></div>
  <div class="kartu"><div class="statistik" id="statMemori"><div><b>…</b><small>Total</small></div></div>
    <p class="redup kecil">Jawaban <b>disetujui</b> diutamakan saat AI tidak tersedia. Jawaban <b>baru</b> tetap bisa dipakai (prioritas lebih rendah); yang <b>ditolak</b> tidak pernah dipakai. Jawaban yang merujuk data uji murid tertentu sebaiknya dirapikan dulu agar berlaku umum.</p></div>
  <div class="kartu filter-memori">
    <label class="ctl"><span>Status</span><select id="kStatus">${[['baru', 'Baru (perlu diperiksa)'], ['disetujui', 'Disetujui'], ['ditolak', 'Ditolak'], ['', 'Semua']].map(([v, n]) => `<option value="${v}" ${f.status === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="ctl"><span>Misi</span><select id="kMisi"><option value="">Semua misi</option>${[...MISI.map(m => m.id), 'kuis', 'umum'].map(id => `<option value="${id}" ${f.filterMisi === id ? 'selected' : ''}>${esc(namaMisi(id))}</option>`).join('')}</select></label>
    <label class="ctl"><span>Jenis</span><select id="kJenis">${[['', 'Semua'], ['chat', 'Tanya-jawab'], ['nilai', 'Penilaian']].map(([v, n]) => `<option value="${v}" ${f.filterJenis === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="ctl"><span>Cari kata</span><input id="kCari" value="${esc(f.cari)}" placeholder="mis. tekanan"></label>
  </div>
  <div id="daftarMemori"><p class="redup">Memuat…</p></div>
  <div class="aksi-lembar" style="justify-content:center"><button class="tombol" id="bMuatLagi" hidden>Muat lebih banyak</button></div>
  <details class="kartu"><summary><b>Ganti sandi guru</b></summary>
    <form id="fGantiSandi" class="baris-form" style="margin-top:10px"><input type="password" id="sandiBaru" placeholder="Sandi baru (min. 8 karakter)" minlength="8" required autocomplete="new-password"><button class="tombol">Simpan sandi</button></form>
  </details>`;

  let baris = [];
  const muat = async (tambah = false) => {
    if (!tambah) { f.lewati = 0; baris = []; }
    try {
      const d = await memoriApi({ aksi: 'guru_daftar', sandi: sandiGuru(), status: f.status || null, filterMisi: f.filterMisi || null, filterJenis: f.filterJenis || null, cari: f.cari || null, batas: 20, lewati: f.lewati }, 15000);
      baris = baris.concat(d.baris || []);
      const st = d.statistik || {};
      $('#statMemori').innerHTML = [['total', 'Total'], ['baru', 'Baru'], ['disetujui', 'Disetujui'], ['ditolak', 'Ditolak'], ['dipakai', 'Kali dipakai']].map(([k, n]) => `<div><b>${(st[k] || 0).toLocaleString('id-ID')}</b><small>${n}</small></div>`).join('');
      gambar();
      $('#bMuatLagi').hidden = baris.length >= (d.total || 0);
    } catch (e) {
      if (e.status === 401) { setSandiGuru(''); toast('Sandi guru tidak berlaku lagi', 'peringatan'); halKurasi(); return; }
      $('#daftarMemori').innerHTML = `<p class="galat">Gagal memuat memori: ${esc(e.message)}</p>`;
    }
  };
  const gambar = () => {
    const box = $('#daftarMemori');
    if (!baris.length) { box.innerHTML = '<div class="kartu"><p class="redup">Tidak ada rekaman untuk filter ini.</p></div>'; return; }
    box.innerHTML = baris.map((r, i) => {
      let umpan = null;
      if (r.jenis === 'nilai') { try { umpan = JSON.parse(r.jawaban); } catch (e) { umpan = null; } }
      return `<div class="kartu memori-item status-${r.status}" data-i="${i}">
        <div class="meta-memori"><span class="lencana ${r.status === 'disetujui' ? 'hijau' : r.status === 'ditolak' ? 'merah' : ''}">${r.status}</span>
          <span>${r.jenis === 'nilai' ? '📝 Penilaian' : '💬 Tanya-jawab'}</span><span>${esc(namaMisi(r.misi))}</span>${r.langkah ? `<span>${esc(namaLangkah(r.langkah))}</span>` : ''}
          <span>${new Date(r.dibuat).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</span><span>dipakai ${r.dipakai}×</span>${r.spesifik ? '<span class="lencana kuning">merujuk data spesifik</span>' : ''}</div>
        <p class="redup kecil">${r.jenis === 'nilai' ? 'Jawaban murid yang dinilai' : 'Pertanyaan murid'}:</p>
        <div class="kutip-memori">${esc(r.pertanyaan)}</div>
        ${r.jenis === 'nilai'
          ? `<p class="redup kecil">Hasil penilaian AI:</p><div class="kutip-memori">${Object.entries(r.skor || {}).map(([id, n]) => `<b>${esc((INDIKATOR.find(x => x.id === id) || {}).nama || id)}: ${n}</b>`).join(' · ')}${umpan ? `<br>👍 ${esc(umpan.kekuatan || '-')}<br>🔧 ${esc(umpan.perbaikan || '-')}${umpan.miskonsepsi ? `<br>⚠️ ${esc(umpan.miskonsepsi)}` : ''}` : ''}</div>`
          : `<label class="isian"><span class="kecil">Jawaban Kak Nala (boleh diedit sebelum disetujui):</span><textarea rows="4" data-jawab>${esc(r.jawaban)}</textarea></label>`}
        <div class="aksi-lembar">
          <button class="tombol utama kecil" data-aksi="setujui">✔ Setujui${r.jenis === 'chat' ? ' & simpan' : ''}</button>
          <button class="tombol kecil" data-aksi="tolak">✘ Tolak</button>
          ${r.jenis === 'chat' ? '<button class="tombol kecil" data-aksi="rapikan">✨ Rapikan agar berlaku umum</button>' : ''}
          <button class="tombol kecil bahaya" data-aksi="hapus">🗑 Hapus</button>
        </div>
      </div>`;
    }).join('');
    $$('.memori-item [data-aksi]').forEach(b => b.onclick = () => aksi(b));
  };
  const aksi = async b => {
    const kartu = b.closest('.memori-item'), r = baris[+kartu.dataset.i], jenis = b.dataset.aksi;
    const ta = $('[data-jawab]', kartu);
    b.disabled = true;
    try {
      if (jenis === 'rapikan') {
        b.textContent = '⏳ Merapikan…';
        const t = await panggilAI({
          sistem: 'Tulis ulang jawaban tutor IPA berikut agar berlaku umum untuk murid SMP mana pun: hapus angka, nomor uji, dan data milik murid tertentu; pertahankan gaya Sokratik (tidak memberi jawaban akhir), Bahasa Indonesia yang hangat, maksimal 90 kata, akhiri dengan tepat satu pertanyaan pemantik. Keluarkan HANYA teks jawabannya.',
          riwayat: [{ peran: 'user', teks: `Pertanyaan murid: ${r.pertanyaan}\n\nJawaban asli: ${ta.value}` }], json: false
        });
        ta.value = t.trim(); r.spesifik = jawabanSpesifik(ta.value);
        toast('Sudah dirapikan — periksa lalu tekan Setujui'); b.textContent = '✨ Rapikan agar berlaku umum'; b.disabled = false;
        return;
      }
      if (jenis === 'hapus') {
        if (!confirm('Hapus rekaman ini secara permanen?')) { b.disabled = false; return; }
        await memoriApi({ aksi: 'guru_hapus', sandi: sandiGuru(), id: r.id });
      } else {
        await memoriApi({
          aksi: 'guru_ubah', sandi: sandiGuru(), id: r.id, status: jenis === 'setujui' ? 'disetujui' : 'ditolak',
          jawaban: ta && jenis === 'setujui' ? ta.value : undefined,
          spesifik: ta && jenis === 'setujui' ? jawabanSpesifik(ta.value) : undefined
        });
      }
      toast(jenis === 'hapus' ? 'Rekaman dihapus' : jenis === 'setujui' ? 'Disetujui' : 'Ditolak');
      kartu.classList.add('selesai');
      setTimeout(() => muat(), 350);
    } catch (e) {
      if (e.status === 401) { setSandiGuru(''); halKurasi(); return; }
      toast('Gagal: ' + e.message, 'peringatan'); b.disabled = false;
      if (jenis === 'rapikan') b.textContent = '✨ Rapikan agar berlaku umum';
    }
  };
  const ubahFilter = () => {
    f.status = $('#kStatus').value; f.filterMisi = $('#kMisi').value; f.filterJenis = $('#kJenis').value; f.cari = $('#kCari').value.trim();
    muat();
  };
  ['#kStatus', '#kMisi', '#kJenis'].forEach(s => { $(s).onchange = ubahFilter; });
  let tunda; $('#kCari').oninput = () => { clearTimeout(tunda); tunda = setTimeout(ubahFilter, 400); };
  $('#bMuatLagi').onclick = () => { f.lewati = baris.length; muat(true); };
  $('#bKeluarGuru').onclick = () => { setSandiGuru(''); halKurasi(); };
  $('#fGantiSandi').onsubmit = async e => {
    e.preventDefault();
    const baru = $('#sandiBaru').value;
    try { await memoriApi({ aksi: 'guru_sandi', sandi: sandiGuru(), sandiBaru: baru }, 15000); setSandiGuru(baru); $('#sandiBaru').value = ''; toast('Sandi guru diganti'); }
    catch (err) { toast('Gagal mengganti sandi: ' + err.message, 'peringatan'); }
  };
  muat();
}

/* ---------------- Pengaturan AI ---------------- */
function halPengaturan() {
  setKonteksTutor({ jenis: 'umum' });
  const c = bacaAI();
  APP.innerHTML = `<h1 class="judul-hal">Pengaturan AI Tutor</h1>
  <div class="kartu prosa">
    <form id="fAI">
      <fieldset class="pilihan-sumber">
        <label><input type="radio" name="sumber" value="bawaan" ${c.sumber === 'bawaan' ? 'checked' : ''}><span><b>Server sekolah</b><small>Kunci Gemini disimpan di server (Vercel). Murid tidak perlu mengisi apa pun.</small></span></label>
        <label><input type="radio" name="sumber" value="pribadi" ${c.sumber === 'pribadi' ? 'checked' : ''}><span><b>Kunci Gemini pribadi</b><small>Dapatkan gratis di aistudio.google.com → "Get API key". Kunci hanya disimpan di browser ini.</small></span></label>
        <label><input type="radio" name="sumber" value="lokal" ${c.sumber === 'lokal' ? 'checked' : ''}><span><b>Tanpa AI (tutor lokal)</b><small>Bekerja offline. Menjawab dari memori Kak Nala, lalu aturan sederhana.</small></span></label>
      </fieldset>
      <label class="cek-aman"><input type="checkbox" id="aiRekam" ${c.rekam ? 'checked' : ''}><span><b>Bantu Kak Nala belajar.</b> Tanya-jawab dan penilaian AI disimpan <b>tanpa nama</b> ke memori sekolah, agar Kak Nala tetap bisa membantu saat AI tidak tersedia. Guru memeriksa isi memori sebelum diutamakan.</span></label>
      <label class="isian" id="baris-kunci" ${c.sumber === 'pribadi' ? '' : 'hidden'}><span>Kunci API Gemini</span><input id="aiKunci" type="password" value="${esc(c.kunci)}" placeholder="AIza..." autocomplete="off"></label>
      <label class="isian"><span>Model</span><select id="aiModel">
        ${MODEL_PILIHAN.map(([x, n]) => `<option value="${x}" ${x === c.model ? 'selected' : ''}>${n}</option>`).join('')}
      </select></label>
      <div class="aksi-lembar"><button class="tombol utama">Simpan</button><button type="button" class="tombol" id="bTesAI">Uji koneksi</button><span id="hasilTes" class="redup"></span></div>
    </form>
    ${location.protocol === 'file:' ? '<p class="peringatan">Aplikasi dibuka langsung dari berkas (file://). Mode "Server sekolah" dan memori sekolah tidak tersedia — pakai kunci pribadi atau tutor lokal.</p>' : ''}
  </div>
  <div class="kartu prosa">
    <h3>🧠 Memori Kak Nala</h3>
    <p>Kak Nala merekam jawaban AI (tanpa nama murid) ke memori sekolah. Saat AI tidak tersedia, ia mencari jawaban untuk pertanyaan yang mirip. Salinan memori juga disimpan di perangkat ini untuk dipakai saat offline.</p>
    <p id="statusMemori" class="redup">Memeriksa salinan memori…</p>
    <div class="aksi-lembar"><button type="button" class="tombol" id="bPerbaruiMemori">🔄 Perbarui salinan offline</button><a class="tombol" href="#/kurasi">🔐 Kurasi memori (guru)</a></div>
  </div>
  ${typeof aturJenisSuara === 'function' ? `<div class="kartu prosa">
    <h3>🔊 Suara Kak Nala</h3>
    <p class="redup kecil">Dipakai saat <b>Mode suara</b> (ikon 🔊 di jendela Kak Nala) menyala.</p>
    <fieldset class="pilihan-sumber" id="pilihSuara">
      <label><input type="radio" name="jenisSuara" value="leda" ${jenisSuara === 'leda' ? 'checked' : ''}><span><b>Suara Leda (alami)</b><small>Suara perempuan yang sama dengan video tutorial. Butuh internet; ada jeda beberapa detik saat suara dibuat, dan kuota hariannya terbatas (otomatis beralih ke suara perangkat bila habis).</small></span></label>
      <label><input type="radio" name="jenisSuara" value="perangkat" ${jenisSuara === 'perangkat' ? 'checked' : ''}><span><b>Suara perangkat (lebih cepat)</b><small>Memakai suara bawaan HP/laptop (mis. Google Bahasa Indonesia). Langsung bicara begitu jawaban muncul, tanpa jeda dan tanpa kuota.</small></span></label>
    </fieldset>
  </div>` : ''}
  <div class="kartu prosa" id="kartuOffline">
    <h3>📲 Pasang aplikasi &amp; pakai tanpa internet</h3>
    <p>Setelah dibuka sekali saat ada sinyal, NalarSTEM tersimpan di perangkat ini dan bisa dibuka tanpa internet: misi, laboratorium maya, Uji Nalar, praktik nyata, presentasi, dan portofolio. Saat offline, Kak Nala menjawab dari salinan memori dan tutor lokal; jejak untuk guru terkirim otomatis begitu online lagi.</p>
    <p id="statusOffline" class="redup">Memeriksa kesiapan offline…</p>
    <div class="aksi-lembar"><button type="button" class="tombol utama" id="bPasang2" hidden>📲 Pasang aplikasi</button></div>
    <details><summary><b>Cara memasang secara manual</b></summary>
      <ul><li><b>Android (Chrome):</b> buka menu ⋮ di kanan atas → <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.</li>
      <li><b>iPhone/iPad (Safari):</b> ketuk tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.</li>
      <li><b>Laptop (Chrome/Edge):</b> klik ikon pasang di ujung kanan kolom alamat.</li></ul>
    </details>
  </div>`;
  const tulisStatusMemori = () => {
    const p = paketLokal();
    $('#statusMemori').textContent = p.waktu
      ? `Salinan offline: ${p.hasil.length} jawaban (${p.hasil.filter(x => x.status === 'disetujui').length} disetujui guru), diperbarui ${new Date(p.waktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}.`
      : 'Belum ada salinan offline di perangkat ini.';
  };
  tulisStatusMemori();
  tulisStatusOffline();
  $$('#pilihSuara input').forEach(r => r.onchange = () => { aturJenisSuara(r.value); toast(r.value === 'perangkat' ? 'Kak Nala memakai suara perangkat (lebih cepat).' : 'Kak Nala memakai suara Leda.'); });
  $('#bPasang2').hidden = !ajakanPasang;
  $('#bPasang2').onclick = pasangAplikasi;
  $('#bPerbaruiMemori').onclick = async () => {
    const b = $('#bPerbaruiMemori'); b.disabled = true;
    try { await perbaruiPaketMemori(true); tulisStatusMemori(); toast('Salinan memori diperbarui'); }
    catch (e) { toast('Gagal memperbarui memori: ' + e.message, 'peringatan'); }
    b.disabled = false;
  };
  $$('[name=sumber]').forEach(r => r.onchange = () => { $('#baris-kunci').hidden = r.value !== 'pribadi' || !r.checked; });
  const ambil = () => ({ sumber: $('[name=sumber]:checked').value, kunci: $('#aiKunci').value.trim(), model: $('#aiModel').value, rekam: $('#aiRekam').checked });
  $('#fAI').onsubmit = e => { e.preventDefault(); simpanAI(ambil()); toast('Pengaturan AI tersimpan'); gambarChat(); };
  $('#bTesAI').onclick = async () => {
    simpanAI(ambil());
    const h = $('#hasilTes'); h.textContent = 'Menguji…';
    try {
      const t = await panggilAI({ sistem: 'Jawab singkat dalam Bahasa Indonesia.', riwayat: [{ peran: 'user', teks: 'Sebutkan satu contoh isolator kalor dalam 5 kata.' }], json: false });
      h.textContent = '✅ Tersambung: ' + t.slice(0, 80);
    } catch (e) {
      h.textContent = e.message === 'LOKAL' ? 'Mode tutor lokal aktif (tanpa AI).' : '❌ ' + e.message;
    }
  };
}

/* ---------------- Aplikasi terpasang & offline (PWA) ---------------- */
let ajakanPasang = null;
const bisaSW = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
function pasangAplikasi() {
  if (!ajakanPasang) { toast('Pasang lewat menu browser: "Tambahkan ke layar utama"'); return; }
  ajakanPasang.prompt();
  ajakanPasang.userChoice.finally(() => { ajakanPasang = null; $$('#bPasang, #bPasang2').forEach(b => { b.hidden = true; }); });
}
function tulisStatusOffline() {
  const el = $('#statusOffline'); if (!el) return;
  if (!bisaSW) { el.textContent = 'Browser ini belum mendukung mode offline. Gunakan Chrome, Edge, atau Safari terbaru lewat alamat web.'; return; }
  if (!navigator.serviceWorker.controller) { el.textContent = 'Sedang menyiapkan mode offline… Biarkan halaman ini terbuka sebentar saat ada sinyal, lalu muat ulang.'; return; }
  navigator.serviceWorker.controller.postMessage('status');
}
// Versi baru: SW baru langsung aktif (skipWaiting + clients.claim). Halaman yang sedang terbuka
// masih memakai kode lama, jadi muat ulang otomatis bila baru saja dibuka, selain itu tawarkan tombol.
const adaPengendaliAwal = bisaSW && !!navigator.serviceWorker.controller, waktuBuka = Date.now();
let sudahMuatUlang = false;
function tawarkanVersiBaru() {
  if (sudahMuatUlang || !adaPengendaliAwal) return; // kunjungan pertama: tidak perlu muat ulang
  const sedangMengetik = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (Date.now() - waktuBuka < 15000 && !sedangMengetik) { sudahMuatUlang = true; location.reload(); return; }
  if ($('#pitaVersi')) return;
  const p = document.createElement('div');
  p.id = 'pitaVersi'; p.className = 'pita-versi'; p.setAttribute('role', 'status');
  p.innerHTML = '✨ Versi baru NalarSTEM sudah tersedia. <button type="button" class="tombol kecil utama">Muat ulang</button>';
  p.querySelector('button').onclick = () => { sudahMuatUlang = true; location.reload(); };
  document.body.appendChild(p);
}
if (bisaSW) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    // periksa pembaruan saat aplikasi dibuka kembali dari latar belakang
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => { /* mode offline tidak tersedia */ });
  navigator.serviceWorker.addEventListener('controllerchange', tawarkanVersiBaru);
  navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data || {}; const el = $('#statusOffline');
    if (d.jenis !== 'status' || !el) return;
    el.innerHTML = d.tersimpan >= d.total ? `✅ <b>Siap dipakai tanpa internet.</b> ${d.tersimpan} berkas tersimpan di perangkat ini.` : `⏳ Menyimpan berkas untuk offline: ${d.tersimpan} dari ${d.total}. Biarkan terbuka saat ada sinyal.`;
  });
  navigator.serviceWorker.addEventListener('controllerchange', tulisStatusOffline);
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); ajakanPasang = e;
  $$('#bPasang, #bPasang2').forEach(b => { b.hidden = false; });
});
window.addEventListener('appinstalled', () => { ajakanPasang = null; $$('#bPasang, #bPasang2').forEach(b => { b.hidden = true; }); toast('NalarSTEM terpasang di perangkat ini'); });
$('#bPasang').onclick = pasangAplikasi;
const perbaruiPitaOffline = () => { $('#pitaOffline').hidden = navigator.onLine; };
window.addEventListener('offline', perbaruiPitaOffline);
window.addEventListener('online', () => { perbaruiPitaOffline(); perbaruiPaketMemori().catch(() => {}); });
perbaruiPitaOffline();

/* ---------------- Mulai ---------------- */
$('#tombolMenu').onclick = () => document.body.classList.toggle('menu-buka');
pasangTutor();
rute();
kirimJejakTertunda();
segarkanTesKelas();   // sekaligus memeriksa kelas murid masih ada (bila sudah dihapus guru, murid dilepas)
perbaruiPaketMemori().catch(() => { /* offline: pakai salinan yang ada */ });

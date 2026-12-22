/* =========================================================
   NalarSTEM — mesin gambar 3D kecil untuk laboratorium maya
   WebGL2 tanpa pustaka luar, supaya tetap ringan dan bisa dipakai luring.
   Adegan ditulis ulang setiap bingkai dengan bentuk dasar:
     g.kotak/silinder/kerucut/bola/gumpal/atap/cincin(x, y, z, lebar, tinggi, dalam, warna, opsi)
     g.air(x, y, z, lebar, dalam, warna, alpha)
     g.grup(x, y, z, ry, skala, () => { ... })
   Titik (x, y, z) adalah TENGAH-ALAS benda (bola & gumpal: titik pusat). Sumbu y ke atas.
   opsi: { rx, ry, rz (radian), alpha, sifat } — sifat 1 = menyala, 3 = mengilap.
   ========================================================= */
const Tiga = (() => {
  const VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
  layout(location=2) in vec3 k0; layout(location=3) in vec3 k1; layout(location=4) in vec3 k2; layout(location=5) in vec3 k3;
  layout(location=6) in vec4 aWarna; layout(location=7) in float aSifat;
  uniform mat4 uVP, uCahaya; uniform float uT;
  out vec3 vP; out vec3 vN; out vec3 vB; out vec4 vW; flat out float vS;
  void main() {
    vec3 p = k0 * aPos.x + k1 * aPos.y + k2 * aPos.z + k3;
    vec3 n = k0 * (aNor.x / dot(k0, k0)) + k1 * (aNor.y / dot(k1, k1)) + k2 * (aNor.z / dot(k2, k2));
    if (aSifat > 1.5 && aSifat < 2.5) {               // permukaan air bergelombang
      float a = p.x * 1.5 + p.z * .5 + uT * 1.7, b = p.z * 1.9 - p.x * .4 - uT * 1.3;
      p.y += .035 * sin(a) + .03 * sin(b);
      n = vec3(-.16 * cos(a), 1., -.17 * cos(b));
    }
    vP = p; vN = normalize(n); vW = aWarna; vS = aSifat;
    vB = (uCahaya * vec4(p, 1.)).xyz * .5 + .5;
    gl_Position = uVP * vec4(p, 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vP; in vec3 vN; in vec3 vB; in vec4 vW; flat in float vS;
  uniform sampler2DShadow uPeta; uniform vec3 uMata, uSurya; uniform float uBayang, uRedup;
  out vec4 hasil;
  void main() {
    vec3 n = normalize(vN), dasar = pow(vW.rgb, vec3(2.2));
    float l = max(dot(n, uSurya), 0.), s = 1.;
    if (uBayang > .5 && l > 0. && all(greaterThan(vB, vec3(0.))) && all(lessThan(vB, vec3(1.)))) {
      float z = vB.z - .0022, r = .75 / 1024.;
      s = .25 * (texture(uPeta, vec3(vB.xy + vec2(-r, -r), z)) + texture(uPeta, vec3(vB.xy + vec2(r, -r), z))
               + texture(uPeta, vec3(vB.xy + vec2(-r, r), z)) + texture(uPeta, vec3(vB.xy + vec2(r, r), z)));
    }
    float surya = mix(1.25, .45, uRedup);
    vec3 langit = mix(vec3(.60, .74, .95), vec3(.52, .58, .68), uRedup), tanah = vec3(.46, .42, .34);
    vec3 c = dasar * (mix(tanah, langit, n.y * .5 + .5) * .72 + vec3(1., .93, .80) * surya * l * s);
    if (vS > .5 && vS < 1.5) c = dasar * 1.15;
    if (vS > 1.5) {                                    // air & kaca panel: memantulkan langit dan matahari
      vec3 V = normalize(uMata - vP);
      float f = pow(1. - max(dot(n, V), 0.), 3.), kilau = pow(max(dot(reflect(-uSurya, n), V), 0.), 48.);
      c = mix(c, vec3(.70, .86, 1.), f * .55) + vec3(1., .96, .85) * kilau * s * (1. - uRedup) * .8;
    }
    hasil = vec4(pow(c, vec3(1. / 2.2)), vW.a);
  }`;
  const FS_KOSONG = `#version 300 es
  precision mediump float; void main() {}`;
  const VS_LANGIT = `#version 300 es
  out float vY; void main() { vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vY = q.y; gl_Position = vec4(q * 2. - 1., .9999, 1.); }`;
  const FS_LANGIT = `#version 300 es
  precision mediump float; in float vY; uniform float uRedup; out vec4 hasil;
  void main() {
    vec3 cerah = mix(vec3(.90, .96, .98), vec3(.42, .71, .93), smoothstep(0., 1., vY));
    vec3 mendung = mix(vec3(.80, .84, .87), vec3(.50, .58, .66), smoothstep(0., 1., vY));
    hasil = vec4(mix(cerah, mendung, uRedup), 1.);
  }`;

  /* ---------- Bentuk dasar: larik [x, y, z, nx, ny, nz] per titik ---------- */
  const segi = (o, a, b, c, na, nb, nc) => { // segitiga; normal datar bila na kosong
    if (!na) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], p = Math.hypot(...n) || 1;
      na = nb = nc = n.map(x => x / p);
    }
    o.push(...a, ...na, ...b, ...nb, ...c, ...nc);
  };
  const empat = (o, a, b, c, d) => { segi(o, a, b, c); segi(o, a, c, d); };
  const BENTUK = {
    kotak() {
      const o = [], s = 0.5;
      empat(o, [-s, 0, s], [s, 0, s], [s, 1, s], [-s, 1, s]); empat(o, [s, 0, -s], [-s, 0, -s], [-s, 1, -s], [s, 1, -s]);
      empat(o, [s, 0, s], [s, 0, -s], [s, 1, -s], [s, 1, s]); empat(o, [-s, 0, -s], [-s, 0, s], [-s, 1, s], [-s, 1, -s]);
      empat(o, [-s, 1, s], [s, 1, s], [s, 1, -s], [-s, 1, -s]); empat(o, [-s, 0, -s], [s, 0, -s], [s, 0, s], [-s, 0, s]);
      return o;
    },
    atap() { // pelana: bubungan sejajar sumbu x
      const o = [], s = 0.5, A = [-s, 1, 0], B = [s, 1, 0];
      empat(o, [-s, 0, s], [s, 0, s], B, A); empat(o, [s, 0, -s], [-s, 0, -s], A, B);
      segi(o, [s, 0, s], [s, 0, -s], B); segi(o, [-s, 0, -s], [-s, 0, s], A);
      empat(o, [-s, 0, -s], [s, 0, -s], [s, 0, s], [-s, 0, s]);
      return o;
    },
    silinder: () => putaran(18, 0.5), kerucut: () => putaran(14, 0.001),
    bola: () => bulatan(2, true), gumpal: () => bulatan(1, false),
    cincin() { // roda: poros sejajar sumbu x
      const o = [], N = 16, M = 6, R = 0.43, r = 0.07;
      const t = (i, j) => { const a = i / N * Math.PI * 2, b = j / M * Math.PI * 2, q = R + r * Math.cos(b); return [[r * Math.sin(b), q * Math.sin(a), q * Math.cos(a)], [Math.sin(b), Math.cos(b) * Math.sin(a), Math.cos(b) * Math.cos(a)]]; };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
        const [a, na] = t(i, j), [b, nb] = t(i + 1, j), [c, nc] = t(i + 1, j + 1), [d, nd] = t(i, j + 1);
        segi(o, a, c, b, na, nc, nb); segi(o, a, d, c, na, nd, nc);
      }
      return o;
    },
    air() { // bidang berpetak agar gelombangnya halus
      const o = [], N = 28;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = i / N - 0.5, z = j / N - 0.5, d = 1 / N;
        empat(o, [x, 0, z + d], [x + d, 0, z + d], [x + d, 0, z], [x, 0, z]);
      }
      return o;
    }
  };
  function putaran(N, atas) {
    const o = [], r = 0.5, q = atas;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), m = r - q, p = Math.hypot(1, m);
      const na = [ca / p, m / p, sa / p], nb = [cb / p, m / p, sb / p];
      const A = [ca * r, 0, sa * r], B = [cb * r, 0, sb * r], C = [cb * q, 1, sb * q], D = [ca * q, 1, sa * q];
      segi(o, A, C, B, na, nb, nb); segi(o, A, D, C, na, na, nb);
      if (q > 0.01) segi(o, [0, 1, 0], C, D);
      segi(o, [0, 0, 0], A, B);
    }
    return o;
  }
  function bulatan(tingkat, halus) {
    const f = (1 + Math.sqrt(5)) / 2, n = v => { const p = Math.hypot(...v); return v.map(x => x / p); };
    const V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(n);
    let T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(t => t.map(i => V[i]));
    for (let k = 0; k < tingkat; k++) T = T.flatMap(([a, b, c]) => { const m = (p, q) => n([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), x = m(a, b), y = m(b, c), z = m(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; });
    const o = [], k = v => v.map(x => x / 2);
    T.forEach(([a, b, c]) => halus ? segi(o, k(a), k(b), k(c), a, b, c) : segi(o, k(a), k(b), k(c)));
    return o;
  }

  /* ---------- Matriks 4×4 (urutan kolom) ---------- */
  const kali = (a, b) => { const o = new Float32Array(16); for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { let s = 0; for (let j = 0; j < 4; j++) s += a[j * 4 + i] * b[k * 4 + j]; o[k * 4 + i] = s; } return o; };
  const pandang = (m, t) => {
    let z = [m[0] - t[0], m[1] - t[1], m[2] - t[2]], p = Math.hypot(...z); z = z.map(v => v / p);
    let x = [z[2], 0, -z[0]]; p = Math.hypot(...x) || 1; x = x.map(v => v / p);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], d = u => -(u[0] * m[0] + u[1] * m[1] + u[2] * m[2]);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]);
  };
  // (gx, gy) = pergeseran gambar di layar (−1..1), dipakai agar adegan tidak tertutup panel angka
  const lensa = (sudut, rasio, dekat, jauh, gx, gy) => { const f = 1 / Math.tan(sudut / 2), n = 1 / (dekat - jauh); return new Float32Array([f / rasio, 0, 0, 0, 0, f, 0, 0, -gx, -gy, (jauh + dekat) * n, -1, 0, 0, 2 * jauh * dekat * n, 0]); };
  const sejajar = (r, dekat, jauh) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (jauh - dekat), 0, 0, 0, -(jauh + dekat) / (jauh - dekat), 1]);
  const WARNA = {};
  const urai = w => WARNA[w] || (WARNA[w] = [1, 3, 5].map(i => parseInt(w.slice(i, i + 2), 16) / 255));

  /* ---------- Penyusun adegan: mengumpulkan benda per bentuk ---------- */
  const LANGKAH = 17;
  function Penyusun() {
    const isi = {}, tumpuk = [];
    let M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    const g = { redup: 0, isi };
    const taruh = (nama, x, y, z, sx, sy, sz, warna, o = {}) => {
      if (!(sx > 1e-4 && sy > 1e-4 && sz > 1e-4)) return;
      const sifat = o.sifat || 0, alpha = o.alpha === undefined ? 1 : o.alpha;
      if (alpha <= 0.01) return;
      const kunci = nama + (alpha < 1 ? '~' : ''), w = isi[kunci] || (isi[kunci] = { data: new Float32Array(LANGKAH * 64), n: 0 });
      if ((w.n + 1) * LANGKAH > w.data.length) { const b = new Float32Array(w.data.length * 2); b.set(w.data); w.data = b; }
      const rx = o.rx || 0, ry = o.ry || 0, rz = o.rz || 0;
      const cx = Math.cos(rx), qx = Math.sin(rx), cy = Math.cos(ry), qy = Math.sin(ry), cz = Math.cos(rz), qz = Math.sin(rz);
      const R = [cy * cz + qy * qx * qz, cx * qz, -qy * cz + cy * qx * qz, -cy * qz + qy * qx * cz, cx * cz, qy * qz + cy * qx * cz, qy * cx, -qx, cy * cx];
      const d = w.data; let i = w.n++ * LANGKAH;
      const skala = [sx, sy, sz];
      for (let k = 0; k < 3; k++) { const a = R[k * 3] * skala[k], b = R[k * 3 + 1] * skala[k], c = R[k * 3 + 2] * skala[k]; for (let j = 0; j < 3; j++) d[i++] = M[j] * a + M[3 + j] * b + M[6 + j] * c; }
      for (let j = 0; j < 3; j++) d[i++] = M[j] * x + M[3 + j] * y + M[6 + j] * z + M[9 + j];
      const u = urai(warna); d[i++] = u[0]; d[i++] = u[1]; d[i++] = u[2]; d[i++] = alpha; d[i] = sifat;
    };
    ['kotak', 'silinder', 'kerucut', 'bola', 'gumpal', 'atap', 'cincin'].forEach(n => { g[n] = (...a) => taruh(n, ...a); });
    g.air = (x, y, z, l, d, warna = '#1c93cf', alpha = 0.86) => taruh('air', x, y, z, l, 1, d, warna, { alpha: Math.min(alpha, 0.999), sifat: 2 });
    g.grup = (x, y, z, ry, s, isiGrup) => {
      tumpuk.push(M); const c = Math.cos(ry) * s, q = Math.sin(ry) * s, A = [c, 0, -q, 0, s, 0, q, 0, c], N = new Array(12);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) N[k * 3 + j] = M[j] * A[k * 3] + M[3 + j] * A[k * 3 + 1] + M[6 + j] * A[k * 3 + 2];
      for (let j = 0; j < 3; j++) N[9 + j] = M[j] * x + M[3 + j] * y + M[6 + j] * z + M[9 + j];
      M = N; isiGrup(); M = tumpuk.pop();
    };
    g.mulai = () => { for (const k in isi) isi[k].n = 0; g.redup = 0; };
    return g;
  }

  let dukung = null;
  function bisa() { // dicek sekali; kanvas uji dilepas lagi
    if (dukung !== null) return dukung;
    try { const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); dukung = !!gl; if (gl) { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } } catch (e) { dukung = false; }
    return dukung;
  }

  /* ---------- Panggung: satu kanvas 3D + kamera yang bisa diputar ----------
     opsi: adegan(g, waktu), batas {min, max}, atas & bawah (px yang tertutup panel),
           kamera {putar, tunduk}, saatGerak() dipanggil bila sudut pandang berubah, saatGagal() */
  function pasang(cv, opsi) {
    const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const program = (vs, fs) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([j, s]) => { const q = gl.createShader(j); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    };
    let utama, bayang, langit, peta, fbo;
    try {
      utama = program(VS, FS); bayang = program(VS, FS_KOSONG); langit = program(VS_LANGIT, FS_LANGIT);
      peta = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, peta);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1024, 1024, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
      fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, peta, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('peta bayangan tidak didukung');
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } catch (e) { console.warn('Tampilan 3D dimatikan:', e.message); return null; }

    const titikBentuk = {}, wadah = {};
    const siapkanWadah = kunci => {
      const nama = kunci.replace('~', '');
      if (!titikBentuk[nama]) { const d = new Float32Array(BENTUK[nama]()), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); titikBentuk[nama] = { b, n: d.length / 6 }; }
      const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, titikBentuk[nama].b);
      [0, 1].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); });
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      [[2, 3, 0], [3, 3, 3], [4, 3, 6], [5, 3, 9], [6, 4, 12], [7, 1, 16]].forEach(([i, n, g0]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, LANGKAH * 4, g0 * 4); gl.vertexAttribDivisor(i, 1); });
      gl.bindVertexArray(null);
      return (wadah[kunci] = { vao, b, titik: titikBentuk[nama].n });
    };

    const g = Penyusun(), { min, max } = opsi.batas, tengah = min.map((a, i) => (a + max[i]) / 2);
    const awal = { putar: opsi.kamera.putar, tunduk: opsi.kamera.tunduk, zum: 1 }, kini = { ...awal }, tuju = { ...awal };
    const surya = (() => { const v = [-0.55, 0.9, 0.5], p = Math.hypot(...v); return v.map(x => x / p); })();
    const jari = Math.hypot(...max.map((a, i) => (a - min[i]) / 2)) * 0.98;
    const cahaya = kali(sejajar(jari, 1, 90), pandang(tengah.map((t, i) => t + surya[i] * 45), tengah));
    const SUDUT = 0.5;
    let W = 0, H = 0, pas = null, VP = null, mutu = 0, hidup = true, raf = 0, terakhir = 0, terlihat = true, cepat = false, lambat = 0, waktu = 0;
    const diam = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mataDi = (k, d) => [tengah[0] + d * Math.sin(k.putar) * Math.cos(k.tunduk), tengah[1] + d * Math.sin(k.tunduk), tengah[2] + d * Math.cos(k.putar) * Math.cos(k.tunduk)];
    const proyeksi = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w]; };
    // jarak kamera dicari agar seluruh maket pas di ruang yang tidak tertutup panel
    const hitungPas = () => {
      const setengah = (H - opsi.atas - opsi.bawah) / H, yT = 1 - (opsi.atas + H - opsi.bawah) / H;
      const sudut = []; [min[0], max[0]].forEach(x => [min[1], max[1]].forEach(y => [min[2], max[2]].forEach(z => sudut.push([x, y, z]))));
      const ukur = d => { const m = kali(lensa(SUDUT, W / H, 1, 200, 0, 0), pandang(mataDi(awal, d), tengah)), q = sudut.map(s => proyeksi(m, ...s)), xs = q.map(a => a[0]), ys = q.map(a => a[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; };
      let a = 12, b = 150;
      for (let i = 0; i < 18; i++) { const d = (a + b) / 2, u = ukur(d); if (u[1] - u[0] <= 1.96 && u[3] - u[2] <= 2 * setengah) b = d; else a = d; }
      const u = ukur(b); pas = { d: b, gx: -(u[0] + u[1]) / 2, gy: yT - (u[2] + u[3]) / 2 };
    };
    const rasioPiksel = () => { const r = window.devicePixelRatio || 1; return [Math.min(r, 2), Math.min(r, 1.25), 1, 1][mutu]; };
    // matriks pandang dihitung terpisah agar titik() sudah benar sebelum bingkai pertama dilukis
    const arahkan = () => { const mata = mataDi(kini, pas.d / kini.zum); VP = kali(lensa(SUDUT, W / H, 1, 200, pas.gx, pas.gy), pandang(mata, tengah)); return mata; };
    const lukis = () => {
      if (!hidup || !W) return;
      const r = rasioPiksel(), lw = Math.round(W * r), lh = Math.round(H * r);
      if (cv.width !== lw || cv.height !== lh) { cv.width = lw; cv.height = lh; }
      const mata = arahkan();
      g.mulai(); opsi.adegan(g, waktu);
      const daftar = Object.keys(g.isi).filter(k => g.isi[k].n);
      daftar.forEach(k => { const w = wadah[k] || siapkanWadah(k); gl.bindBuffer(gl.ARRAY_BUFFER, w.b); gl.bufferData(gl.ARRAY_BUFFER, g.isi[k].data.subarray(0, g.isi[k].n * LANGKAH), gl.DYNAMIC_DRAW); });
      const gambarKan = k => { const w = wadah[k]; gl.bindVertexArray(w.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, w.titik, g.isi[k].n); };
      const padat = daftar.filter(k => !k.endsWith('~')), bening = daftar.filter(k => k.endsWith('~')).sort((a, b) => (b === 'air~') - (a === 'air~'));
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
      const pakaiBayang = mutu < 2;
      if (pakaiBayang) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(bayang.p); gl.uniformMatrix4fv(bayang.u.uVP, false, cahaya); if (bayang.u.uT) gl.uniform1f(bayang.u.uT, waktu);
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); padat.forEach(gambarKan); gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, lw, lh); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(langit.p); gl.uniform1f(langit.u.uRedup, g.redup); gl.depthMask(false); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
      gl.useProgram(utama.p); gl.uniformMatrix4fv(utama.u.uVP, false, VP); gl.uniformMatrix4fv(utama.u.uCahaya, false, cahaya);
      gl.uniform1f(utama.u.uT, waktu); gl.uniform1f(utama.u.uBayang, pakaiBayang ? 1 : 0); gl.uniform1f(utama.u.uRedup, g.redup);
      gl.uniform3fv(utama.u.uMata, mata); gl.uniform3fv(utama.u.uSurya, surya); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, peta); gl.uniform1i(utama.u.uPeta, 0);
      padat.forEach(gambarKan);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); bening.forEach(gambarKan); gl.depthMask(true);
      gl.bindVertexArray(null);
    };
    const bergerak = () => Math.abs(tuju.putar - kini.putar) + Math.abs(tuju.tunduk - kini.tunduk) + Math.abs(tuju.zum - kini.zum) > 0.002;
    const kejar = () => { if (!bergerak()) return; ['putar', 'tunduk', 'zum'].forEach(k => { kini[k] += (tuju[k] - kini[k]) * (diam ? 1 : 0.28); }); if (!bergerak()) Object.assign(kini, tuju); if (W) arahkan(); if (opsi.saatGerak) opsi.saatGerak(); };
    // Saat santai cukup ± 30 gambar per detik (hemat baterai); saat menguji atau diputar secepat layar.
    // HP yang tersendat otomatis diturunkan mutunya: resolusi → bayangan → berhenti bergerak saat santai.
    const putar = n => {
      if (!hidup) return; raf = requestAnimationFrame(putar);
      const sela = n - terakhir, aktif = cepat || bergerak();
      if (!terlihat || document.hidden || (!aktif && (diam || mutu > 2 || sela < 30))) return;
      if (sela > 52 && sela < 400) { if (++lambat > 14 && mutu < 3) { mutu++; lambat = 0; } } else if (lambat > 0) lambat -= 0.5;
      waktu += Math.min(sela, 60) / 1000; terakhir = n;
      kejar(); lukis();
    };
    const amati = typeof IntersectionObserver === 'function' ? new IntersectionObserver(e => { terlihat = e[e.length - 1].isIntersecting; }) : null;
    if (amati) amati.observe(cv);
    const hilang = e => { e.preventDefault(); hidup = false; cancelAnimationFrame(raf); if (opsi.saatGagal) opsi.saatGagal(); };
    cv.addEventListener('webglcontextlost', hilang);
    raf = requestAnimationFrame(putar);

    return {
      ukuran(w, h) { if (w === W && h === H) return; W = w; H = h; cv.style.width = w + 'px'; cv.style.height = h + 'px'; hitungPas(); arahkan(); },
      lukis, get mutu() { return mutu; },
      set cepat(x) { cepat = x; },
      // posisi titik 3D di layar (px kanvas)
      titik(x, y, z) { if (!VP) return null; const [a, b] = proyeksi(VP, x, y, z); return [(a * 0.5 + 0.5) * W, (0.5 - b * 0.5) * H]; },
      geser(dx, dy) { tuju.putar -= dx * 0.009; tuju.tunduk = jepit(tuju.tunduk + dy * 0.006, 0.12, 1.35); },
      perbesar(k) { tuju.zum = jepit(tuju.zum * k, 0.8, 3.2); },
      ulang() { const penuh = Math.PI * 2; kini.putar -= Math.round((kini.putar - awal.putar) / penuh) * penuh; Object.assign(tuju, awal); },
      hancur() { hidup = false; cancelAnimationFrame(raf); if (amati) amati.disconnect(); cv.removeEventListener('webglcontextlost', hilang); const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
    };
  }
  return { bisa, pasang, Penyusun, BENTUK };
})();

/* Kompas Karier SMKN 47 Jakarta - aplikasi siswa (PWA). Tanpa framework agar ringan di ponsel sederhana. */
(function () {
  "use strict";
  var esc = Report.esc;
  var $app = document.getElementById("app");
  var Q = null;
  var STORE = "kk_state_v1";
  var ST = muat() || { profil: null, sesi: [false, false, false], jawab: {}, waktu: {}, run: null, draft: {} };
  var KELAS = [["XII AKL 1","AL"],["XII AKL 2","AL"],["XII BR 1","BR"],["XII BR 2","BR"],["XII MPLB","MP"],["XII DKV","DK"],["XII PSPT","PS"]];
  var tickId = null, deferredInstall = null, hasilCache = null;

  var PETUNJUK = {
    kognitif: "Soal pilihan ganda dalam 5 bagian, masing-masing dengan batas waktu. Kerjakan secepat dan seteliti mungkin. Soal yang belum dijawab boleh dilewati. Saat waktu habis Anda otomatis pindah ke bagian berikutnya dan tidak dapat kembali.",
    sikap: "Pilih seberapa sesuai setiap pernyataan dengan diri Anda sehari-hari. Tidak ada jawaban benar atau salah. Jawablah sejujurnya sesuai kebiasaan Anda, bukan sesuai yang Anda inginkan.",
    eqsq: "Pilih seberapa sesuai setiap pernyataan dengan diri Anda. Tidak ada jawaban benar atau salah. Pernyataan ini berlaku untuk semua keyakinan dan latar belakang.",
    gaya: "Pilih seberapa sesuai setiap pernyataan dengan cara belajar Anda. Bagian ini singkat dan hanya untuk mengenali kebiasaan belajar.",
    minat: "Pilih seberapa Anda menyukai setiap kegiatan, seandainya tidak ada batasan biaya atau kemampuan. Jawablah dengan jujur.",
    bakat: "Soal pilihan ganda sesuai jurusan Anda. Pilih jawaban yang paling tepat. Waktu yang tersedia 20 menit."
  };

  // ---------- penyimpanan lokal ----------
  function muat() { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { return null; } }
  function simpan() { try { localStorage.setItem(STORE, JSON.stringify(ST)); } catch (e) {} }
  function reset() { ST = { profil: null, sesi: [false, false, false], jawab: {}, waktu: {}, run: null, draft: {} }; hasilCache = null; simpan(); }

  // ---------- acak berbenih (urutan soal berbeda tiap siswa, tetap sama saat dilanjutkan) ----------
  function hash(s) { var h = 1779033703 ^ s.length; for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function acak(arr, seedStr) { var a = arr.slice(), r = rng(hash(seedStr)); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- blok soal ----------
  function bangunBlok(n) {
    var s = Q.sesi[n - 1], nisn = ST.profil.nisn, blok = [];
    s.modul.forEach(function (m) {
      var M = Q.modul[m];
      if (m === "kognitif") {
        M.subtes.forEach(function (st, i) {
          blok.push({ id: "kognitif:" + i, modul: m, judul: "Bagian " + (i + 1) + " dari " + M.subtes.length + ": " + st.nama, tipe: "mc", limit: st.menit * 60, petunjuk: PETUNJUK.kognitif, items: acak(st.items, nisn + "kog" + i) });
        });
      } else if (m === "bakat") {
        var its = M.perJurusan[ST.profil.jurusan] || [];
        blok.push({ id: "bakat", modul: m, judul: "Bakat Jurusan", tipe: "mc", limit: M.menit * 60, petunjuk: PETUNJUK.bakat, items: acak(its, nisn + "bakat") });
      } else {
        blok.push({ id: m, modul: m, judul: M.judul, tipe: "lk", skala: M.skala, limit: 0, petunjuk: PETUNJUK[m], items: acak(M.items, nisn + m) });
      }
    });
    return blok;
  }
  function blokSekarang() { return bangunBlok(ST.run.sesi)[ST.run.bi]; }

  // ---------- tampilan dasar ----------
  function atas(judul, sub, timer) {
    return (window.KK.DEMO ? '<div class="demo">MODE DEMO: data hanya tersimpan di ponsel ini, bukan untuk tes sungguhan</div>' : "") +
      '<div class="top"><img src="icons/logo.jpg" alt=""><div class="t"><b>' + esc(judul) + "</b>" + (sub ? "<span>" + esc(sub) + "</span>" : "") + "</div>" + (timer ? '<div class="timer" id="tm">--:--</div>' : "") + "</div>";
  }
  function tampil(html) { $app.innerHTML = html; window.scrollTo(0, 0); }
  function galat(msg) { return msg ? '<div class="err" role="alert">' + esc(msg) + "</div>" : ""; }
  function pecah(det) { var m = Math.floor(det / 60), s = Math.floor(det % 60); return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s; }

  // ---------- LOGIN ----------
  function tampilLogin(pesan) {
    var d = ST.draft || {};
    var opsi = KELAS.map(function (k) { return '<option value="' + k[0] + '"' + (d.kelas === k[0] ? " selected" : "") + ">" + k[0] + "</option>"; }).join("");
    tampil(atas("Kompas Karier", "SMK Negeri 47 Jakarta") +
      '<main><div class="card"><h1>Selamat datang</h1><p class="mut">Pemetaan potensi, bakat, minat, dan arah karier untuk siswa kelas XII. Dikerjakan dalam 3 sesi (total sekitar 75 menit) dan boleh dicicil.</p></div>' +
      '<form id="fl" class="card" autocomplete="off" novalidate><h2>Data diri</h2>' + galat(pesan) +
      '<label for="nama">Nama lengkap</label><input id="nama" maxlength="80" value="' + esc(d.nama || "") + '" placeholder="Sesuai data sekolah">' +
      '<label for="kelas">Kelas</label><select id="kelas"><option value="">Pilih kelas</option>' + opsi + "</select>" +
      '<div class="mut" id="jinfo" style="margin-top:4px">' + (d.kelas ? "Jurusan: " + esc(JUR_NAMA(jurDariKelas(d.kelas))) : "") + "</div>" +
      '<label for="nisn">NISN (10 angka)</label><input id="nisn" inputmode="numeric" maxlength="10" value="' + esc(d.nisn || "") + '" placeholder="0000000000">' +
      '<label for="tgl">Tanggal lahir</label><input id="tgl" type="date" min="2000-01-01" max="2012-12-31" value="' + esc(d.tglLahir || "") + '">' +
      '<label class="chk"><input id="setuju" type="checkbox"' + (d.setuju ? " checked" : "") + '><span>Saya memahami bahwa hasil ini adalah <b>skrining untuk bimbingan karier</b>, bukan diagnosis atau skor IQ resmi, dan hasilnya dapat dilihat oleh saya, guru BK, wali kelas, orang tua/wali, dan pihak sekolah yang berwenang.</span></label>' +
      '<div style="margin-top:16px"><button class="btn" type="submit" id="bm">Masuk</button></div></form>' +
      '<div class="info">Sudah pernah mengisi? Masukkan NISN dan tanggal yang sama untuk melanjutkan sesi atau melihat hasil.</div>' +
      (deferredInstall ? '<button class="btn sec no-print" data-act="pasang">Pasang di layar utama</button>' : "") +
      '</main><div class="foot">Versi ' + esc(window.KK.VERSI) + " - SMK Negeri 47 Jakarta</div>");
    var f = document.getElementById("fl");
    f.addEventListener("input", function () {
      var nis = document.getElementById("nisn"); nis.value = nis.value.replace(/\D/g, "").slice(0, 10);
      ST.draft = { nama: val("nama"), kelas: val("kelas"), jurusan: jurDariKelas(val("kelas")), nisn: nis.value, tglLahir: val("tgl"), setuju: document.getElementById("setuju").checked }; simpan();
      var ji = document.getElementById("jinfo"); if (ji) ji.textContent = ST.draft.jurusan ? "Jurusan: " + JUR_NAMA(ST.draft.jurusan) : "";
    });
    f.addEventListener("submit", function (e) { e.preventDefault(); prosesLogin(); });
  }
  function jurDariKelas(k) { for (var i = 0; i < KELAS.length; i++) if (KELAS[i][0] === k) return KELAS[i][1]; return ""; }
  function val(id) { return (document.getElementById(id).value || "").trim(); }

  async function prosesLogin() {
    var d = { nama: val("nama"), kelas: val("kelas"), jurusan: jurDariKelas(val("kelas")), nisn: val("nisn"), tglLahir: val("tgl"), setuju: document.getElementById("setuju").checked };
    ST.draft = d; simpan();
    if (!/^\d{10}$/.test(d.nisn)) return tampilLogin("NISN harus 10 angka.");
    if (!d.tglLahir) return tampilLogin("Isi tanggal lahir.");
    if (d.nama.length < 3 || !d.kelas || !d.jurusan) return tampilLogin("Lengkapi nama dan pilih kelas.");
    if (!d.setuju) return tampilLogin("Centang pernyataan persetujuan untuk melanjutkan.");
    var b = document.getElementById("bm"); b.disabled = true; b.innerHTML = '<span class="spin"></span>Memeriksa...';
    var r = await API.login(d);
    if (!r.ok) return tampilLogin(r.pesan);
    if (ST.profil && ST.profil.nisn !== d.nisn) { var dr = ST.draft; reset(); ST.draft = dr; }
    ST.profil = { nisn: d.nisn, tglLahir: d.tglLahir, nama: r.peserta.nama, kelas: r.peserta.kelas, jurusan: r.peserta.jurusan };
    ST.sesi = r.sesi; simpan();
    tampilBeranda();
  }

  // ---------- BERANDA ----------
  function tampilBeranda(pesan) {
    stopTick();
    var p = ST.profil, semua = ST.sesi.every(Boolean);
    var kartu = Q.sesi.map(function (s) {
      var done = ST.sesi[s.n - 1], jalan = ST.run && ST.run.sesi === s.n;
      return '<div class="card sesi' + (done ? " done" : "") + '"><div class="no">' + (done ? "&#10003;" : s.n) + '</div><div class="isi"><b>' + esc(s.judul) + '</b><span class="mut">Sekitar ' + s.menit + " menit</span></div>" +
        (done ? '<span class="tag ok">Selesai</span>' : '<button class="btn" style="width:auto;padding:10px 16px;min-height:44px" data-act="sesi" data-n="' + s.n + '">' + (jalan ? "Lanjutkan" : "Mulai") + "</button>") + "</div>";
    }).join("");
    tampil(atas("Halo, " + p.nama.split(" ")[0], p.kelas + " - " + (JUR_NAMA(p.jurusan))) +
      '<main>' + galat(pesan) + '<div class="card"><h2>Tahapan tes</h2><p class="mut">Kerjakan sesi satu per satu, boleh di hari berbeda. Jawaban sesi yang sudah dikirim tidak dapat diulang. Gunakan jaringan internet yang stabil saat mengirim jawaban.</p></div>' + kartu +
      (semua ? '<button class="btn warn" data-act="hasil">Lihat hasil saya</button>' : '<div class="info">Hasil dan laporan muncul setelah ketiga sesi selesai.</div>') +
      '<button class="btn sec" data-act="keluar" style="margin-top:10px">Keluar</button></main><div class="foot">Kompas Karier - SMK Negeri 47 Jakarta</div>');
  }
  function JUR_NAMA(k) { for (var i = 0; i < Q.jurusan.length; i++) if (Q.jurusan[i].kode === k) return Q.jurusan[i].nama; return k; }

  // ---------- ALUR SESI ----------
  function mulaiSesi(n) {
    if (!ST.run || ST.run.sesi !== n) ST.run = { sesi: n, bi: 0, ii: 0, fase: "intro", mulai: 0 };
    simpan(); lanjutRun();
  }
  function lanjutRun() {
    var r = ST.run, bl = bangunBlok(r.sesi);
    if (r.fase === "kirim" || r.bi >= bl.length) return tampilKirim();
    var b = bl[r.bi];
    if (r.fase === "intro") return tampilIntro(b, bl.length);
    // fase soal: periksa waktu
    if (b.limit && (Date.now() - r.mulai) / 1000 >= b.limit) return selesaiBlok(true);
    tampilSoal();
  }
  function tampilIntro(b, total) {
    stopTick();
    var js = b.items.length;
    tampil(atas(Q.sesi[ST.run.sesi - 1].judul, "Bagian " + (ST.run.bi + 1) + " dari " + total) +
      '<main><div class="card"><h1>' + esc(b.judul) + '</h1><p>' + js + " soal" + (b.limit ? " &middot; batas waktu <b>" + Math.round(b.limit / 60) + " menit</b>" : "") + "</p><p>" + esc(b.petunjuk) + "</p>" +
      (b.limit ? '<div class="info">Waktu mulai dihitung saat Anda menekan tombol Mulai. Pastikan Anda siap dan tidak akan terganggu.</div>' : "") + "</div>" +
      '<button class="btn" data-act="mulaiblok">Mulai</button><button class="btn sec" data-act="beranda">Kembali ke beranda</button></main>');
  }
  function mulaiBlok() {
    ST.run.fase = "soal"; ST.run.ii = 0; ST.run.mulai = Date.now(); simpan(); tampilSoal();
  }

  function tampilSoal() {
    var r = ST.run, bl = bangunBlok(r.sesi), b = bl[r.bi], it = b.items[r.ii], n = b.items.length;
    var tersimpan = ST.jawab[it.id];
    var isi = "";
    if (b.tipe === "mc") {
      var ord = acak(it.o.map(function (_, i) { return i; }), ST.profil.nisn + it.id);
      isi = ord.map(function (oi, pos) {
        return '<button class="opt' + (tersimpan === oi ? " on" : "") + '" data-act="pilih" data-v="' + oi + '"><span class="h">' + "ABCDE"[pos] + '</span><span class="sym">' + esc(it.o[oi]) + "</span></button>";
      }).join("");
    } else {
      var sk = b.skala;
      isi = [5, 4, 3, 2, 1].map(function (v) {
        return '<button class="opt' + (tersimpan === v ? " on" : "") + '" data-act="pilih" data-v="' + v + '"><span class="h">' + v + "</span><span>" + esc(sk[v - 1]) + "</span></button>";
      }).join("");
    }
    var terakhir = r.ii === n - 1;
    var stim = it.stim ? '<div class="stim sym">' + esc(it.stim) + "</div>" : "";
    tampil(atas(b.judul, "Soal " + (r.ii + 1) + " dari " + n, !!b.limit) +
      '<div class="bar"><i style="width:' + Math.round((r.ii + 1) / n * 100) + '%"></i></div>' +
      "<main>" + stim + '<div class="card"><div class="q sym">' + esc(it.q) + "</div>" + isi + "</div></main>" +
      '<div class="nav"><button class="btn sec" data-act="sebelum"' + (r.ii === 0 ? " disabled" : "") + ">Sebelumnya</button>" +
      '<button class="btn" id="bn" data-act="sesudah"' + (b.tipe === "lk" && tersimpan === undefined ? " disabled" : "") + ">" + (terakhir ? "Selesai bagian ini" : "Berikutnya") + "</button></div>");
    if (b.limit) mulaiTick(b);
  }

  function mulaiTick(b) {
    stopTick();
    var upd = function () {
      var sisa = b.limit - (Date.now() - ST.run.mulai) / 1000, el = document.getElementById("tm");
      if (sisa <= 0) { stopTick(); return selesaiBlok(true); }
      if (el) { el.textContent = pecah(sisa); el.classList.toggle("low", sisa <= 60); }
    };
    upd(); tickId = setInterval(upd, 1000);
  }
  function stopTick() { if (tickId) { clearInterval(tickId); tickId = null; } }

  function pilih(v) {
    var r = ST.run, b = blokSekarang(), it = b.items[r.ii];
    ST.jawab[it.id] = v; simpan();
    var btns = $app.querySelectorAll(".opt");
    Array.prototype.forEach.call(btns, function (x) { x.classList.toggle("on", Number(x.getAttribute("data-v")) === v); });
    var bn = document.getElementById("bn"); if (bn) bn.disabled = false;
    if (b.tipe === "lk" && r.ii < b.items.length - 1) setTimeout(function () { if (ST.run && ST.run.ii === r.ii && ST.run.fase === "soal") { ST.run.ii++; simpan(); tampilSoal(); } }, 280);
  }
  function sesudah() {
    var r = ST.run, b = blokSekarang();
    if (r.ii < b.items.length - 1) { r.ii++; simpan(); return tampilSoal(); }
    var kosong = b.items.filter(function (x) { return ST.jawab[x.id] === undefined; }).length;
    if (kosong && !window.confirm(kosong + " soal belum dijawab. Tetap selesaikan bagian ini? Anda tidak dapat kembali.")) return;
    selesaiBlok(false);
  }
  function sebelum() { if (ST.run.ii > 0) { ST.run.ii--; simpan(); tampilSoal(); } }

  function selesaiBlok(auto) {
    stopTick();
    var r = ST.run, bl = bangunBlok(r.sesi), b = bl[r.bi];
    var el = (Date.now() - r.mulai) / 1000; if (b.limit) el = Math.min(el, b.limit);
    ST.waktu[b.modul] = Math.round((ST.waktu[b.modul] || 0) + el);
    if (r.bi < bl.length - 1) { r.bi++; r.ii = 0; r.fase = "intro"; } else { r.fase = "kirim"; }
    simpan();
    if (auto) { tampil(atas("Waktu habis", "") + '<main><div class="card center"><h1>Waktu habis</h1><p>Jawaban Anda pada bagian ini sudah tersimpan.</p></div><button class="btn" data-act="lanjutrun">Lanjut</button></main>'); }
    else lanjutRun();
  }

  function tampilKirim(pesan, sedang) {
    stopTick();
    var n = ST.run.sesi;
    tampil(atas(Q.sesi[n - 1].judul, "Kirim jawaban") +
      '<main><div class="card center"><h1>Bagian selesai</h1><p>Anda telah menyelesaikan <b>' + esc(Q.sesi[n - 1].judul) + '</b>. Kirim jawaban sekarang. Sesi yang sudah dikirim tidak dapat diulang.</p></div>' + galat(pesan) +
      '<button class="btn" id="bk" data-act="kirim"' + (sedang ? " disabled" : "") + ">" + (sedang ? '<span class="spin"></span>Mengirim...' : "Kirim jawaban") + "</button></main>");
  }
  async function kirimSesi() {
    var n = ST.run.sesi, bl = bangunBlok(n), jwb = {}, waktu = {};
    bl.forEach(function (b) { b.items.forEach(function (it) { if (ST.jawab[it.id] !== undefined) jwb[it.id] = ST.jawab[it.id]; }); waktu[b.modul] = ST.waktu[b.modul] || 0; });
    tampilKirim("", true);
    var r = await API.simpan(ST.profil, n, jwb, waktu);
    if (!r.ok) return tampilKirim(r.pesan);
    ST.sesi[n - 1] = true; ST.run = null; simpan();
    if (ST.sesi.every(Boolean)) return bukaHasil();
    tampilBeranda();
  }

  // ---------- HASIL ----------
  async function bukaHasil() {
    tampil(atas("Hasil", "Memuat...") + '<main><div class="card center"><p><span class="spin"></span>Menyusun hasil Anda...</p></div></main>');
    var r = hasilCache ? { ok: true, hasil: hasilCache } : await API.hasil(ST.profil);
    if (!r.ok) return tampilBeranda(r.pesan);
    hasilCache = r.hasil;
    var p = { nama: ST.profil.nama, kelas: ST.profil.kelas, nisn: ST.profil.nisn };
    tampil(atas("Hasil saya", ST.profil.nama) + '<main><div class="toolbar no-print"><button class="btn" data-act="cetak">Cetak / simpan PDF</button><button class="btn sec" data-act="beranda">Kembali</button></div>' + Report.render(r.hasil, p) + "</main>");
  }

  // ---------- peristiwa ----------
  $app.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
    var a = el.getAttribute("data-act");
    if (a === "sesi") mulaiSesi(Number(el.getAttribute("data-n")));
    else if (a === "mulaiblok") mulaiBlok();
    else if (a === "pilih") pilih(Number(el.getAttribute("data-v")));
    else if (a === "sesudah") sesudah();
    else if (a === "sebelum") sebelum();
    else if (a === "lanjutrun") lanjutRun();
    else if (a === "kirim") kirimSesi();
    else if (a === "hasil") bukaHasil();
    else if (a === "cetak") window.print();
    else if (a === "beranda") tampilBeranda();
    else if (a === "keluar") { if (!ST.run || window.confirm("Keluar akan menghapus jawaban sesi yang belum dikirim dari ponsel ini. Lanjutkan?")) { reset(); tampilLogin(); } }
    else if (a === "pasang" && deferredInstall) { deferredInstall.prompt(); deferredInstall = null; }
  });
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredInstall = e; });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && ST.run && ST.run.fase === "soal") { var b = blokSekarang(); if (b && b.limit) mulaiTick(b); } });

  // ---------- mulai ----------
  async function mulai() {
    try {
      var r = await fetch("questions.json", { cache: "no-cache" });
      Q = await r.json();
    } catch (e) {
      $app.innerHTML = '<p class="muat">Gagal memuat soal. Periksa sinyal internet lalu muat ulang halaman.</p>';
      return;
    }
    if ("serviceWorker" in navigator) { try { navigator.serviceWorker.register("sw.js"); } catch (e) {} }
    if (ST.profil) {
      tampilBeranda();
      var r2 = await API.login(ST.profil);
      if (r2.ok) { ST.sesi = r2.sesi; simpan(); if (ST.sesi.every(Boolean) && ST.run) { ST.run = null; simpan(); } if (!ST.run || ST.run.fase !== "soal") tampilBeranda(); }
    } else tampilLogin();
  }
  mulai();
})();

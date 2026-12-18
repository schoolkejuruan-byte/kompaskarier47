/* Penyusun laporan hasil (HTML, siap cetak/simpan PDF). Seluruh angka berasal dari server; di sini hanya narasi. */
var Report = (function () {
  function esc(s) { return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function koma(x, d) { return (typeof x === "number" ? x.toFixed(d === undefined ? 1 : d) : "-").replace(".", ","); }

  var LBL = { 1: "Rendah", 2: "Kurang", 3: "Cukup", 4: "Baik", 5: "Tinggi" };
  var JUR_PENDEK = { AL: "Akuntansi Lembaga", BR: "Bisnis Ritel", MP: "MPLB", DK: "DKV", PS: "PSPT" };

  var KOG_DEF = {
    "Penalaran Verbal": "Kemampuan memahami bahasa, hubungan antarkata, dan menarik kesimpulan dari pernyataan",
    "Penalaran Non Verbal": "Kemampuan menganalisis pola, bentuk, dan simbol untuk menemukan aturannya",
    "Kemampuan Numerik": "Kemampuan mengolah angka dan menyelesaikan persoalan hitung",
    "Fleksibilitas Berpikir": "Kemampuan berpikir alternatif dan berganti aturan atau cara pandang untuk mencari jalan keluar",
    "Daya Tangkap": "Kemampuan menangkap dan menyerap isi pokok informasi serta perintah yang disampaikan"
  };

  var SIKAP = {
    "Ketelitian": ["Cepat, kurang memperhatikan detail", "Akurat, teliti, detail",
      ["Cenderung bekerja cepat sehingga detail kecil perlu dicek ulang.", "Cukup teliti; akan lebih baik bila hasil kerja diperiksa ulang.", "Teliti dan memperhatikan detail; cocok untuk tugas yang menuntut ketepatan."]],
    "Motivasi Berprestasi": ["Cenderung menunggu arahan", "Berinisiatif, menargetkan hasil terbaik",
      ["Cenderung menunggu arahan; target yang jelas akan membantu.", "Cukup termotivasi; perlu dijaga dengan target yang jelas.", "Berinisiatif dan mengejar hasil terbaik."]],
    "Ketahanan terhadap Tekanan": ["Mudah terpengaruh tekanan", "Tenang dan stabil di bawah tekanan",
      ["Mudah terpengaruh tekanan; perlu strategi mengatur waktu dan menenangkan diri.", "Cukup stabil, namun tetap perlu latihan saat tenggat menumpuk.", "Tenang dan tetap berpikir jernih saat ada tekanan."]],
    "Gaya Berpikir (Praktis - Imajinatif)": ["Praktis, sederhana", "Imajinatif, konseptual",
      ["Cenderung praktis dan menyukai langkah yang jelas.", "Seimbang antara cara praktis dan gagasan baru.", "Cenderung imajinatif dan menyukai gagasan baru."]],
    "Pengendalian Emosi": ["Spontan, ekspresif", "Terkendali dan tenang",
      ["Cenderung spontan; latihan memberi jeda sebelum bereaksi akan membantu.", "Cukup terkendali dalam kebanyakan situasi.", "Mampu mengendalikan emosi dengan baik."]],
    "Kepercayaan Diri": ["Hati-hati, cenderung ragu", "Yakin dan berani tampil",
      ["Cenderung ragu; mulai dari hal kecil untuk membangun keyakinan.", "Cukup percaya diri pada situasi yang dikenal.", "Yakin, berani tampil, dan berani mencoba hal baru."]],
    "Konsistensi": ["Perlu pendampingan menjaga fokus", "Fokus, jujur, disiplin",
      ["Perlu pendampingan agar fokus dan menyelesaikan komitmen.", "Cukup konsisten; pengingat dan jadwal akan membantu.", "Fokus, jujur, dan disiplin."]]
  };

  var RIA = {
    R: "Kecenderungan pada kegiatan praktis, bekerja dengan alat, perangkat, atau mesin.",
    I: "Kecenderungan pada kegiatan menganalisis, meneliti, dan memahami sebab-akibat.",
    A: "Kecenderungan pada seni, ekspresi, dan pekerjaan kreatif yang menuntut imajinasi.",
    S: "Kecenderungan membantu, melayani, mengajar, dan bekerja bersama orang lain.",
    E: "Kecenderungan memimpin, meyakinkan, berwirausaha, dan mengambil keputusan.",
    C: "Kecenderungan pada data, administrasi, dan pekerjaan yang rapi serta sistematis."
  };
  var KARIER_TIPE = {
    R: { kerja: "teknisi peralatan (kamera, studio, komputer), operator mesin produksi, teknisi jaringan", kuliah: "teknik elektro, teknik mesin, teknik informatika vokasi, teknologi rekayasa multimedia", wira: "jasa servis perangkat, usaha sablon atau percetakan kecil", prof: "Teknisi peralatan / produksi" },
    I: { kerja: "analis data junior, staf audit atau analis keuangan, peneliti pasar", kuliah: "statistika, sistem informasi, akuntansi, teknik industri", wira: "jasa analisis data atau konsultasi pembukuan UMKM", prof: "Analis data / keuangan" },
    A: { kerja: "desainer grafis, videografer dan editor, penulis naskah atau pembuat konten", kuliah: "desain komunikasi visual, film dan televisi, desain produk, multimedia", wira: "studio desain, jasa konten dan branding UMKM, merchandise kreatif", prof: "Desainer / pembuat konten kreatif" },
    S: { kerja: "staf layanan pelanggan, staf humas, pendamping atau asisten pengajar", kuliah: "administrasi bisnis, manajemen, hubungan masyarakat, pendidikan, psikologi", wira: "usaha jasa layanan, penyelenggara acara kecil", prof: "Staf layanan / humas" },
    E: { kerja: "supervisor toko, staf pemasaran dan penjualan, wirausahawan", kuliah: "manajemen, bisnis digital, pemasaran, administrasi niaga", wira: "toko daring dan reseller, ritel atau waralaba kecil", prof: "Pemasar / wirausahawan" },
    C: { kerja: "staf administrasi dan pembukuan, kasir dan staf keuangan, sekretaris dan staf arsip", kuliah: "akuntansi, administrasi perkantoran dan sekretari, manajemen keuangan dan perbankan", wira: "jasa pembukuan UMKM, jasa administrasi dan pengetikan", prof: "Staf administrasi / keuangan" }
  };
  var JALUR = {
    AL: { kerja: "Staf akuntansi atau administrasi keuangan, kasir, staf pembukuan.", kuliah: "Akuntansi, manajemen keuangan, perpajakan.", wira: "Jasa pembukuan UMKM; usaha dengan pencatatan keuangan yang rapi." },
    BR: { kerja: "Pramuniaga atau supervisor toko, staf inventori dan gudang, staf pemasaran ritel.", kuliah: "Manajemen ritel, bisnis, pemasaran.", wira: "Toko kelontong modern, toko daring, reseller." },
    MP: { kerja: "Staf administrasi, resepsionis, sekretaris.", kuliah: "Administrasi perkantoran, manajemen, administrasi bisnis.", wira: "Jasa administrasi dan acara kecil, asisten virtual." },
    DK: { kerja: "Desainer grafis junior, ilustrator, staf konten. Siapkan portofolio 5-8 karya terbaik.", kuliah: "Desain komunikasi visual, desain produk, multimedia.", wira: "Studio desain, merchandise, jasa branding UMKM." },
    PS: { kerja: "Kru produksi (kamerawan, editor, floor crew), asisten produser, staf konten.", kuliah: "Film dan televisi, penyiaran, ilmu komunikasi.", wira: "Rumah produksi kecil, jasa video acara." }
  };

  var FACET = {
    "Penalaran Verbal": ["Memahami bahasa dan menarik kesimpulan dengan baik", "Perbanyak membaca dan latihan menyimpulkan isi bacaan"],
    "Penalaran Non Verbal": ["Mudah menemukan pola dan aturan pada bentuk dan simbol", "Latih soal pola, gambar, dan logika bentuk"],
    "Kemampuan Numerik": ["Cekatan mengolah angka dan hitungan", "Perbanyak latihan hitungan harian dan soal cerita"],
    "Fleksibilitas Berpikir": ["Luwes mencari cara atau sudut pandang lain", "Biasakan mencari lebih dari satu cara menyelesaikan masalah"],
    "Daya Tangkap": ["Cepat menangkap isi pokok informasi dan perintah", "Catat poin penting dan ulangi instruksi sebelum bekerja"],
    "Ketelitian": ["Teliti dan memperhatikan detail", "Biasakan memeriksa ulang pekerjaan sebelum dikumpulkan"],
    "Motivasi Berprestasi": ["Berinisiatif dan menargetkan hasil terbaik", "Tetapkan target kecil yang jelas dan rayakan pencapaiannya"],
    "Ketahanan terhadap Tekanan": ["Tenang saat banyak tugas dan tenggat", "Latih manajemen waktu dan cara menenangkan diri saat tertekan"],
    "Pengendalian Emosi": ["Mampu mengendalikan emosi saat berhadapan dengan orang lain", "Latih jeda sejenak sebelum merespons saat emosi naik"],
    "Kepercayaan Diri": ["Yakin dan berani mencoba hal baru", "Mulai berpendapat dalam kelompok kecil untuk membangun keyakinan"],
    "Konsistensi": ["Disiplin, jujur, dan menepati komitmen", "Buat jadwal dan pengingat agar tugas selesai sesuai janji"],
    "Kesadaran Diri": ["Mengenali perasaan dan pemicu emosinya", "Biasakan menamai perasaan sendiri lewat jurnal singkat"],
    "Pengelolaan Emosi": ["Pulih dengan baik setelah kecewa", "Cari cara sehat menenangkan diri (olahraga, bercerita, istirahat)"],
    "Empati": ["Peka terhadap perasaan orang lain", "Latih mendengarkan sampai selesai sebelum menanggapi"],
    "Keterampilan Sosial": ["Mudah bekerja sama dan menyelesaikan perselisihan", "Perbanyak berlatih bekerja dalam tim dan memulai percakapan"],
    "Makna dan Tujuan": ["Punya arah dan tujuan hidup yang bermakna", "Tuliskan cita-cita dan langkah kecil menuju ke sana"],
    "Integritas dan Nilai": ["Berpegang pada prinsip dan menepati kata-kata", "Tetapkan prinsip pribadi dan latih konsisten menjalankannya"],
    "Syukur dan Ketenangan": ["Mudah bersyukur dan tenang", "Biasakan mencatat hal baik yang dialami setiap hari"],
    "Tanggung Jawab dan Kepedulian": ["Peduli dan bertanggung jawab pada lingkungan", "Ikut piket atau kegiatan sosial untuk melatih kepedulian"]
  };

  function bar(label, val, maks, teks, hl) {
    var w = Math.max(2, Math.round(val / maks * 100));
    return '<div class="brow"><div class="bl">' + esc(label) + '</div><div class="bt"><div class="bf' + (hl ? " hl" : "") + '" style="width:' + w + '%"></div></div><div class="bv">' + esc(teks) + "</div></div>";
  }
  function sec(t) { return '<div class="sec">' + esc(t) + "</div>"; }
  function tier(tingkat) { return tingkat <= 2 ? 0 : tingkat === 3 ? 1 : 2; }

  function facets(h) {
    var f = [];
    h.kognitif.aspek.forEach(function (a) { f.push({ k: a.nama, n: a.skor / 7 }); });
    h.sikap.forEach(function (a) { if (a.rata !== null && a.nama.indexOf("Gaya Berpikir") !== 0) f.push({ k: a.nama, n: (a.rata - 1) / 4 }); });
    h.eq.dimensi.concat(h.sq.dimensi).forEach(function (a) { if (a.rata !== null) f.push({ k: a.nama, n: (a.rata - 1) / 4 }); });
    h.bakat.aspek.forEach(function (a) { f.push({ k: a.nama, n: a.skor / 5, bakat: true }); });
    return f;
  }
  function kekuatanPengembangan(h) {
    var f = facets(h).map(function (x, i) { x.i = i; return x; });
    var urut = f.slice().sort(function (a, b) { return b.n - a.n || a.i - b.i; });
    var kuat = urut.filter(function (x) { return x.n >= 0.65; }).slice(0, 3);
    var lemah = urut.slice().reverse().filter(function (x) { return x.n <= 0.6; }).slice(0, 2);
    var k = kuat.map(function (x) { return x.bakat ? "Bakat jurusan menonjol pada " + x.k.toLowerCase() : (FACET[x.k] || [x.k])[0]; });
    var g = lemah.map(function (x) { return x.bakat ? "Perdalam " + x.k.toLowerCase() + " lewat praktik dan latihan sesuai jurusan" : (FACET[x.k] || ["", x.k])[1]; });
    if (!k.length) k.push("Potensi Anda masih berkembang; terus asah lewat latihan dan pengalaman");
    if (!g.length) g.push("Pertahankan dan terus asah seluruh aspek lewat pengalaman nyata");
    return { kuat: k, kembang: g };
  }

  function render(h, p) {
    var logo = "icons/logo.jpg";
    var jur = h.jurusan, jurNama = h.jurusan_nama;
    var tgl = new Date();
    var tglTeks = tgl.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    function ph(n) {
      return '<div class="ph"><img src="' + logo + '" alt=""><div><div class="s1">SMK NEGERI 47 JAKARTA</div><div class="s2">Kompas Karier - Laporan Pemetaan Potensi dan Karier Siswa Kelas XII</div></div><div class="pn">Hal. ' + n + "/4</div></div>";
    }
    var kp = kekuatanPengembangan(h);
    var warn = h.validitas.perlu_konfirmasi ? '<div class="warnbox"><b>Catatan:</b> beberapa pola jawaban perlu dibahas bersama guru BK agar hasil ini dapat diyakini. Hasil di bawah tetap dapat dipakai sebagai gambaran awal.</div>' : "";

    // ---- halaman 1
    var lv = '<table class="lv"><tr><th class="l">Aspek</th>' + [1, 2, 3, 4, 5].map(function (i) { return "<th>" + LBL[i] + "</th>"; }).join("") + "<th>Skor</th></tr>";
    h.kognitif.aspek.forEach(function (a) {
      lv += '<tr><td class="l">' + esc(a.nama) + "</td>" + [1, 2, 3, 4, 5].map(function (i) { return '<td class="' + (i === a.tingkat ? "on" : "") + '">' + (i === a.tingkat ? "&#9679;" : "") + "</td>"; }).join("") + '<td class="n">' + a.skor + "/7</td></tr>";
    });
    lv += "</table>";
    var desk = h.kognitif.aspek.map(function (a) { return "<p><b>" + esc(a.nama) + "</b> - " + esc(KOG_DEF[a.nama]) + "; tergolong <b>" + esc(a.label.toLowerCase()) + "</b>.</p>"; }).join("");
    var gmax = Math.max.apply(null, h.gaya.map(function (g) { return g.persen || 0; }));
    var gaya = h.gaya.map(function (g) { return bar(g.nama, g.persen || 0, 100, (g.persen || 0) + "%", g.persen === gmax); }).join("");
    var p1 = '<section class="pg">' + ph(1) + '<div class="sec t">HASIL PEMETAAN POTENSI DAN KARIER</div>' + warn +
      '<table class="id"><tr><td class="k">Nama</td><td>' + esc(p.nama) + '</td></tr><tr><td class="k">Kelas</td><td>' + esc(p.kelas) + '</td></tr><tr><td class="k">NISN</td><td>' + esc(p.nisn || "") + '</td></tr><tr><td class="k">Jurusan</td><td>' + esc(jurNama) + '</td></tr><tr><td class="k">Tanggal laporan</td><td>' + esc(tglTeks) + "</td></tr></table>" +
      sec("ESTIMASI KEMAMPUAN KOGNITIF (SKRINING)") +
      '<div class="cat"><div><div class="m">Kategori estimasi</div><div class="big">' + esc(h.kognitif.kategori) + '</div><div class="m">Rentang acuan umum: ' + esc(h.kognitif.rentang) + " | Total benar " + h.kognitif.total + ' dari 35</div></div><div><div class="m">Cara membaca</div><div style="font-size:12.5px;line-height:1.35">Ini estimasi dari 35 soal singkat, bukan skor IQ resmi. Gunakan sebagai gambaran kekuatan belajar, bukan label tetap.</div></div></div>' +
      sec("GAMBARAN KOGNITIF PER ASPEK") + lv + sec("DESKRIPSI") + '<div class="box">' + desk + "</div>" +
      sec("GAYA BELAJAR (PREFERENSI)") + gaya + '<div class="mini">Gaya belajar hanya menggambarkan kebiasaan yang disukai, bukan batas kemampuan. Cobalah berbagai cara belajar.</div></section>';

    // ---- halaman 2
    var sk = "";
    h.sikap.forEach(function (a) {
      var meta = SIKAP[a.nama] || ["", "", ["", "", ""]];
      sk += '<div class="skl"><div class="nm">' + esc(a.nama.replace(" (Praktis - Imajinatif)", "")) + '</div><div class="bx">' + [1, 2, 3, 4, 5].map(function (i) { return '<span class="' + (i === a.tingkat ? "on" : "") + '">' + i + "</span>"; }).join("") + '</div><div class="po"><span>' + esc(meta[0]) + '</span><span style="text-align:right">' + esc(meta[1]) + '</span></div><div class="ds">' + esc(meta[2][tier(a.tingkat)]) + "</div></div>";
    });
    function eqsq(lst) { var mx = Math.max.apply(null, lst.map(function (x) { return x.rata || 0; })); return lst.map(function (x) { return bar(x.nama, x.rata || 0, 5, koma(x.rata), x.rata === mx); }).join(""); }
    var p2 = '<section class="pg">' + ph(2) + sec("GAMBARAN SIKAP KERJA DAN PERILAKU") +
      '<div class="mini">Tanda oranye menunjukkan posisi pada skala 1-5. Kedua ujung skala bukan "baik" atau "buruk", melainkan kecenderungan yang berbeda.</div>' + sk +
      sec("KECERDASAN EMOSI (EQ) DAN SPIRITUAL (SQ)") +
      '<div class="two"><div><div class="mini"><b>EQ - rata-rata ' + koma(h.eq.rata) + " (" + esc(LBL[h.eq.tingkat] || "-") + ")</b></div>" + eqsq(h.eq.dimensi) + '</div><div><div class="mini"><b>SQ - rata-rata ' + koma(h.sq.rata) + " (" + esc(LBL[h.sq.tingkat] || "-") + ")</b></div>" + eqsq(h.sq.dimensi) + "</div></div>" +
      '<div class="box" style="margin-top:6px"><p>EQ menggambarkan kemampuan mengenali dan mengelola emosi serta berhubungan dengan orang lain. SQ menggambarkan makna hidup, nilai, integritas, dan kepedulian, tanpa memandang agama atau keyakinan tertentu. Skala 1-5.</p></div></section>';

    // ---- halaman 3
    var top = h.minat.top;
    var ria = ["R", "I", "A", "S", "E", "C"].map(function (t) { return bar(t + " - " + h.minat.tipe[t].nama, h.minat.tipe[t].persen, 100, h.minat.tipe[t].persen + "%", top.indexOf(t) >= 0); }).join("");
    var riaDesc = top.map(function (t) { return "<p><b>" + t + " - " + h.minat.tipe[t].nama + " (" + h.minat.tipe[t].persen + "%)</b>: " + esc(RIA[t]) + "</p>"; }).join("");
    var th = 'style="background:#1F3F8F;color:#fff"';
    var bk = h.bakat.aspek.map(function (a) { return bar(a.nama, a.skor, 5, a.skor + "/5", false); }).join("");
    var p3 = '<section class="pg">' + ph(3) + sec("GAMBARAN MINAT KARIER (RIASEC)") + ria +
      '<div class="mini">Tipe tertinggi ditandai warna tua. Kode minat: <b>' + esc(h.minat.kode) + "</b></div>" + '<div class="box">' + riaDesc + "</div>" +
      '<div class="two" style="margin-top:8px"><div><table><tr><th ' + th + ">Urutan 3 minat tertinggi</th></tr>" + top.map(function (t, i) { return "<tr><td>" + (i + 1) + ". " + h.minat.tipe[t].nama + "</td></tr>"; }).join("") +
      "</table></div><div><table><tr><th " + th + ">Contoh profesi yang sejalan</th></tr>" + top.map(function (t, i) { return "<tr><td>" + (i + 1) + ". " + esc(KARIER_TIPE[t].prof) + "</td></tr>"; }).join("") + "</table></div></div>" +
      sec("BAKAT JURUSAN: " + jurNama.toUpperCase()) +
      '<div class="cat"><div><div class="m">Skor bakat jurusan</div><div class="big">' + h.bakat.total + '/20 &nbsp;<span class="tag">' + esc(h.bakat.kategori) + "</span></div></div></div>" + bk +
      '<div class="mini">Soal bakat disesuaikan dengan jurusan Anda dan berisi kemampuan dasar, pengetahuan dasar, serta penilaian situasi kerja.</div></section>';

    // ---- halaman 4
    var kc = h.kecocokan, fit = "", fitTeks = "";
    if (kc.dapatDihitung) {
      var urut = Object.keys(kc.skor).sort(function (a, b) { return kc.skor[b] - kc.skor[a]; });
      fit = urut.map(function (j) { return bar(JUR_PENDEK[j] + (j === jur ? " (jurusan Anda)" : ""), kc.skor[j], 100, String(kc.skor[j]), j === jur); }).join("");
      if (kc.label === "Selaras") fitTeks = "Pola minat Anda sejalan dengan jurusan saat ini.";
      else if (kc.label === "Sebagian selaras") fitTeks = "Pola minat Anda sebagian sejalan dengan jurusan saat ini; ada bidang lain yang juga menarik bagi Anda.";
      else fitTeks = "Pola minat Anda lebih dekat dengan bidang " + JUR_PENDEK[kc.terbaik] + ". Ini bukan berarti salah jurusan: diskusikan dengan guru BK dan jelajahi lewat magang atau proyek.";
      fitTeks = "Jurusan Anda berada di peringkat <b>" + kc.peringkat + " dari 5</b> menurut profil minat: <span class=\"tag\">" + esc(kc.label) + "</span>. " + esc(fitTeks);
    } else {
      fit = '<div class="mini">Kecocokan jurusan belum dapat dihitung karena pola jawaban minat sama untuk semua pernyataan. Silakan berdiskusi dengan guru BK.</div>';
    }
    var t1 = top[0], jl = JALUR[jur] || { kerja: "", kuliah: "", wira: "" }, kt = KARIER_TIPE[t1];
    var langkah = [kp.kembang[0] + ".", "Konsultasikan pilihan jalur dan persyaratannya dengan guru BK dan wali kelas.", "Ikuti magang, PKL, proyek, atau lomba untuk menambah pengalaman nyata sesuai jurusan."];
    var p4 = '<section class="pg">' + ph(4) + sec("KECOCOKAN MINAT DENGAN JURUSAN") + fit + (fitTeks ? '<div class="box" style="margin-top:5px"><p>' + fitTeks + "</p></div>" : "") +
      sec("KESIMPULAN DAN SARAN") +
      '<div class="two"><div class="box"><b>Kekuatan</b><ul>' + kp.kuat.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></div><div class="box"><b>Area pengembangan</b><ul>' + kp.kembang.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div></div>" +
      sec("BIMBINGAN KARIER SETELAH LULUS") +
      '<div class="col3"><div><h4>Bekerja</h4><div class="x">' + esc(jl.kerja) + " Sejalan dengan minat tertinggi Anda: " + esc(kt.kerja) + '.</div></div><div><h4>Kuliah</h4><div class="x">' + esc(jl.kuliah) + " Sejalan dengan minat: " + esc(kt.kuliah) + ". Periksa jalur seleksi resmi tahun berjalan (SNBP, SNBT, vokasi, mandiri).</div></div><div><h4>Wirausaha</h4><div class=\"x\">" + esc(jl.wira) + " Sejalan dengan minat: " + esc(kt.wira) + ". Mulailah dari proyek kecil.</div></div></div>" +
      '<div class="box" style="margin-top:8px"><b>Langkah tindak lanjut</b><ul>' + langkah.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
      '<div class="ttd"><div>Guru BK<div class="sp"></div>(........................................)</div><div>Wali Kelas<div class="sp"></div>(........................................)</div></div>' +
      '<div class="note">Laporan ini adalah hasil skrining untuk keperluan bimbingan karier di sekolah. Bukan diagnosis psikologis dan bukan skor IQ resmi; hasil dapat berubah seiring perkembangan siswa. Bila diperlukan pemeriksaan lebih lanjut, konsultasikan dengan psikolog berlisensi. Dokumen ini bersifat rahasia dan hanya untuk siswa, orang tua/wali, guru BK, wali kelas, dan pihak sekolah yang berwenang.</div></section>';

    return '<div class="rep">' + p1 + p2 + p3 + p4 + "</div>";
  }
  return { render: render, esc: esc };
})();

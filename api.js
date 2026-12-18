/* Komunikasi dengan server (Google Apps Script). Mode DEMO memakai server tiruan di dalam ponsel. */
var API = (function () {
  async function kirim(obj) {
    if (window.KK.DEMO && window.Mock) return window.Mock.panggil(obj);
    if (!/^https:\/\//.test(window.KK.API_URL)) {
      return { ok: false, pesan: "Aplikasi belum dihubungkan ke server. Hubungi guru BK atau admin sekolah." };
    }
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, 40000);
    try {
      var r = await fetch(window.KK.API_URL, {
        method: "POST", redirect: "follow", signal: ctl.signal,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(obj)
      });
      return await r.json();
    } catch (e) {
      return { ok: false, jaringan: true, pesan: "Tidak dapat terhubung ke server. Periksa sinyal, lalu coba lagi. Jawaban Anda aman di ponsel." };
    } finally { clearTimeout(t); }
  }
  return {
    login: function (p) { return kirim({ action: "login", nisn: p.nisn, tglLahir: p.tglLahir, nama: p.nama, kelas: p.kelas, jurusan: p.jurusan }); },
    simpan: function (p, sesi, jawaban, waktu) { return kirim({ action: "simpan", nisn: p.nisn, tglLahir: p.tglLahir, sesi: sesi, jawaban: jawaban, waktu: waktu }); },
    hasil: function (p) { return kirim({ action: "hasil", nisn: p.nisn, tglLahir: p.tglLahir }); }
  };
})();

// ==========================
// CONVERSATION (3/3): rekam suara, telepon & video call (WebRTC lewat Firestore "panggilan").
// Dimuat SETELAH chat.js.
// ==========================
(() => {
  const CT = window.CT;
  if (!CT || !CT.siap) { console.error("chat-call.js: chat.js belum termuat"); return; }
  const { NAMA, IK, $, toast, detik, lapor } = CT;
  try { init(); } catch (e) { lapor("chat-call", e); }
  function init() {
  const dock = $("ctDock");
  const siap = () => CT.siap(), kirim = (...a) => CT.kirim(...a), acak = o => CT.acak(o), bongkar = t => CT.bongkar(t);
  const atur = b => CT.atur(b), dockTampil = b => CT.dockTampil(b), aku = () => CT.aku();

  // ---------- rekam suara ----------
  let rekam = null, menyiapkan = false, batalRekam = false, tick, mulai = 0;
  const resetRekam = () => {
    clearInterval(tick);
    dock.classList.remove("merekam");
    $("ctMic").innerHTML = IK.mic;
    $("ctMic").setAttribute("aria-label", "Rekam suara");
  };
  $("ctBatal").onclick = () => { if (rekam) { batalRekam = true; rekam.stop(); } };
  $("ctMic").onclick = async () => {
    if (rekam) return rekam.state === "recording" ? rekam.stop() : undefined;
    if (menyiapkan) return;
    if (!siap()) { atur(true); return toast("Pilih dulu, HP ini punya siapa"); }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      return toast("HP/browser ini belum bisa rekam suara (butuh https dan browser terbaru)");
    menyiapkan = true;
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) {
      menyiapkan = false; console.error(e);
      return toast(e.name === "NotAllowedError" || e.name === "SecurityError" ? "Izin mikrofon ditolak. Aktifkan di pengaturan browser/aplikasi"
        : e.name === "NotFoundError" ? "Mikrofon tidak ditemukan" : "Mikrofon gagal dibuka (" + (e.name || "error") + ")");
    }
    try {
      const tipe = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find(t => MediaRecorder.isTypeSupported?.(t));
      const opsi = { audioBitsPerSecond: 24000 };
      if (tipe) opsi.mimeType = tipe;
      const potong = [], r = new MediaRecorder(s, opsi);
      batalRekam = false;
      const batas = setTimeout(() => r.state === "recording" && r.stop(), 60000);
      r.ondataavailable = e => e.data?.size && potong.push(e.data);
      r.onerror = () => toast("Perekam suara bermasalah");
      r.onstop = () => {
        clearTimeout(batas); resetRekam(); rekam = null;
        s.getTracks().forEach(t => t.stop());
        const lama = (Date.now() - mulai) / 1000;
        if (batalRekam) return;
        const blob = new Blob(potong, { type: r.mimeType || tipe || "audio/webm" });
        if (lama < 0.7 || blob.size < 600) return toast("Rekaman terlalu pendek");
        const fr = new FileReader();
        fr.onload = () => {
          if (fr.result.length > 900000) return toast("Rekaman terlalu panjang");
          kirim("suara", fr.result, { dur: Math.round(lama) });
        };
        fr.onerror = () => toast("Rekaman gagal dibaca");
        fr.readAsDataURL(blob);
      };
      r.start(250);
      rekam = r; mulai = Date.now();
      $("ctRecT").textContent = "0:00";
      tick = setInterval(() => $("ctRecT").textContent = detik((Date.now() - mulai) / 1000), 250);
      dock.classList.add("merekam");
      dockTampil(true);
      $("ctMic").innerHTML = IK.stop;
      $("ctMic").setAttribute("aria-label", "Kirim rekaman");
    } catch (e) {
      console.error(e);
      s.getTracks().forEach(t => t.stop());
      toast("Perekam suara gagal dimulai");
    } finally { menyiapkan = false; }
  };


  // ---------- telepon & video call ----------
  const ref = () => fb.doc(db, "panggilan", "aktif");
  let masuk = null, pc, stream, sesi = "", batasDering;
  const video = v => v === "video";

  function layar(info, jenis, angkat) {
    $("tp").className = "on" + (video(jenis) ? "" : " suara");
    $("tpInfo").textContent = info;
    $("tpAngkat").style.display = angkat ? "" : "none";
  }
  function selesai(hapus) {
    clearTimeout(batasDering);
    pc?.close(); pc = null;
    stream?.getTracks().forEach(t => t.stop()); stream = null;
    $("tpAku").srcObject = $("tpJauh").srcObject = null;
    $("tp").className = "";
    if (hapus && (sesi || masuk)) fb.deleteDoc(ref()).catch(console.error);
    sesi = ""; masuk = null;
  }
  async function sambungan(jenis) {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: video(jenis) });
    $("tpAku").srcObject = stream;
    const p = pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    stream.getTracks().forEach(t => p.addTrack(t, stream));
    p.ontrack = e => $("tpJauh").srcObject = e.streams[0];
    p.onconnectionstatechange = () => {
      if (p.connectionState === "connected") { clearTimeout(batasDering); $("tpInfo").textContent = "Tersambung"; }
      if (p.connectionState === "failed") { selesai(true); toast("Panggilan gagal tersambung"); }
    };
    return p;
  }
  const lengkap = p => new Promise(res => {
    if (p.iceGatheringState === "complete") return res();
    p.addEventListener("icegatheringstatechange", () => p.iceGatheringState === "complete" && res());
    setTimeout(res, 4000);
  });

  async function telepon(jenis) {
    if (!siap()) { atur(true); return toast("Pilih dulu, HP ini punya siapa"); }
    if (sesi || masuk) return;
    const s = sesi = String(Date.now());
    layar("Memanggil…", jenis, false);
    try {
      const p = await sambungan(jenis);
      await p.setLocalDescription(await p.createOffer());
      await lengkap(p);
      if (sesi !== s) return;
      await fb.setDoc(ref(), { dari: aku(), jenis, sesi: s, waktu: Date.now(), offer: await acak(p.localDescription) });
      batasDering = setTimeout(() => { selesai(true); toast("Tidak diangkat"); }, 45000);
    } catch (e) { console.error(e); selesai(true); toast("Gagal. Cek izin mikrofon/kamera"); }
  }

  $("ctTelp").onclick = () => telepon("suara");
  $("ctVideo").onclick = () => telepon("video");
  $("tpTutup").onclick = () => selesai(true);
  $("tpAngkat").onclick = async () => { // mic/kamera baru menyala setelah diangkat
    const m = masuk;
    if (!m) return;
    layar("Menyambungkan…", m.jenis, false);
    try {
      const offer = await bongkar(m.offer);
      const p = await sambungan(m.jenis);
      await p.setRemoteDescription(offer);
      await p.setLocalDescription(await p.createAnswer());
      await lengkap(p);
      sesi = m.sesi;
      await fb.setDoc(ref(), { ...m, answer: await acak(p.localDescription) });
    } catch (e) { console.error(e); selesai(true); toast("Gagal. Cek izin mikrofon/kamera"); }
  };

  async function padaPanggilan(snap) {
    const d = snap.docs.find(x => x.id === "aktif")?.data();
    if (!d) { if (masuk || (sesi && pc?.localDescription)) selesai(false); return; }
    if (d.dari === aku()) {
      if (d.sesi === sesi && d.answer && pc && !pc.remoteDescription)
        pc.setRemoteDescription(await bongkar(d.answer)).catch(console.error);
    } else if (!d.answer && !sesi && siap() && Date.now() - d.waktu < 45000) {
      masuk = d;
      layar(`${NAMA[d.dari]} ${video(d.jenis) ? "video call" : "menelepon"}…`, d.jenis, true);
      clearTimeout(batasDering);
      batasDering = setTimeout(() => selesai(false), 45000);
    }
  }


  CT.stopRekam = () => { if (rekam) { batalRekam = true; rekam.stop(); } };
  addEventListener("pagehide", () => selesai(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden && (sesi || masuk)) selesai(!!sesi); });

  window.addEventListener("load", () => {
    if (!window.fb || !window.db) return;
    fb.onSnapshot(fb.collection(db, "panggilan"), s => padaPanggilan(s).catch(console.error));
  });
  }
})();

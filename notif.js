// Notifikasi chat. Dimuat SETELAH chat.js.
(() => {
  const WORKER = ""; // <-- isi URL Cloudflare Worker, contoh "https://notif.namamu.workers.dev"
  const PUB = "BNcRIqiXIlF8LuF5naF26x8vAMp2wis-iMf83fvb9q36rO2xo4v8AWssQc_rTq5qud3LYnO9W26d1qjUDkEu8T0";
  const CT = window.CT;
  if (!CT || !CT.siap) return;
  const { $, toast, NAMA } = CT;
  const ref = siapa => fb.doc(db, "notif", siapa);
  const kunci = () => Uint8Array.from(atob(PUB.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

  async function daftar() {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunci() });
    await fb.setDoc(ref(CT.aku()), { sub: JSON.stringify(sub) });
  }

  const tombol = document.createElement("button");
  tombol.type = "button"; tombol.className = "ct-simpan"; tombol.textContent = "Aktifkan notifikasi";
  tombol.style.marginBottom = "10px";
  $("ctMasuk").before(tombol);
  tombol.onclick = async () => {
    if (!CT.siap()) return toast("Pilih dulu, HP ini punya siapa");
    if (!("PushManager" in window)) return toast("Browser ini belum bisa notifikasi");
    if (await Notification.requestPermission() !== "granted") return toast("Izin notifikasi ditolak");
    try { await daftar(); toast("Notifikasi aktif"); }
    catch (e) { console.error(e); toast("Gagal mengaktifkan notifikasi"); }
  };
  // ganti pemilik HP: daftarkan ulang atas nama yang baru
  document.querySelectorAll(".ct-seg button").forEach(b => b.addEventListener("click", () => {
    if (window.Notification?.permission === "granted") daftar().catch(console.error);
  }));

  CT.notif = async (jenis, isi) => {
    if (!WORKER) return;
    try {
      const lawan = CT.aku() === "surere" ? "sulala" : "surere";
      const snap = await fb.getDocs(fb.collection(db, "notif"));
      const data = snap.docs.find(d => d.id === lawan)?.data();
      if (!data) return;
      await fetch(WORKER, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        sub: JSON.parse(data.sub), judul: NAMA[CT.aku()],
        isi: jenis === "foto" ? "📷 Foto" : jenis === "suara" ? "🎤 Pesan suara" : isi }) });
    } catch (e) { console.error("notif", e); }
  };
})();

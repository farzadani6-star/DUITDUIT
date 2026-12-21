// Notifikasi chat. Dimuat SETELAH chat.js.
(() => {
  const WORKER = "https://notif.farzadani6.workers.dev";
  const PUB = "BAZJe7SBdJyQ6ytonXcG0B3OYaXCU6O3ywsIibgQAwcgnUkLRPzNPUb0iGarEnYH3D7l8ry_ifjW2dHVr2WPmaA";
  const CT = window.CT;
  if (!CT || !CT.siap) return;
  const { $, toast, NAMA } = CT;
  const ref = siapa => fb.doc(db, "notif", siapa);
  const kunci = () => Uint8Array.from(atob(PUB.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

  async function daftar() {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // daftar ulang kalau kuncinya sudah diganti
    if (sub && String(new Uint8Array(sub.options.applicationServerKey)) !== String(kunci())) { await sub.unsubscribe(); sub = null; }
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunci() });
    await fb.setDoc(ref(CT.aku()), { sub: JSON.stringify(sub) });
    // satu HP hanya boleh terdaftar atas satu nama
    const semua = await fb.getDocs(fb.collection(db, "notif"));
    for (const d of semua.docs)
      if (d.id !== CT.aku() && JSON.parse(d.data().sub).endpoint === sub.endpoint) await fb.deleteDoc(ref(d.id));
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
  // tes: kirim notif ke HP ini sendiri dan laporkan tiap langkah
  const tes = document.createElement("button");
  tes.type = "button"; tes.className = "ct-simpan"; tes.textContent = "Tes notifikasi";
  tes.style.marginBottom = "10px";
  tombol.after(tes);
  tes.onclick = async () => {
    const hasil = [];
    try {
      if (!CT.siap()) throw new Error("Pilih nama dulu");
      hasil.push("Nama: " + CT.aku(), "Izin: " + (await Notification.requestPermission()));
      await daftar();
      hasil.push("Daftar: berhasil");
      const snap = await fb.getDocs(fb.collection(db, "notif"));
      hasil.push("Terdaftar: " + snap.docs.map(d => d.id).join(", "));
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("Tes 1 (dari HP)", { body: "Notif lokal", icon: "./icon.png" });
      hasil.push("Tes 1: dikirim");
      const sub = await reg.pushManager.getSubscription();
      const r = await fetch(WORKER, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sub, judul: "Tes 2 (dari server)", isi: "Notif lewat Worker" }) });
      hasil.push("Tes 2: kode " + r.status + " / " + (await r.text()).slice(0, 60));
    } catch (e) { hasil.push("ERROR: " + (e.message || e)); }
    alert(hasil.join("\n"));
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

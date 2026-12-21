// ==========================
// CONVERSATION (2/3): inti. Enkripsi, pesan, wallpaper, bar bawah, pengaturan, buka/tutup chat.
// Firestore: "chat". Tanpa sandi: isi pesan diacak dengan kunci bawaan yang sama di kedua HP.
// ==========================
(() => {
  const CT = window.CT;
  if (!CT || !CT.IK) { console.error("chat.js: chat-ui.js belum termuat"); return; }
  const { IK, LATAR, FALLBACK, $, simpan, baca, toast, detik, lapor } = CT;
  try { init(); } catch (e) { window.__ctErr = e; lapor("chat", e); }
  function init() {
  let aku = baca("lkSaya"), calon = aku, F, berhentiChat, urutan = 0, pertama = true;
  const siap = () => !!aku;

  // ---------- enkripsi ----------
  const b64 = a => { let s = ""; new Uint8Array(a).forEach(c => s += String.fromCharCode(c)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const SANDI = "duitt-duitt-surere-sulala"; // kunci bawaan, sama di kedua HP
  const daftarKunci = {};
  const kunci = (sandi = SANDI) => daftarKunci[sandi] ||= (async () => {
    const enc = new TextEncoder();
    const dasar = await crypto.subtle.importKey("raw", enc.encode(sandi), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: enc.encode("duitt-chat"), iterations: 200000, hash: "SHA-256" },
      dasar, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  })();
  async function acak(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return b64(iv) + "." + b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await kunci(), new TextEncoder().encode(JSON.stringify(obj))));
  }
  async function bukaDengan(t, sandi) {
    const [iv, isi] = t.split(".");
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: un64(iv) }, await kunci(sandi), un64(isi))));
  }
  async function bongkar(t) {
    try { return await bukaDengan(t, SANDI); }
    catch (e) {
      const lama = baca("kmSandi"); // sandi dari versi lama, kalau masih tersimpan di HP ini
      if (lama && lama !== SANDI) return bukaDengan(t, lama);
      throw e;
    }
  }


  // ---------- wallpaper ----------
  function terapkanLatar() {
    const id = baca("ctLatar") || "home";
    const dim = baca("ctDim") === "" ? 25 : +baca("ctDim");
    const gelap = `linear-gradient(rgba(0,0,0,${dim / 100}),rgba(0,0,0,${dim / 100}))`;
    let lapis;
    if (id === "upload" && baca("ctLatarImg")) lapis = `url("${baca("ctLatarImg")}")`;
    else {
      const p = LATAR.find(x => x.id === id) || LATAR[0];
      lapis = p.id === "home" ? `url('bg.jpg'), ${FALLBACK}` : p.img;
    }
    const el = $("ct");
    el.style.backgroundImage = `${gelap}, ${lapis}`;
    el.style.backgroundSize = "cover";
    el.style.backgroundPosition = "center";
    el.style.backgroundRepeat = "no-repeat";
    document.querySelectorAll("#ctSw .sw").forEach(b => b.classList.toggle("on", b.dataset.id === id));
  }
  function bangunLatar() {
    const wadah = $("ctSw");
    LATAR.forEach(p => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sw"; b.dataset.id = p.id;
      b.setAttribute("aria-label", "Wallpaper " + p.nama);
      b.style.backgroundImage = p.kecil || p.img;
      b.innerHTML = `<span>${p.nama}</span>`;
      b.onclick = () => { simpan("ctLatar", p.id); terapkanLatar(); };
      wadah.appendChild(b);
    });
    const up = document.createElement("button");
    up.type = "button"; up.className = "sw up"; up.dataset.id = "upload";
    up.setAttribute("aria-label", "Pilih foto dari galeri");
    up.innerHTML = `${IK.image}Galeri`;
    up.onclick = () => $("ctLatarFile").click();
    wadah.appendChild(up);
    $("ctDim").value = baca("ctDim") === "" ? 25 : baca("ctDim");
    $("ctDim").oninput = e => { simpan("ctDim", e.target.value); terapkanLatar(); };
    terapkanLatar();
  }
  const perkecil = file => new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      res(c.toDataURL("image/jpeg", 0.78));
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("gambar")); };
    im.src = u;
  });
  $("ctLatarFile").onchange = async e => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const url = await perkecil(f);
      try { localStorage.setItem("ctLatarImg", url); } catch { return toast("Gambar terlalu besar untuk disimpan"); }
      simpan("ctLatar", "upload");
      terapkanLatar();
    } catch { toast("Gambar tidak bisa dibuka"); }
  };


  // ---------- bar bawah: sembunyi saat scroll ke atas, muncul saat scroll ke bawah ----------
  const dock = $("ctDock"), isi = $("ctIsi");
  let lastY = 0, fokus = false;
  const tahan = () => fokus || $("ctEmot").classList.contains("on") || dock.classList.contains("merekam");
  const dockTampil = b => dock.classList.toggle("sembunyi", !b);
  const keBawah = halus => {
    isi.style.scrollBehavior = halus ? "smooth" : "auto";
    isi.scrollTop = isi.scrollHeight;
  };
  isi.addEventListener("scroll", () => {
    const y = isi.scrollTop, d = y - lastY;
    const dekat = isi.scrollHeight - y - isi.clientHeight < 80;
    if (dekat || tahan()) dockTampil(true);
    else if (d > 8) dockTampil(true);
    else if (d < -8) dockTampil(false);
    if (Math.abs(d) > 8) lastY = y;
  }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => { isi.style.paddingBottom = dock.offsetHeight + 14 + "px"; }).observe(dock);
  $("ctTeks").onfocus = () => { fokus = true; dockTampil(true); };
  $("ctTeks").onblur = () => { fokus = false; };

  // ---------- pesan ----------
  async function kirim(jenis, isiPesan, extra = {}) {
    if (!siap()) { atur(true); toast("Pilih dulu, HP ini punya siapa"); return; }
    const balas = balasan;
    batalBalas();
    if (balas) extra = { ...extra, balas };
    try {
      await fb.addDoc(fb.collection(db, "chat"), { dari: aku, waktu: Date.now(), data: await acak({ jenis, isi: isiPesan, ...extra }) });
      CT.notif?.(jenis, isiPesan);
      return true;
    } catch (e) { balasan = balas; if (balas) $("ctBalas").classList.add("on"); console.error(e); toast("Gagal kirim. Cek koneksi dan Firestore Rules"); }
  }

  const labelHari = t => {
    const d = new Date(t), n = new Date(), k = new Date(n);
    k.setDate(n.getDate() - 1);
    if (d.toDateString() === n.toDateString()) return "Hari ini";
    if (d.toDateString() === k.toDateString()) return "Kemarin";
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  };

  function bubbleSuara(src, dur) {
    const w = document.createElement("div"), tb = document.createElement("button"), bar = document.createElement("div"), isiBar = document.createElement("i"), wkt = document.createElement("span");
    w.className = "ct-vn"; bar.className = "bar"; bar.appendChild(isiBar);
    tb.type = "button"; tb.setAttribute("aria-label", "Putar suara"); tb.innerHTML = IK.play;
    wkt.textContent = detik(dur || 0);
    const a = new Audio();
    a.preload = "metadata"; a.src = src;
    const total = () => Number.isFinite(a.duration) && a.duration > 0 ? a.duration : (dur || 0);
    tb.onclick = () => {
      if (!a.paused) return a.pause();
      document.querySelectorAll(".ct-vn").forEach(x => x._stop?.());
      a.play().catch(() => toast("Suara tidak bisa diputar di HP ini"));
    };
    a.onplay = () => tb.innerHTML = IK.pause;
    a.onpause = () => { tb.innerHTML = IK.play; };
    a.onended = () => { tb.innerHTML = IK.play; isiBar.style.width = "0"; wkt.textContent = detik(total()); };
    a.ontimeupdate = () => {
      const t = total();
      isiBar.style.width = t ? Math.min(100, a.currentTime / t * 100) + "%" : "0";
      wkt.textContent = detik(a.currentTime);
    };
    a.onerror = () => { wkt.textContent = "error"; };
    w._stop = () => a.pause();
    w.append(tb, bar, wkt);
    return w;
  }

  function zoomFoto(src) {
    const z = document.createElement("div");
    z.id = "ctZoom";
    z.appendChild(Object.assign(new Image(), { src }));
    z.onclick = () => z.remove();
    document.body.appendChild(z);
  }

  // ---------- status sampai / dibaca ----------
  let terakhir = [], idAkhir = "", sunting = null;
  const sudahTandai = new Set(), cache = new Map();
  const terbuka = () => $("ct").classList.contains("on") && !document.hidden;
  const ref = id => fb.doc(db, "chat", id);

  function tandai() {
    if (!siap()) return;
    terakhir.forEach(d => {
      const m = d.data();
      if (m.dari === aku) return;
      const ubah = {};
      for (const k of terbuka() ? ["sampai", "dibaca"] : ["sampai"]) {
        if (m[k] || sudahTandai.has(d.id + k)) continue;
        sudahTandai.add(d.id + k); // dicoba sekali saja, supaya tidak berulang kalau ditolak Rules
        ubah[k] = Date.now();
      }
      if (Object.keys(ubah).length) fb.updateDoc(ref(d.id), ubah).catch(e => console.error("status", e));
    });
  }
  document.addEventListener("visibilitychange", tandai);

  const ikonStatus = isiSvg => `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${isiSvg}</svg>`;
  const STATUS = {
    tunggu: ["Menunggu", ikonStatus('<circle cx="12" cy="14" r="7.5"/><path d="M12 14v-4M9 2.5h6M12 2.5v4M18 8l1.5-1.5"/>')],
    sampai: ["Sampai", ikonStatus('<path d="M6 4h5a8 8 0 0 1 0 16H6z"/>')],
    baca: ["Dibaca", ikonStatus('<path d="M7 20V4h6a4.5 4.5 0 0 1 0 9H7M12 13l6 7"/>')]
  };
  function statusPesan(m) {
    const kelas = m.dibaca ? "baca" : m.sampai ? "sampai" : "tunggu";
    const [teks, ikon] = STATUS[kelas];
    const el = document.createElement("span");
    el.className = "ct-st " + kelas; el.innerHTML = ikon;
    el.title = teks; el.setAttribute("role", "img"); el.setAttribute("aria-label", teks);
    return el;
  }

  // ---------- balas: geser chat ke kiri ----------
  let balasan = null;
  const ringkas = m => m.jenis === "foto" ? "📷 Foto" : m.jenis === "suara" ? "🎤 Pesan suara" : String(m.isi).slice(0, 80);
  function batalBalas() { balasan = null; $("ctBalas").classList.remove("on"); }
  function mulaiBalas(m) {
    batalEdit();
    balasan = { id: m.id, dari: m.dari, teks: ringkas(m) };
    $("ctBalasIsi").textContent = CT.NAMA[m.dari] + ": " + balasan.teks;
    $("ctBalas").classList.add("on");
    dockTampil(true);
    $("ctTeks").focus();
  }
  // geser di mana saja sejajar bubble, tidak harus kena bubblenya
  {
    let el = null, x = 0, y = 0, dx = 0, geser = false, sudah = false;
    isi.addEventListener("pointerdown", e => {
      sudah = false; geser = false; dx = 0; x = e.clientX; y = e.clientY;
      el = e.button === 0 && [...isi.querySelectorAll(".ct-b")].find(b => {
        const r = b.getBoundingClientRect();
        return y >= r.top && y <= r.bottom;
      });
    });
    isi.addEventListener("pointermove", e => {
      if (!el) return;
      const mx = e.clientX - x, my = e.clientY - y;
      if (!geser) {
        if (Math.abs(my) > 10) el = null; // sedang scroll
        else if (mx < -10) { geser = true; isi.setPointerCapture(e.pointerId); }
        return;
      }
      dx = Math.min(0, Math.max(-80, mx));
      el.style.transform = `translateX(${dx}px)`;
    });
    const lepas = e => {
      if (el && geser) {
        sudah = true;
        el.style.transform = "";
        if (e.type === "pointerup" && dx < -55) mulaiBalas(el._pesan);
      }
      el = null; geser = false;
    };
    isi.addEventListener("pointerup", lepas);
    isi.addEventListener("pointercancel", lepas);
    // habis digeser, foto/tombol jangan ikut terklik
    isi.addEventListener("click", e => { if (sudah) { e.stopPropagation(); e.preventDefault(); sudah = false; } }, true);
  }

  // ---------- tekan tahan: edit & hapus ----------
  const tutupMenu = () => $("ctMenu")?.remove();
  function batalEdit() {
    if (!sunting) return;
    sunting = null;
    $("ctTeks").value = "";
    $("ctEdit").classList.remove("on");
  }
  function bukaMenu(m) {
    if ($("ctMenu")) return;
    const latar = document.createElement("div"), kotak = document.createElement("div");
    latar.id = "ctMenu";
    latar.onclick = e => { if (e.target === latar) tutupMenu(); };
    const tombol = (teks, aksi) => {
      const t = document.createElement("button");
      t.type = "button"; t.textContent = teks; t.onclick = () => aksi(t);
      kotak.appendChild(t);
    };
    if (m.jenis === "teks") tombol("Edit", () => {
      tutupMenu();
      batalBalas();
      sunting = m;
      $("ctEdit").classList.add("on");
      dockTampil(true);
      $("ctTeks").value = m.isi;
      $("ctTeks").focus();
    });
    tombol("Hapus", t => {
      if (!t.dataset.yakin) { t.dataset.yakin = 1; t.textContent = "Yakin hapus?"; return; }
      tutupMenu();
      if (sunting?.id === m.id) batalEdit();
      if (balasan?.id === m.id) batalBalas();
      fb.deleteDoc(ref(m.id)).catch(e => { console.error(e); toast("Gagal hapus. Cek Firestore Rules"); });
    });
    latar.appendChild(kotak);
    $("ct").appendChild(latar);
  }
  function pasangTahan(el, m) {
    let timer, x, y, lama = false;
    const batal = () => clearTimeout(timer);
    const buka = () => { batal(); lama = true; bukaMenu(m); };
    el.addEventListener("pointerdown", e => {
      lama = false; x = e.clientX; y = e.clientY; batal();
      if (e.button === 0) timer = setTimeout(buka, 500);
    });
    el.addEventListener("pointermove", e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) batal(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(n => el.addEventListener(n, batal));
    el.addEventListener("contextmenu", e => { e.preventDefault(); buka(); });
    // setelah tekan tahan, jangan sampai foto/tombol suara ikut terklik
    el.addEventListener("click", e => { if (lama) { e.stopPropagation(); e.preventDefault(); lama = false; } }, true);
  }

  function buatBubble(m) {
    const b = document.createElement("div");
    b.className = "ct-b" + (m.dari === aku ? " aku" : "");
    if (m.jenis === "foto" && String(m.isi).startsWith("data:image/")) {
      const im = Object.assign(new Image(), { src: m.isi, draggable: false });
      im.onclick = () => zoomFoto(m.isi);
      b.appendChild(im);
    } else if (m.jenis === "suara" && String(m.isi).startsWith("data:audio/")) b.appendChild(bubbleSuara(m.isi, m.dur));
    else if (m.jenis === "kunci") { b.classList.add("kunci"); b.insertAdjacentHTML("afterbegin", IK.lock); b.appendChild(document.createTextNode(m.isi)); }
    else b.appendChild(document.createTextNode(m.isi));
    b.appendChild(document.createElement("small"));
    if (m.balas) {
      const q = document.createElement("div");
      q.className = "ct-kutip";
      q.append(Object.assign(document.createElement("b"), { textContent: CT.NAMA[m.balas.dari] || "" }), String(m.balas.teks));
      q.onclick = () => cache.get(m.balas.id)?.el?.scrollIntoView({ behavior: "smooth", block: "center" });
      b.prepend(q);
    }
    b._pesan = m;
    b.addEventListener("animationend", () => b.style.animation = "none"); // tidak berkedip saat status berubah
    if (m.dari === aku) pasangTahan(b, m);
    return b;
  }

  async function tampil(docs) {
    const giliran = ++urutan;
    const semua = await Promise.all(docs.map(async d => {
      const m = d.data(), kunciCache = aku + m.data;
      let c = cache.get(d.id);
      if (!c || c.kunci !== kunciCache) {
        let isiBuka;
        try { isiBuka = await bongkar(m.data); } catch { isiBuka = { jenis: "kunci", isi: "Pesan lama tidak bisa dibuka" }; }
        c = { kunci: kunciCache, isi: isiBuka };
        cache.set(d.id, c);
      }
      return { ...m, ...c.isi, id: d.id, c };
    }));
    if (giliran !== urutan) return;
    const dekat = isi.scrollHeight - isi.scrollTop - isi.clientHeight < 140;
    const anak = [];
    let hariIni = "";
    semua.forEach(m => {
      const h = new Date(m.waktu).toDateString();
      if (h !== hariIni) {
        hariIni = h;
        const p = document.createElement("div");
        p.className = "ct-hari"; p.textContent = labelHari(m.waktu);
        anak.push(p);
      }
      const b = m.c.el ||= buatBubble(m);
      const s = b.querySelector("small");
      s.textContent = (m.diedit ? "diedit " : "") + new Date(m.waktu).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      if (m.dari === aku) s.appendChild(statusPesan(m));
      anak.push(b);
    });
    if (!anak.length) {
      const k = document.createElement("div");
      k.className = "ct-kosong";
      k.innerHTML = `${IK.heart}Mulai percakapan kita`;
      anak.push(k);
    }
    const posisi = isi.scrollTop;
    isi.replaceChildren(...anak);
    const akhir = semua[semua.length - 1];
    const baruDariAku = akhir && akhir.id !== idAkhir && akhir.dari === aku;
    idAkhir = akhir?.id || "";
    if (pertama || dekat || baruDariAku) { keBawah(!pertama); pertama = false; }
    else { isi.style.scrollBehavior = "auto"; isi.scrollTop = posisi; }
    if (sunting && !semua.some(m => m.id === sunting.id)) batalEdit();
  }

  function dengarChat() {
    berhentiChat?.();
    if (!F || !siap()) return;
    pertama = true;
    terakhir = []; cache.clear(); batalEdit(); batalBalas(); tutupMenu();
    berhentiChat = F.onSnapshot(F.query(F.collection(db, "chat"), F.orderBy("waktu"), F.limitToLast(40)),
      { includeMetadataChanges: true }, s => { terakhir = s.docs; tandai(); tampil(s.docs); }, () => toast("Chat: cek Firestore Rules"));
  }

  $("ctKirim").onclick = async () => {
    const t = $("ctTeks").value.trim();
    if (!t) return;
    if (sunting) {
      const { id, balas } = sunting;
      batalEdit();
      try {
        await fb.updateDoc(ref(id), { data: await acak({ jenis: "teks", isi: t, balas }), diedit: Date.now() });
      } catch (e) { console.error(e); toast("Gagal edit. Cek koneksi dan Firestore Rules"); }
      return;
    }
    $("ctTeks").value = "";
    if (!await kirim("teks", t)) $("ctTeks").value = t;
  };
  $("ctTeks").onkeydown = e => { if (e.key === "Enter") $("ctKirim").click(); };
  $("ctBukaEmot").onclick = () => { $("ctEmot").classList.toggle("on"); dockTampil(true); };
  $("ctEmot").onclick = e => { if (e.target.tagName === "BUTTON") $("ctTeks").value += e.target.textContent; };

  $("ctFoto").onclick = () => siap() ? $("ctFile").click() : (atur(true), toast("Pilih dulu, HP ini punya siapa"));
  $("ctFile").onchange = async e => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const url = await compressImageSmart(f, 450);
      if (await kirim("foto", url)) // foto juga masuk galeri Home
        await fb.addDoc(fb.collection(db, "gallery"), { url, date: new Date().toISOString(), createdAt: Date.now() });
    } catch (err) { console.error(err); toast("Foto gagal dikirim"); }
  };


  // ---------- pengaturan & buka halaman ----------
  function tandaiNama() {
    document.querySelectorAll(".ct-seg button").forEach(b => b.classList.toggle("on", b.dataset.who === calon));
  }
  function atur(buka) { $("ctAtur").classList.toggle("on", buka); }
  document.querySelectorAll(".ct-seg button").forEach(b => b.onclick = () => {
    calon = aku = b.dataset.who; // langsung tersimpan, tidak perlu tombol simpan
    simpan("lkSaya", aku);
    tandaiNama(); dengarChat();
  });
  tandaiNama();
  bangunLatar();
  atur(!siap());
  $("ctSet").onclick = () => atur(!$("ctAtur").classList.contains("on"));
  isi.addEventListener("click", () => { if (siap()) atur(false); });
  $("ctMasuk").onclick = () => siap() ? atur(false) : toast("Pilih dulu, HP ini punya siapa");
  $("ctEditBatal").onclick = batalEdit;
  $("ctBalasBatal").onclick = batalBalas;
  window.bukaChat = () => {
    $("ct").classList.add("on");
    document.body.classList.add("chat-buka");
    try { dockTampil(true); keBawah(false); tandai(); } catch (e) { lapor("buka", e); }
  };
  $("ctKembali").onclick = () => {
    $("ct").classList.remove("on");
    document.body.classList.remove("chat-buka");
    $("ctEmot").classList.remove("on");
    CT.stopRekam?.();
    batalEdit(); batalBalas(); tutupMenu();
  };

  window.addEventListener("load", async () => {
    if (!window.fb || !window.db) return;
    F = await import("https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js");
    dengarChat();
  });

  // dipakai chat-call.js
  Object.assign(CT, { aku: () => aku, siap, acak, bongkar, kirim, atur, dockTampil, tampil });
  }
})();

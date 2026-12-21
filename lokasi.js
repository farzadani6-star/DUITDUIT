// ==========================
// PETA BERBAGI LOKASI (halaman Home)
// Firestore: collection "lokasi", 1 dokumen per orang
// ==========================
(() => {
  const home = document.getElementById("page-home");
  if (!home) return;

  const kucing = (bulu, garis) => `<svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
    <path d="M7 19 6 4l10 7h8l10-7-1 15c3 10-4 17-13 17S4 29 7 19z" fill="${bulu}" stroke="${garis}" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="14" cy="22" r="3" fill="#ffd54a"/><circle cx="26" cy="22" r="3" fill="#ffd54a"/>
    <path d="M14 20v4M26 20v4" stroke="#222" stroke-width="1.5"/>
    <path d="M18 27h4l-2 2z" fill="#ff8fc2"/>
    <path d="M4 26l8 1M4 31l8-2M36 26l-8 1M36 31l-8-2" stroke="${garis}" fill="none"/></svg>`;
  const ORANG = {
    surere: { nama: "Surere", warna: "#f97316", ikon: "🐈‍⬛", gambar: kucing("#1f1b24", "#6b6475") },
    sulala: { nama: "Sulala", warna: "#ec4899", ikon: "🐈", gambar: kucing("#ffffff", "#8a7f92") }
  };
  const LEAFLET = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";

  document.head.insertAdjacentHTML("beforeend", `<style>
  .lk{position:relative;margin:14px 0 20px;padding:18px 14px 14px;border-radius:28px;background:#fff0f7;color:#8a2352;border:3px dashed #ff9ec6;box-shadow:0 8px 20px rgba(255,143,194,.3);text-align:center}
  .lk::before{content:"";position:absolute;top:-12px;left:50%;width:90px;height:22px;transform:translateX(-50%) rotate(-3deg);background:repeating-linear-gradient(45deg,#ffc2dc,#ffc2dc 8px,#ffe3f0 8px,#ffe3f0 16px);opacity:.95}
  .lk h3{margin:0 0 10px;font-size:18px;color:#c2306f}
  .lk-peta{height:280px;border-radius:22px;border:5px solid #fff;overflow:hidden;background:#ffe3f0;isolation:isolate}
  .lk-aksi{display:flex;gap:8px;margin-top:12px}
  .lk select,.lk button{font:inherit;font-size:14px;min-height:44px;margin:0;border-radius:999px}
  .lk select{flex:1;min-width:0;width:auto;padding:0 12px;border:2px solid #ff9ec6;background:#fff;color:#8a2352}
  .lk button{flex:1;width:auto;padding:0 12px;border:0;background:#d63b7e;color:#fff;font-weight:700;box-shadow:0 4px 0 #a82560}
  .lk button:active{transform:translateY(3px);box-shadow:0 1px 0 #a82560}
  .lk button.stop{background:#7c5c8f;box-shadow:0 4px 0 #573d68}
  .lk p{margin:12px 0 0;font-size:13px;color:#8a2352}
  .lk-pin{width:46px;height:46px;border-radius:50%;border:3px solid;background:#ffe3f0;box-shadow:0 3px 8px rgba(138,35,82,.35);display:grid;place-items:center}
  .lk .lk-judul{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:44px;padding:0 4px;background:none;box-shadow:none;color:#c2306f;font-size:17px}
  .lk .lk-judul:active{transform:none;box-shadow:none}
  .lk-gulung{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .3s ease,visibility .3s}
  .lk.buka .lk-gulung{grid-template-rows:1fr;visibility:visible}
  .lk-isi{min-height:0;overflow:hidden}
  .lk-isi .lk-peta{margin-top:10px}
  .lk-isi .lk-aksi{padding-bottom:4px}
  @media (prefers-reduced-motion:reduce){.lk-gulung{transition:none}}
  .lk{padding:10px;border:2px solid #fff;border-radius:30px;background:linear-gradient(160deg,#fff7fb,#ffe3f0)}
  .lk::before{display:none}
  .lk .lk-judul{min-height:56px;padding:0 10px 0 20px;border-radius:999px;background:linear-gradient(135deg,#ff8fc2,#d63b7e);color:#fff;box-shadow:0 6px 16px rgba(214,59,126,.35)}
  .lk .lk-nama{font-family:'Great Vibes',cursive;font-weight:400;font-size:27px}
  .lk #lkPanah{width:36px;height:36px;border-radius:50%;background:#fff;color:#d63b7e;display:grid;place-items:center}
  .lk{padding:8px}
  .lk .lk-judul{min-height:44px;padding:0 7px 0 16px}
  .lk .lk-nama{font-size:22px}
  .lk #lkPanah{width:30px;height:30px}
  .lk select,.lk .lk-aksi button{min-height:40px;font-size:13px}
  .lk-kotak{position:relative}
  </style>`);

  (home.querySelector(".scrapbook-header") || home.firstElementChild).insertAdjacentHTML("afterend", `
  <section class="lk">
    <button type="button" class="lk-judul" id="lkJudul" aria-expanded="false" aria-controls="lkGulung">
      <span class="lk-nama">💌 Lokasi Kita</span><span id="lkPanah">▾</span>
    </button>
    <div class="lk-gulung" id="lkGulung"><div class="lk-isi">
    <div class="lk-kotak"><div class="lk-peta" id="lkPeta"></div></div>
    <div class="lk-aksi">
      <select id="lkSaya" aria-label="HP ini milik">
        <option value="">HP ini punya…</option>
        <option value="surere">🐈‍⬛ Surere</option>
        <option value="sulala">🐈 Sulala</option>
      </select>
      <button type="button" id="lkTombol">Kirim posisiku 💕</button>
    </div>
    <p id="lkInfo">Memuat peta…</p>
    <p id="lkStatus" role="status" hidden></p>
    </div></div>
  </section>`);

  const $ = id => document.getElementById(id);
  const sel = $("lkSaya"), btn = $("lkTombol");
  const marker = {};
  let data = {}, peta, watchId = null, timer, posisi, terakhirKirim = 0, sudahPas = false, garis;

  const simpan = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const baca = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
  const ref = id => fb.doc(db, "lokasi", id);
  const pesan = t => { $("lkStatus").textContent = t; $("lkStatus").hidden = !t; };

  function muatLeaflet() {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = LEAFLET + "leaflet.min.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = LEAFLET + "leaflet.min.js";
    js.onload = () => {
      peta = L.map("lkPeta").setView([-2.5, 118], 4);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: "&copy; OpenStreetMap"
      }).addTo(peta);
      new ResizeObserver(() => peta.invalidateSize()).observe($("lkPeta"));
      gambar();
    };
    js.onerror = () => pesan("Peta gagal dimuat. Cek koneksi.");
    document.head.appendChild(js);
  }

  const lalu = t => {
    const m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return "baru saja";
    if (m < 60) return m + " menit lalu";
    if (m < 1440) return Math.floor(m / 60) + " jam lalu";
    return Math.floor(m / 1440) + " hari lalu";
  };

  function jarak(a, b) { // meter
    const r = x => x * Math.PI / 180;
    const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 +
      Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(h));
  }

  function gambar() {
    const ada = Object.keys(ORANG).filter(id => data[id]);
    let teks = ada.map(id => `${ORANG[id].ikon} ${ORANG[id].nama}: ${lalu(data[id].waktu)}`).join(", ")
      || "Belum ada yang kirim posisi 🥺";
    if (ada.length === 2) {
      const j = jarak(data.surere, data.sulala);
      teks += j < 50 ? ". Lagi barengan 🥰" : `. Kangennya sejauh ${j < 1000 ? Math.round(j) + " m" : (j / 1000).toFixed(1) + " km"} 💗`;
    }
    $("lkInfo").textContent = teks;

    if (!peta) return;
    Object.entries(ORANG).forEach(([id, o]) => {
      const d = data[id];
      if (!d) { marker[id]?.remove(); delete marker[id]; return; }
      if (!marker[id]) marker[id] = L.marker([d.lat, d.lng], {
        title: o.nama,
        icon: L.divIcon({ className: "", iconSize: [46, 46], iconAnchor: [23, 23],
          html: `<div class="lk-pin" style="border-color:${o.warna}">${o.gambar}</div>` })
      }).addTo(peta).bindPopup(o.nama);
      else marker[id].setLatLng([d.lat, d.lng]);
    });
    garis?.remove();
    if (ada.length === 2) garis = L.polyline(ada.map(id => [data[id].lat, data[id].lng]),
      { color: "#d63b7e", weight: 3, dashArray: "2 10" }).addTo(peta);
    if (ada.length && !sudahPas && $("lkPeta").offsetWidth) {
      sudahPas = true;
      peta.fitBounds(ada.map(id => [data[id].lat, data[id].lng]), { padding: [40, 40], maxZoom: 16 });
    }
  }

  async function kirim(paksa) {
    if (watchId === null || !posisi || !window.fb || !window.db) return;
    if (!paksa && Date.now() - terakhirKirim < 20000) return;
    terakhirKirim = Date.now();
    try {
      await fb.setDoc(ref(sel.value), {
        lat: posisi.latitude, lng: posisi.longitude, waktu: Date.now()
      });
      pesan("");
    } catch (e) {
      console.error(e);
      pesan("Gagal kirim lokasi. Cek koneksi dan Firestore Rules.");
    }
  }

  function tampilTombol() {
    const aktif = watchId !== null;
    btn.textContent = aktif ? "Berhenti berbagi" : "Kirim posisiku 💕";
    btn.classList.toggle("stop", aktif);
    sel.disabled = aktif;
  }

  function berhentiPantau() {
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    clearInterval(timer);
    watchId = null;
    posisi = null;
    tampilTombol();
  }

  function mulai() {
    if (!sel.value) return pesan("Pilih dulu HP ini punya siapa.");
    if (!navigator.geolocation) return pesan("HP ini tidak mendukung lokasi.");
    pesan("Mencari lokasi…");
    let pertama = true;
    watchId = navigator.geolocation.watchPosition(
      p => {
        posisi = p.coords;
        kirim(pertama);
        pertama = false;
      },
      e => {
        if (e.code === 1) {
          berhentiPantau();
          simpan("lkAktif", "");
          pesan("Izin lokasi ditolak. Aktifkan di pengaturan browser.");
        } else pesan("Lokasi belum ketemu, masih dicoba…");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
    timer = setInterval(() => { if (!document.hidden) kirim(); }, 60000);
    simpan("lkAktif", "1");
    tampilTombol();
  }

  async function berhenti() {
    berhentiPantau();
    simpan("lkAktif", "");
    try {
      await fb.deleteDoc(ref(sel.value));
      pesan("Berbagi lokasi dimatikan.");
    } catch (e) {
      console.error(e);
      pesan("Lokasi terakhir belum terhapus. Cek koneksi, lalu bagikan dan matikan lagi.");
    }
  }

  let petaDimuat = false;
  function bukaTutup(buka) {
    home.querySelector(".lk").classList.toggle("buka", buka);
    $("lkJudul").setAttribute("aria-expanded", buka);
    $("lkPanah").textContent = buka ? "▴" : "▾";
    simpan("lkBuka", buka ? "1" : "");
    if (buka && !petaDimuat) { petaDimuat = true; muatLeaflet(); } // peta baru dimuat saat dibuka
  }
  $("lkJudul").addEventListener("click", () =>
    bukaTutup($("lkJudul").getAttribute("aria-expanded") !== "true"));

  sel.value = baca("lkSaya");
  sel.addEventListener("change", () => simpan("lkSaya", sel.value));
  btn.addEventListener("click", () => watchId === null ? mulai() : berhenti());

  window.addEventListener("load", () => {
    bukaTutup(!!baca("lkBuka"));
    if (!window.fb || !window.db) {
      btn.disabled = true;
      return pesan("Database belum tersambung. Muat ulang halaman.");
    }
    fb.onSnapshot(fb.collection(db, "lokasi"), snap => {
      data = {};
      snap.docs.forEach(d => { if (ORANG[d.id]) data[d.id] = d.data(); });
      gambar();
    }, e => {
      console.error(e);
      pesan("Lokasi tidak bisa dimuat. Cek Firestore Rules.");
    });
    if (baca("lkAktif") && sel.value) mulai();
    setInterval(gambar, 60000);
  });
})();

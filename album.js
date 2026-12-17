// Galeri home: satu folder per bulan, di dalamnya dipisah per tanggal
(() => {
  document.head.insertAdjacentHTML("beforeend", `<style>
#gallery.album{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 14px;padding:24px 14px;columns:auto!important}
.map{position:relative;border:0;background:none;padding:34px 0 0;cursor:pointer;font:inherit;color:#8a2352}
.map .back,.map .front{position:absolute;left:0;right:0;bottom:0;border-radius:6px 18px 18px 18px}
.map .back{top:22px;background:#f78fbb}
.map .back::before{content:"";position:absolute;top:-12px;left:0;width:45%;height:14px;border-radius:12px 18px 0 0;background:inherit}
.map img{position:absolute;top:6px;left:22%;width:56%;height:80px;object-fit:cover;border:4px solid #fff;border-radius:6px;box-shadow:0 3px 8px #0003;transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
.map img:nth-of-type(1){transform:rotate(-12deg) translateX(-18px)}
.map img:nth-of-type(2){transform:rotate(11deg) translateX(18px)}
.map .front{position:relative;display:block;margin-top:42px;padding:14px 8px 12px;background:linear-gradient(#ffc2dc,#ff9ec6);box-shadow:0 8px 16px #e0559033;font-weight:700;line-height:1.5}
.map .front small{display:block;font-weight:400}
.map:active img,.map.open img{transform:translateY(-16px) rotate(-6deg)}
.map.open img:nth-of-type(2){transform:translate(26px,-12px) rotate(14deg)}
.isi{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;padding:16px;border-radius:22px;background:#fff0f6;border:3px dashed #ff9ec6}
.hari{grid-column:1/-1;margin:6px 0 0;font-size:15px;color:#c2386f;text-align:center}
.foto{position:relative;background:#fff;padding:7px 7px 24px;box-shadow:0 6px 14px #0002;rotate:-3deg;animation:pop .45s cubic-bezier(.3,1.6,.5,1) backwards}
.foto:nth-of-type(even){rotate:3deg}
.foto img{display:block;width:100%;aspect-ratio:1;object-fit:cover}
.foto::after{content:"💗";position:absolute;bottom:3px;left:50%;translate:-50%;font-size:13px}
.foto button{position:absolute;top:-10px;right:-8px;width:28px;height:28px;border:0;border-radius:50%;background:#ff6fa8;color:#fff}
.hati{position:fixed;pointer-events:none;z-index:999;font-size:24px}
@keyframes pop{from{scale:.3;opacity:0}}
@media(prefers-reduced-motion:reduce){.map,.foto{animation:none}}
</style>`);

  let buka = null;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const kecil = new Map();
  let antre = Promise.resolve();
  const gambar = url => {
    const i = el("img");
    i.alt = "Foto kenangan";
    i.decoding = "async";
    if (kecil.has(url)) i.src = kecil.get(url);
    else antre = antre.then(async () => {
      if (!kecil.has(url)) {
        const asal = new Image();
        asal.src = url;
        await asal.decode();
        const c = el("canvas"), k = Math.min(1, 320 / asal.width);
        c.width = asal.width * k; c.height = asal.height * k;
        c.getContext("2d").drawImage(asal, 0, 0, c.width, c.height);
        kecil.set(url, c.toDataURL("image/jpeg", .7));
      }
      i.src = kecil.get(url);
    }).catch(() => { i.src = url; });
    return i;
  };

  function hati(x, y) {
    ["💖", "💕", "✨", "🌸", "💗", "🎀", "💞"].forEach((icon, n) => {
      const h = el("span", "hati", icon);
      h.style.left = x + "px"; h.style.top = y + "px";
      document.body.append(h);
      h.animate([{ transform: "scale(.3)", opacity: 1 }, { transform: `translate(${(n - 3) * 30}px,${-80 - Math.random() * 70}px) scale(1.2)`, opacity: 0 }], 1200).onfinish = () => h.remove();
    });
  }

  function folder() {
    const wall = document.getElementById("gallery");
    if (!wall) return;
    wall.innerHTML = "";
    wall.classList.add("album");
    const grup = new Map();
    [...photos]
      .map(p => ({ ...p, waktu: new Date(p.createdAt || p.date || 0) }))
      .sort((a, b) => b.waktu - a.waktu)
      .forEach(p => {
        const tgl = p.waktu.getTime() ? p.waktu.toLocaleDateString("id-ID", { month: "long", year: "numeric" }) : "Momen kita";
        grup.set(tgl, [...(grup.get(tgl) || []), p]);
      });

    grup.forEach((isi, tgl) => {
      const map = el("button", "map" + (buka === tgl ? " open" : ""));
      map.type = "button";
      const depan = el("span", "front", tgl);
      depan.append(el("small", "", `${isi.length} kenangan 💕`));
      map.append(el("span", "back"), ...isi.slice(0, 2).map(p => gambar(p.url)), depan);
      map.onclick = e => {
        buka = buka === tgl ? null : tgl;
        if (buka) hati(e.clientX, e.clientY);
        folder();
        document.querySelector(".isi")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
      wall.append(map);
      if (buka !== tgl) return;
      const kotak = el("div", "isi");
      let hari;
      isi.forEach((p, n) => {
        const label = p.waktu.getTime() ? p.waktu.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) : "Tanpa tanggal";
        if (label !== hari) kotak.append(el("h3", "hari", hari = label));
        const f = el("div", "foto");
        f.style.animationDelay = n * 70 + "ms";
        const img = gambar(p.url);
        img.onclick = () => openPhoto(p.url);
        const x = el("button", "", "✕");
        x.setAttribute("aria-label", "Hapus foto");
        x.onclick = () => deletePhoto(p.id);
        f.append(img, x);
        kotak.append(f);
      });
      wall.append(kotak);
    });
  }

  // Slideshow atas: satu <img> saja yang diganti, berhenti saat tidak terlihat
  let ke = 0, terlihat = true;
  const hero = document.getElementById("heroPhoto");
  function slide(geser) {
    if (!hero) return;
    if (!photos.length) return void (hero.innerHTML = '<div class="empty-hero">💕 upload foto duluu sayangg</div>');
    ke = (ke + geser + photos.length) % photos.length;
    let img = hero.querySelector("img");
    if (!img) {
      hero.innerHTML = '<div class="scrap-hero-card"><img class="hero-img" decoding="async" alt="Foto kenangan"><div class="scrap-star">✨</div></div>';
      img = hero.querySelector("img");
    }
    img.src = photos[ke].url;
    img.animate([{ opacity: .3 }, { opacity: 1 }], 400);
  }
  if (hero) {
    let x0 = 0;
    new IntersectionObserver(([e]) => terlihat = e.isIntersecting).observe(hero);
    hero.addEventListener("pointerdown", e => x0 = e.clientX);
    hero.addEventListener("pointerup", e => {
      const geser = e.clientX - x0, r = hero.getBoundingClientRect();
      slide(Math.abs(geser) > 50 ? (geser > 0 ? -1 : 1) : (e.clientX < r.left + r.width / 2 ? -1 : 1));
    });
    setInterval(() => { if (terlihat && !document.hidden) slide(1); }, 4000);
  }
  window.renderGallery = () => { slide(0); folder(); };
  if (typeof photos !== "undefined" && photos.length) window.renderGallery();

  // Upload dengan loading bar (menggantikan proses upload lama)
  let sibuk = false;
  document.addEventListener("change", async e => {
    if (e.target.id !== "photoInput") return;
    e.stopPropagation();
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || sibuk) return;
    sibuk = true;
    const layar = el("div"), teks = el("div"), jalur = el("div"), isi = el("div");
    layar.style.cssText = "position:fixed;left:16px;right:16px;bottom:24px;z-index:100000;background:#fff;color:#8a2352;padding:14px;border-radius:18px;box-shadow:0 8px 24px #0004;text-align:center";
    jalur.style.cssText = "height:12px;margin-top:8px;border-radius:9px;background:#ffe0ee;overflow:hidden";
    isi.style.cssText = "height:100%;width:0;background:#ff6fa8;transition:width .3s";
    jalur.append(isi); layar.append(teks, jalur); document.body.append(layar);
    let persen = 0, batas = 55;
    const tampil = judul => teks.textContent = `${judul} ${Math.round(persen)}%`;
    let judul = "Mengecilkan foto…";
    const jalan = setInterval(() => {
      persen += (batas - persen) * .12;
      isi.style.width = persen + "%";
      tampil(judul);
    }, 200);
    const lambat = setTimeout(() => judul = "Menunggu internet…", 15000);
    try {
      const url = await compressImageSmart(file, 700);
      persen = 60; batas = 95; judul = "Mengupload…";
      await fb.addDoc(fb.collection(db, "gallery"), { url, date: new Date().toISOString(), createdAt: Date.now() });
      persen = batas = 100; judul = "Berhasil diupload 💕";
    } catch (err) {
      console.error(err);
      judul = "Upload gagal, coba lagi 🥺";
    }
    clearTimeout(lambat); clearInterval(jalan);
    isi.style.width = persen + "%"; tampil(judul);
    setTimeout(() => { layar.remove(); sibuk = false; }, 1800);
  }, true);
})();

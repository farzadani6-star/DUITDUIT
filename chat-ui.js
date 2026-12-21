// ==========================
// CONVERSATION (1/3): tampilan. Ikon SVG, CSS, kerangka HTML, toast, wallpaper bawaan.
// Dimuat PERTAMA. Menyediakan window.CT untuk chat.js dan chat-call.js.
// ==========================
(() => {
  const CT = window.CT = {};
  // penampil error di layar (kalau ada yang gagal, pesannya kelihatan, bukan diam saja)
  const lapor = CT.lapor = (apa, e) => {
    console.error(apa, e);
    let el = document.getElementById("ctError");
    if (!el) {
      el = document.createElement("div");
      el.id = "ctError";
      el.style.cssText = "position:fixed;left:8px;right:8px;top:8px;z-index:2147483600;padding:10px 14px;border-radius:12px;background:#7f1d1d;color:#fff;font:12px/1.4 monospace;word-break:break-word";
      el.onclick = () => el.remove();
      document.body.appendChild(el);
    }
    el.textContent = "Chat error (" + apa + "): " + (e && e.message || e);
  };
  // cadangan: kalau chat.js belum/ gagal dimuat, tombol tetap memberi tahu penyebabnya
  window.bukaChat = () => lapor("belum siap", window.__ctErr || "chat.js tidak termuat. Cek urutan script di index.html");
  const jalan = () => { try { init(); } catch (e) { window.__ctErr = e; lapor("chat-ui", e); } };
  if (document.body) jalan(); else document.addEventListener("DOMContentLoaded", jalan);
  function init() {
  const NAMA = { surere: "Surere", sulala: "Sulala" };
  const EMOT = "😀 😂 🥰 😘 😍 🥺 😭 😡 😴 🤗 😎 🙄 👍 🙏 ❤️ 💔 🔥 🎉 🐈 🍜".split(" ");

  // ---------- ikon SVG ----------
  const svg = (p, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IK = {
    back: svg('<path d="M15 5l-7 7 7 7"/>', 24),
    phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    video: svg('<rect x="3" y="6" width="12" height="12" rx="3"/><path d="M15 10.5l6-3.5v10l-6-3.5z"/>'),
    set: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>'),
    smile: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>'),
    image: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M21 16l-5-5-8 9"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    send: svg('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'),
    stop: svg('<rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    play: svg('<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>', 20),
    pause: svg('<path d="M8.5 5v14M15.5 5v14" stroke-width="3.2"/>', 20),
    lock: svg('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 15),
    heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', 38),
    hang: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" transform="rotate(135 12 12)"/>', 28),
    call: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', 28)
  };

  // ---------- wallpaper ----------
  const FALLBACK = "linear-gradient(160deg,#ff9ac6,#7b4bd1)";
  const LATAR = [
    { id: "home", nama: "Home", img: "url('bg.jpg')", kecil: "url('bg.jpg'), " + FALLBACK },
    { id: "senja", nama: "Senja", img: "linear-gradient(165deg,#ffd1a9,#ff7eb6 50%,#6a3fb5)" },
    { id: "permen", nama: "Permen", img: "linear-gradient(165deg,#ffdde1,#ee9ca7)" },
    { id: "lavender", nama: "Lavender", img: "linear-gradient(165deg,#e0c3fc,#8ec5fc)" },
    { id: "mint", nama: "Mint", img: "linear-gradient(165deg,#c7f9cc,#80ed99 60%,#57cc99)" },
    { id: "malam", nama: "Malam", img: "linear-gradient(170deg,#1b1038,#3a1c5e 55%,#a23b72)" },
    { id: "gelap", nama: "Gelap", img: "linear-gradient(#1c1220,#1c1220)" }
  ];

  document.head.insertAdjacentHTML("beforeend", `<style>
  body.chat-buka{overflow:hidden}
  body.chat-buka .bottom-nav{display:none!important}
  #ct,#tp{position:fixed;inset:0;display:none;flex-direction:column;font-family:Poppins,sans-serif;-webkit-tap-highlight-color:transparent}
  #ct{z-index:2147480000;color:#4a1230;overflow:hidden;background:#2a0b1b center/cover no-repeat}
  #ct.on,#tp.on{display:flex}
  #ct button,#tp button{border:0;margin:0;padding:0;width:auto;min-height:0;font:inherit;background:none;color:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex:none;transition:transform .15s,background .2s}
  #ct button:active,#tp button:active{transform:scale(.9)}

  /* header */
  .ct-head{position:relative;z-index:5;flex:none}
  .ct-bar{display:flex;align-items:center;gap:6px;padding:calc(10px + env(safe-area-inset-top)) 10px 10px;background:rgba(30,5,25,.38);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-bottom:1px solid rgba(255,255,255,.18)}
  #ct .ct-ib{width:40px;height:40px;border-radius:50%;color:#fff;background:rgba(255,255,255,.14)!important}
  .ct-jdl{flex:1;min-width:0;text-align:center;color:#fff;line-height:1.15}
  .ct-jdl b{display:block;font-family:cursive;font-size:25px;font-weight:700;letter-spacing:3px;text-shadow:0 4px 14px rgba(0,0,0,.35);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ct-jdl small{display:block;font-size:11px;letter-spacing:1.5px;opacity:.85;text-shadow:0 2px 10px rgba(0,0,0,.3)}

  /* panel pengaturan */
  #ctAtur{font-family:Poppins,sans-serif;display:none;position:absolute;left:10px;right:10px;top:calc(100% + 8px);max-height:calc(100dvh - 130px);overflow:auto;padding:14px;border-radius:24px;background:rgba(255,255,255,.96);box-shadow:0 20px 50px rgba(0,0,0,.35);animation:ctTurun .22s ease}
  #ctAtur.on{display:block}
  @keyframes ctTurun{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
  .ct-ph{text-align:center;margin-bottom:14px;font-family:cursive;font-size:24px;letter-spacing:2px;color:#d63b7e}
  .ct-sec{margin-bottom:16px}
  .ct-sec h4{margin:0 0 8px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#b02a68}
  .ct-seg{display:flex;gap:8px}
  #ct .ct-seg button{flex:1;height:44px;border-radius:14px;background:#ffe3f0!important;color:#b02a68;font-weight:600;font-size:14px}
  #ct .ct-seg button.on{background:linear-gradient(135deg,#ff7eb6,#d63b7e)!important;color:#fff}
  .ct-sw{display:flex;gap:10px;overflow-x:auto;padding:4px 4px 8px}
  #ct .ct-sw .sw{width:54px;height:72px;border-radius:16px;background-size:cover;background-position:center;position:relative;box-shadow:0 2px 8px rgba(0,0,0,.2)}
  #ct .ct-sw .sw.on{box-shadow:0 0 0 3px #fff,0 0 0 6px #d63b7e}
  #ct .ct-sw .sw span{position:absolute;left:0;right:0;bottom:4px;text-align:center;font-size:9px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.6)}
  #ct .ct-sw .sw.up{flex-direction:column;gap:4px;background:#ffe3f0!important;color:#b02a68;font-size:10px;font-weight:600}
  .ct-dim{display:flex;align-items:center;gap:10px;font-size:11px;color:#b02a68}
  .ct-dim input{flex:1;accent-color:#d63b7e;margin:0}
  #ct .ct-simpan{width:100%;height:46px;border-radius:999px;background:linear-gradient(135deg,#ff7eb6,#d63b7e)!important;color:#fff;font-weight:600;font-size:15px;box-shadow:0 8px 20px rgba(214,59,126,.35)}

  /* isi pesan */
  #ctIsi{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:14px 12px 100px;display:flex;flex-direction:column;gap:7px;scroll-behavior:smooth}
  .ct-hari{align-self:center;margin:8px 0 2px;padding:4px 12px;border-radius:999px;font-size:11px;letter-spacing:.5px;color:#fff;background:rgba(0,0,0,.28);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
  .ct-b{position:relative;max-width:80%;align-self:flex-start;padding:9px 13px 6px;border-radius:20px 20px 20px 6px;background:rgba(255,255,255,.93);color:#4a1230;overflow-wrap:anywhere;white-space:pre-wrap;font-size:15px;line-height:1.4;box-shadow:0 4px 14px rgba(0,0,0,.12);animation:ctMuncul .25s ease}
  .ct-b.aku{align-self:flex-end;border-radius:20px 20px 6px 20px;background:linear-gradient(135deg,#ff7eb6,#d63b7e);color:#fff}
  @keyframes ctMuncul{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}
  .ct-b img{max-width:100%;max-height:300px;border-radius:14px;display:block;margin-bottom:2px;cursor:zoom-in}
  .ct-b small{display:block;font-size:10px;opacity:.65;text-align:right;margin-top:2px;white-space:normal}
  .ct-b.kunci{display:flex;align-items:center;gap:6px;font-style:italic;opacity:.85}
  .ct-kosong{margin:auto;text-align:center;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.4);font-family:cursive;letter-spacing:2px;font-size:16px}
  .ct-kosong svg{display:block;margin:0 auto 8px;opacity:.9}

  /* status & menu tekan tahan */
  .ct-st{display:inline-block;margin-left:4px;vertical-align:-2px}
  .ct-b small:has(.ct-st){opacity:1}
  .ct-st.baca{color:#8ff3ff;text-shadow:0 0 3px rgba(0,40,90,.55)}
  .ct-b.aku,.ct-b.aku img{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
  #ctMenu{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}
  #ctMenu div{display:flex;flex-direction:column;min-width:200px;padding:8px;border-radius:20px;background:#fff}
  #ct #ctMenu button{height:48px;font-weight:600;color:#b02a68}
  #ctEdit{display:none;align-items:center;justify-content:space-between;margin-bottom:8px;padding:8px 16px;border-radius:16px;background:rgba(255,255,255,.93);color:#b02a68;font-size:13px}
  #ctEdit.on{display:flex}
  #ct #ctEditBatal{font-weight:600}

  /* balas */
  #ctIsi,#ctIsi *{touch-action:pan-y}
  #ctIsi{overflow-x:hidden}
  .ct-b{transition:transform .15s}
  .ct-kutip{margin-bottom:5px;padding:5px 9px;border-left:3px solid #d63b7e;border-radius:8px;background:rgba(214,59,126,.12);font-size:12px;cursor:pointer}
  .ct-kutip b{display:block}
  .ct-b.aku .ct-kutip{border-color:#fff;background:rgba(255,255,255,.22)}
  #ctBalas{display:none;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;padding:8px 16px;border-radius:16px;background:rgba(255,255,255,.93);color:#b02a68;font-size:13px}
  #ctBalas.on{display:flex}
  #ctBalasIsi{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #ct #ctBalasBatal{font-weight:600}

  /* voice note */
  .ct-vn{display:flex;align-items:center;gap:10px;min-width:190px}
  #ct .ct-vn button{width:36px;height:36px;border-radius:50%;background:#d63b7e!important;color:#fff}
  #ct .ct-b.aku .ct-vn button{background:rgba(255,255,255,.95)!important;color:#d63b7e}
  .ct-vn .bar{flex:1;height:5px;border-radius:9px;background:rgba(214,59,126,.25);overflow:hidden}
  .ct-b.aku .ct-vn .bar{background:rgba(255,255,255,.35)}
  .ct-vn .bar i{display:block;height:100%;width:0;background:#d63b7e;border-radius:9px}
  .ct-b.aku .ct-vn .bar i{background:#fff}
  .ct-vn span{font-size:12px;font-variant-numeric:tabular-nums;min-width:34px;text-align:right}

  /* bar bawah (auto sembunyi) */
  #ctDock{position:absolute;left:0;right:0;bottom:0;z-index:4;padding:10px 10px calc(10px + env(safe-area-inset-bottom));transition:transform .28s ease,opacity .28s ease}
  #ctDock.sembunyi{transform:translateY(125%);opacity:0;pointer-events:none}
  #ctEmot{display:none;flex-wrap:wrap;justify-content:center;gap:2px;margin-bottom:8px;padding:8px;border-radius:24px;background:rgba(255,255,255,.93);box-shadow:0 8px 28px rgba(0,0,0,.25)}
  #ctEmot.on{display:flex}
  #ct #ctEmot button{width:42px;height:42px;font-size:24px}
  .ct-row{display:flex;align-items:center;gap:2px;padding:6px;border-radius:999px;background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 8px 28px rgba(0,0,0,.25)}
  #ct .ct-ik{width:40px;height:40px;border-radius:50%;color:#b02a68}
  #ct .ct-kirim{width:40px;height:40px;border-radius:50%;color:#fff;background:linear-gradient(135deg,#ff7eb6,#d63b7e)!important;box-shadow:0 4px 12px rgba(214,59,126,.4)}
  #ct #ctTeks#ctTeks#ctTeks{flex:1;min-width:0;width:auto;height:40px;min-height:40px;margin:0;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;color:#4a1230!important;font:400 15px Poppins,sans-serif!important;padding:0 6px!important}
  #ct #ctTeks#ctTeks#ctTeks::placeholder{color:#b07a95!important;opacity:1}
  #ct #ctTeks#ctTeks#ctTeks:focus{border:0!important;box-shadow:none!important}
  #ctRec,#ct #ctBatal{display:none}
  #ctRec{flex:1;align-items:center;gap:8px;padding-left:8px;color:#d63b7e;font-size:14px;font-weight:600}
  #ctRec i{width:11px;height:11px;border-radius:50%;background:#ef4444;animation:ctDenyut 1s infinite}
  #ctRec span{font-weight:400;opacity:.7}
  @keyframes ctDenyut{50%{opacity:.25;transform:scale(.8)}}
  #ctDock.merekam #ctRec,#ctDock.merekam #ct #ctBatal,#ct #ctDock.merekam #ctBatal{display:inline-flex}
  #ctDock.merekam #ctRec{display:flex}
  #ctDock.merekam #ctBukaEmot,#ctDock.merekam #ctFoto,#ctDock.merekam #ctTeks,#ctDock.merekam #ctKirim{display:none}
  #ctDock.merekam #ctMic{color:#fff;background:linear-gradient(135deg,#ff7eb6,#d63b7e)!important}

  /* toast & zoom foto (di atas semua layar) */
  #ctToast{position:fixed;left:50%;bottom:calc(100px + env(safe-area-inset-bottom));transform:translate(-50%,12px);z-index:2147483500;max-width:84%;padding:11px 18px;border-radius:999px;background:rgba(40,10,30,.92);color:#fff;font:500 13px Poppins,sans-serif;text-align:center;opacity:0;pointer-events:none;transition:.25s;box-shadow:0 10px 30px rgba(0,0,0,.4)}
  #ctToast.on{opacity:1;transform:translate(-50%,0)}
  #ctZoom{position:fixed;inset:0;z-index:2147483200;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.88)}
  #ctZoom img{max-width:96%;max-height:92%;border-radius:12px}

  /* telepon */
  #tp{z-index:2147481000;background:linear-gradient(170deg,#2a0b1b,#4a1a45);color:#fff;align-items:center;justify-content:center;gap:16px;padding:16px}
  #tp #tpInfo{font-family:cursive;font-size:22px;letter-spacing:2px;text-shadow:0 4px 14px rgba(0,0,0,.4)}
  #tp video{width:100%;max-width:420px;min-height:0;flex:1;border-radius:24px;background:#000;object-fit:cover}
  #tp video.kecil{flex:none;width:110px;height:146px;position:absolute;right:20px;top:20px;border:2px solid rgba(255,255,255,.6)}
  #tp.suara video{position:absolute;width:1px;height:1px;opacity:0}
  #tp .tp-tb{width:68px;height:68px;border-radius:50%;color:#fff;box-shadow:0 10px 26px rgba(0,0,0,.4)}
  #tp #tpAngkat{background:#22c55e}
  #tp #tpTutup{background:#ef4444}
  </style>`);

  document.body.insertAdjacentHTML("beforeend", `
  <div id="ct">
    <div class="ct-head">
      <div class="ct-bar">
        <button id="ctKembali" class="ct-ib" aria-label="Kembali">${IK.back}</button>
        <div class="ct-jdl"><b id="ctJudul">Conversation</b><small>Surere &amp; Sulala</small></div>
        <button id="ctTelp" class="ct-ib" aria-label="Telepon">${IK.phone}</button>
        <button id="ctVideo" class="ct-ib" aria-label="Video call">${IK.video}</button>
        <button id="ctSet" class="ct-ib" aria-label="Pengaturan">${IK.set}</button>
      </div>
      <div id="ctAtur">
        <div class="ct-ph">Pengaturan</div>
        <div class="ct-sec"><h4>HP ini punya siapa?</h4>
          <div class="ct-seg"><button type="button" data-who="surere">Surere</button><button type="button" data-who="sulala">Sulala</button></div></div>
        <div class="ct-sec"><h4>Wallpaper chat</h4>
          <div id="ctSw" class="ct-sw"></div>
          <div class="ct-dim"><span>Terang</span><input id="ctDim" type="range" min="0" max="70" step="5"><span>Gelap</span></div></div>
        <button id="ctMasuk" class="ct-simpan" type="button">Selesai</button>
      </div>
    </div>
    <div id="ctIsi"></div>
    <div id="ctDock">
      <div id="ctEmot">${EMOT.map(e => `<button type="button">${e}</button>`).join("")}</div>
      <div id="ctBalas"><span id="ctBalasIsi"></span><button id="ctBalasBatal" type="button">Batal</button></div>
      <div id="ctEdit"><span>Mengedit pesan</span><button id="ctEditBatal" type="button">Batal</button></div>
      <div class="ct-row">
        <button id="ctBukaEmot" class="ct-ik" aria-label="Emoji">${IK.smile}</button>
        <button id="ctFoto" class="ct-ik" aria-label="Kirim foto">${IK.image}</button>
        <input id="ctTeks" type="text" placeholder="Tulis pesan…" autocomplete="off" enterkeyhint="send">
        <div id="ctRec"><i></i><b id="ctRecT">0:00</b><span>Merekam…</span></div>
        <button id="ctBatal" class="ct-ik" aria-label="Batalkan rekaman">${IK.x}</button>
        <button id="ctMic" class="ct-ik" aria-label="Rekam suara">${IK.mic}</button>
        <button id="ctKirim" class="ct-kirim" aria-label="Kirim">${IK.send}</button>
      </div>
    </div>
    <input id="ctFile" type="file" accept="image/*" hidden>
    <input id="ctLatarFile" type="file" accept="image/*" hidden>
  </div>
  <div id="ctToast"></div>
  <div id="tp"><b id="tpInfo"></b><video id="tpJauh" autoplay playsinline></video><video id="tpAku" class="kecil" autoplay playsinline muted></video>
    <div style="display:flex;gap:36px"><button id="tpAngkat" class="tp-tb" aria-label="Angkat">${IK.call}</button><button id="tpTutup" class="tp-tb" aria-label="Tutup">${IK.hang}</button></div></div>`);
  const $ = id => document.getElementById(id);
  const simpan = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const baca = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };

  // toast sendiri (toast bawaan web tertutup layar chat, makanya error mic tadi tidak kelihatan)
  let timerToast;
  const toast = t => {
    const el = $("ctToast");
    el.textContent = t;
    el.classList.add("on");
    clearTimeout(timerToast);
    timerToast = setTimeout(() => el.classList.remove("on"), 3400);
  };
  const detik = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  Object.assign(CT, { NAMA, EMOT, IK, LATAR, FALLBACK, $, simpan, baca, toast, detik });
  }
})();

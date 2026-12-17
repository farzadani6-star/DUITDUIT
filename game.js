// Data dibagi lewat Firestore: game/penguin (field coin juga dipakai web utama)
const config = {
  apiKey: "AIzaSyBeubIUWKxtxShvHiQ9U7EKLDOWQanl3cw",
  authDomain: "money-8fe40.firebaseapp.com",
  projectId: "money-8fe40"
};
import { clamp, current, mode, react, paint } from "./penguin.js";
const $ = id => document.getElementById(id);
const room = $("room"), walker = $("walker"), peng = $("penguin");
const STATS = [["lapar","🍖 Kenyang","#ffb020"],["mood","❤️ Senang","#ff6a88"],["energi","⚡ Energi","#7f7fd5"],["bersih","🛁 Bersih","#2ecc8a"]];

let data = { coin: 10, pet: { lapar: 80, mood: 80, energi: 80, bersih: 80, sleeping: false, at: Date.now() } };
try { data = JSON.parse(localStorage.getItem("penguin2")) || data; } catch {}
let remote = null, lastAct = data.pet.act?.id, busyUntil = 0;

// Mengembalikan data baru, atau teks alasan kalau ditolak
function apply(old, type) {
  const p = current(old.pet); let coin = old.coin;
  if (type !== "sleep" && p.sleeping) return "Ssst… penguinnya lagi tidur.";
  if (type === "feed") {
    if (p.lapar > 95) return "Sudah kenyang!";
    if (coin < 5) return "Koin kurang. Elus dulu ya.";
    coin -= 5; p.lapar = clamp(p.lapar + 20);
  }
  if (type === "pet") {
    p.mood = clamp(p.mood + 8);
    if (Date.now() - (p.petAt || 0) > 60000) { coin += 1; p.petAt = Date.now(); }
  }
  if (type === "bath") {
    if (p.bersih > 90) return "Masih wangi, kok.";
    if (p.bersih < 60) coin += 3;
    p.bersih = 100;
  }
  if (type === "sleep") {
    if (!p.sleeping && p.energi > 85) return "belum ngantuk";
    p.sleeping = !p.sleeping;
  }
  p.act = { type, id: Date.now() + "-" + Math.random().toString(36).slice(2) };
  return { coin, pet: p };
}

const save = () => { try { localStorage.setItem("penguin2", JSON.stringify(data)); } catch {} };

function fx(icon, x, y, cls = "") {
  const e = document.createElement("span");
  e.className = "fx " + cls; e.textContent = icon;
  e.style.left = x + "%"; e.style.top = y + "%";
  $("fx").append(e);
  setTimeout(() => e.remove(), 2100);
}
const burst = (icon, n) => { for (let i = 0; i < n; i++) setTimeout(() => fx(icon, 25 + Math.random() * 50, 50 + Math.random() * 25), i * 180); };

function play(type) {
  if (type === "sleep") return;
  peng.classList.remove("walk");
  walker.style.left = "50%";
  busyUntil = Date.now() + 3000;
  if (type === "feed") { fx("🐟", 47, 60, "fish"); setTimeout(() => react(peng, "feed"), 900); }
  if (type === "pet") { react(peng, type); burst("💖", 5); }
  if (type === "bath") { react(peng, type); burst("🫧", 16); setTimeout(() => { react(peng, "pet"); burst("✨", 5); }, 3000); }
}

function render() {
  const p = current(data.pet);
  $("hud").innerHTML = STATS.map(([k, label, c]) => `<div>${label}<i><s style="width:${p[k]}%;background:${c}"></s></i></div>`).join("");
  $("coin").textContent = data.coin;
  $("lamp").textContent = p.sleeping ? "Bangunkan" : "Tidurkan";
  room.classList.toggle("sleep", p.sleeping);
  paint(peng, p);
}

async function act(type) {
  const next = apply(data, type);
  if (typeof next === "string") { peng.classList.remove("walk"); walker.style.left = "50%"; busyUntil = Date.now() + 1500; return mode(peng, "no", 1300); }
  data = next; lastAct = next.pet.act.id;
  play(type); render(); save();
  if (!remote) return;
  try {
    // transaksi: aksi dari dua HP tidak saling menimpa
    await remote.run(type, next.pet.act.id);
  } catch (e) {
    console.error(e);
    $("sync").textContent = "⚠️ Gagal sinkron";
  }
}
document.querySelectorAll("button").forEach(b => b.onclick = () => act(b.dataset.a));
peng.onclick = () => act("pet");

// Mata mengikuti jari
room.onpointermove = room.onpointerdown = e => {
  const r = peng.getBoundingClientRect();
  const x = Math.max(-4, Math.min(3, (e.clientX - r.left - r.width / 2) / 30));
  const y = Math.max(-2, Math.min(5, (e.clientY - r.top - r.height * .36) / 30));
  document.querySelectorAll("#mataKiri,#mataKanan,#penguin circle[r='2']").forEach(c => c.style.translate = `${x}px ${y}px`);
};


// Sesekali jalan-jalan
setInterval(() => {
  if (data.pet.sleeping || Date.now() < busyUntil) return;
  walker.style.left = 30 + Math.random() * 40 + "%";
  mode(peng, "walk", 2500);
}, 6000);

setInterval(() => {
  render();
}, 2000);
render();

async function connect() {
  const base = "https://www.gstatic.com/firebasejs/12.12.1/";
  const { initializeApp } = await import(base + "firebase-app.js");
  const fs = await import(base + "firebase-firestore.js");
  const db = fs.getFirestore(initializeApp(config));
  const ref = fs.doc(db, "game", "penguin");

  remote = {
    run: (type, id) => fs.runTransaction(db, async t => {
      const d = (await t.get(ref)).data() || {};
      const next = apply({ coin: d.coin || 0, pet: d.pet || data.pet }, type);
      if (typeof next === "string") return;
      next.pet.act.id = id;
      t.set(ref, next, { merge: true });
    })
  };

  fs.onSnapshot(ref, snap => {
    const d = snap.data() || {};
    data = { coin: d.coin ?? data.coin, pet: d.pet || data.pet };
    if (!d.pet && !snap.metadata.fromCache) fs.setDoc(ref, data, { merge: true });
    const a = data.pet.act;
    if (a && a.id !== lastAct) { lastAct = a.id; if (Date.now() - data.pet.at < 10000) play(a.type); }
    $("sync").textContent = snap.metadata.fromCache ? "📴 Offline" : "";
    render(); save();
  }, e => { console.error(e); $("sync").textContent = "⚠️ Akses ditolak"; });
}
connect().catch(e => { console.error(e); $("sync").textContent = "📴 Offline"; });

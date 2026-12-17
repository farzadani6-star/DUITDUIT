// Satu penguin untuk floating (index) dan game: bentuk, kondisi, animasi
export const clamp = v => Math.max(0, Math.min(100, v));

export function current(p) {
  const m = Math.max(0, Date.now() - p.at) / 60000;
  return { ...p, at: Date.now(),
    lapar: clamp(p.lapar - m * (p.sleeping ? .2 : .6)),
    mood: clamp(p.mood - m * (p.sleeping ? .1 : .4)),
    energi: clamp(p.energi + m * (p.sleeping ? 2 : -.35)),
    bersih: clamp(p.bersih - m * .3) };
}

const EXTRA = `<g class="x shut" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round"><path d="M35 50q7 6 14 0M71 50q7 6 14 0"/></g>
<path class="x brow" stroke="#24546b" stroke-width="2.5" stroke-linecap="round" d="M34 42l13-5M86 42l-13-5"/>
<g class="x open"><path fill="#f28a22" stroke="#c96a12" stroke-width="1" stroke-linejoin="round" d="M49 72Q60 98 71 72Z"/><path fill="#6e241c" d="M51 72Q60 91 69 72Z"/><path fill="#ff7b8a" d="M55 78q5-4 10 0q-5 5-10 0Z"/></g>
<path class="smile" fill="#f28a22" stroke="#c96a12" stroke-width="1" stroke-linejoin="round" d="M52 73Q60 85 68 73Z"/>
<path class="smile" fill="#ffa53d" stroke="#c96a12" stroke-width="1" stroke-linejoin="round" d="M47 72Q50 63 60 62Q70 63 73 72Q60 77 47 72Z"/>
<path class="x frown" fill="#f28a22" stroke="#c96a12" stroke-width="1" stroke-linejoin="round" d="M50 73Q60 84 70 73Q60 70 50 73Z"/>
<path class="x frown" fill="#ffa53d" stroke="#c96a12" stroke-width="1" stroke-linejoin="round" d="M47 74Q50 63 60 62Q70 63 73 74Q60 68 47 74Z"/>
<path fill="none" stroke="#ffd08a" stroke-width="2" stroke-linecap="round" d="M53 67q4-3 9-2"/>
<path class="x nope" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M36 45l11 5-11 5M84 45l-11 5 11 5"/>
<g class="x mud" fill="#73502f"><path d="M28 30q14-12 20 3t-12 14q-16-2-8-17zM84 88q16-8 17 7t-18 10q-9-9 1-17zM48 96q10-4 12 7t-12 5z"/></g>
<g class="x cap"><path fill="#e8566d" d="M27 18q28-30 62-9l17 24q-20-14-20 0-26-18-59-15z"/><circle cx="106" cy="36" r="7" fill="#fff"/></g>
<g font-size="22"><text class="x want" x="92" y="22">🍖</text><text class="x love" x="94" y="30">💖</text><text class="x zzz" x="100" y="14">💤</text><text class="x foam" x="4" y="104">🫧</text><text class="x foam" x="88" y="66">🫧</text><text class="x foam" x="22" y="28">🫧</text></g>`;

const CSS = `.pg{overflow:visible}.pg .x{display:none}
.pg #mulut,.pg ellipse[rx="18"]{display:none}
.pg .open{transform-origin:60px 72px}
.pg.happy .open{display:inline;transform:scaleY(.7)}
.pg ellipse[rx="6"],.pg ellipse[rx="8"],.pg ellipse[rx="7"]{transform-box:fill-box;transform-origin:center}
.pg{animation:pgBreathe 2.8s ease-in-out infinite}
.pg ellipse[rx="8"]{transform-origin:50% 10%;animation:pgWave 3s ease-in-out infinite}
.pg.blink ellipse[rx="6"]{transform:scaleY(.1)}
.pg.tired ellipse[rx="6"]{transform:scaleY(.45)}
.pg.sad .brow,.pg.sad .frown,.pg.hungry .frown,.pg.hungry .want,.pg.dirty .mud,.pg.sleep .shut,.pg.sleep .cap,.pg.sleep .zzz,.pg.happy .love,.pg.eat .open,.pg.eat .food,.pg.bath .foam{display:inline}
.pg.sad .smile,.pg.hungry .smile,.pg.eat .frown,.pg.eat .want{display:none}
.pg.sleep ellipse[rx="6"],.pg.sleep circle[r="2"],.pg.sleep .want{display:none}
.pg.happy ellipse[rx="12"]{opacity:.8}
.pg.pg.eat .smile{display:inline}.pg.pg.eat .frown{display:none}
.pg.happy{animation:pgHop .5s ease-in-out infinite}
.pg.bath{animation:pgShake .35s linear infinite}
.pg.walk{animation:pgShake .8s ease-in-out infinite}
.pg.walk ellipse[rx="7"]{animation:pgStep .4s ease-in-out infinite alternate}
.pg.eat .open{animation:pgMouth .36s ease-in-out infinite}
.pg.no .nope,.pg.no .frown{display:inline}
.pg.no ellipse[rx="6"],.pg.no circle[r="2"],.pg.no .smile,.pg.no .want,.pg.no .shut{display:none}
.pg.no ellipse[rx="12"]{opacity:.7}
@keyframes pgBreathe{50%{scale:1.03 .97}}
@keyframes pgWave{80%{rotate:25deg}}
@keyframes pgHop{50%{translate:0 -14px}}
@keyframes pgShake{25%{rotate:5deg}75%{rotate:-5deg}}
@keyframes pgStep{to{translate:0 -6px}}
@keyframes pgMouth{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
`;
document.head.insertAdjacentHTML("beforeend", `<style>${CSS}</style>`);

const timers = {};
export function mode(svg, name, ms) {
  svg.classList.add(name);
  clearTimeout(timers[name]);
  timers[name] = setTimeout(() => svg.classList.remove(name), ms);
}
export function react(svg, type) {
  if (type === "feed") mode(svg, "eat", 1800);
  if (type === "pet") mode(svg, "happy", 1500);
  if (type === "bath") mode(svg, "bath", 3000);
}
export function paint(svg, pet) {
  const p = current(pet), c = svg.classList;
  c.toggle("sleep", p.sleeping);
  c.toggle("hungry", !p.sleeping && p.lapar < 30);
  c.toggle("sad", !p.sleeping && p.mood < 30);
  c.toggle("tired", !p.sleeping && p.energi < 30);
  c.toggle("dirty", p.bersih < 45);
}

const svg = document.getElementById("penguin");
svg.classList.add("pg");
svg.insertAdjacentHTML("beforeend", EXTRA);
(function blink() {
  setTimeout(() => { mode(svg, "blink", 140); blink(); }, 1800 + Math.random() * 3000);
})();

// Halaman index: ikuti data game memakai Firebase yang sudah ada di sana
if (svg.closest(".floating-penguin")) {
  let pet, last;
  try { pet = JSON.parse(localStorage.getItem("penguin2"))?.pet; } catch {}
  if (pet) paint(svg, pet);
  setInterval(() => pet && paint(svg, pet), 2000);
  (function listen() {
    if (!window.fb || !window.db) return void setTimeout(listen, 500);
    window.fb.onSnapshot(window.fb.doc(window.db, "game", "penguin"), snap => {
      const koin = snap.data()?.coin;
      if (typeof koin === "number") {
        const lama = Number(localStorage.getItem("koinTerakhir") ?? koin);
        if (koin !== lama) popKoin(koin - lama);
        localStorage.setItem("koinTerakhir", koin);
      }
      const next = snap.data()?.pet;
      if (!next) return;
      pet = next;
      paint(svg, pet);
      if (pet.act && pet.act.id !== last && Date.now() - pet.at < 10000) react(svg, pet.act.type);
      last = pet.act?.id;
    }, e => console.error(e));
  })();
}

// Floating: kaki-tangan berayun saat diseret; diguncang → pusing → marah
const box = svg.closest(".container-penguin");
if (box) {
  svg.insertAdjacentHTML("beforeend", `<g class="x spin" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round">
<path d="M42 50a1.5 1.5 0 0 1 3 0a3 3 0 0 1-6 0a4.500 4.500 0 0 1 9 0a6 6 0 0 1-12 0"/><path d="M78 50a1.5 1.5 0 0 1 3 0a3 3 0 0 1-6 0a4.500 4.500 0 0 1 9 0a6 6 0 0 1-12 0"/></g>
<g class="x stars" font-size="16"><text x="14" y="10">⭐</text><text x="52" y="0">💫</text><text x="90" y="10">⭐</text></g>
<g class="x mad"><path stroke="#5a1010" stroke-width="4" stroke-linecap="round" d="M32 38l18 8M88 38l-18 8"/><text x="92" y="24" font-size="24">💢</text></g>`);
  document.head.insertAdjacentHTML("beforeend", `<style>
.pg.drag{animation:none;rotate:calc(var(--sway)*.4);transform-origin:50% 15%}
.pg.drag ellipse[rx="8"],.pg.drag ellipse[rx="7"]{animation:none;rotate:calc(var(--sway) + var(--lift))}
.pg.drag ellipse[cx="100"],.pg.drag ellipse[cx="80"]{rotate:calc(var(--sway) - var(--lift))}
.pg.drag ellipse[rx="7"]{transform-origin:50% -60%;translate:0 5px}
.pg.dizzy .spin,.pg.dizzy .stars,.pg.angry .mad,.pg.angry .frown{display:inline}
.pg.dizzy ellipse[rx="6"],.pg.dizzy circle[r="2"],.pg.angry .smile,.pg.dizzy .want{display:none}
.pg.dizzy .stars{transform-origin:60px 8px;animation:pgOrbit 1s ease-in-out infinite alternate}
.pg.dizzy:not(.drag){animation:pgWobble 1s ease-in-out infinite}
.pg.angry circle[r="55"],.pg.angry ellipse[rx="8"],.pg.angry ellipse[rx="7"]{fill:#e8636f}
.pg.angry:not(.drag){animation:pgShake .18s linear infinite}
@keyframes pgOrbit{from{translate:-14px 0}to{translate:14px 4px}}
@keyframes pgWobble{25%{rotate:14deg}75%{rotate:-14deg}}
</style>`);

  let last, target = 0, sway = 0, speed = 0, running = false, turns = [], busy = false;
  const limit = (v, n) => Math.max(-n, Math.min(n, v));

  function swing() {
    speed = (speed + (target - sway) * .18) * .82;
    sway += speed;
    target *= .85;
    svg.style.setProperty("--sway", sway + "deg");
    svg.style.setProperty("--lift", Math.min(70, Math.abs(sway) * 1.3 + (box.classList.contains("seret") ? 25 : 0)) + "deg");
    running = box.classList.contains("seret") || Math.abs(sway) > .5 || Math.abs(speed) > .5;
    svg.classList.toggle("drag", running);
    if (running) requestAnimationFrame(swing);
  }

  function dizzy() {
    busy = true; turns = [];
    mode(svg, "dizzy", 3000);
    navigator.vibrate?.(150);
    setTimeout(() => mode(svg, "angry", 3500), 3000);
    setTimeout(() => busy = false, 6500);
  }

  box.addEventListener("pointerdown", e => { last = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; turns = []; });
  box.addEventListener("pointermove", e => {
    if (!last || !box.classList.contains("seret")) return;
    const dx = e.clientX - last.x, dy = e.clientY - last.y, now = Date.now();
    target = limit(dx * 2.5, 50);
    // guncangan = arah gerak berbalik cepat berkali-kali
    if ((Math.abs(dx) > 4 && dx * last.dx < 0) || (Math.abs(dy) > 4 && dy * last.dy < 0)) turns.push(now);
    turns = turns.filter(t => now - t < 1500);
    if (turns.length >= 6 && !busy) dizzy();
    last = { x: e.clientX, y: e.clientY, dx: Math.abs(dx) > 4 ? dx : last.dx, dy: Math.abs(dy) > 4 ? dy : last.dy };
    if (!running) { running = true; requestAnimationFrame(swing); }
  });
  ["pointerup", "pointercancel"].forEach(n => box.addEventListener(n, () => last = null));
}

// Angka "+N" melayang di atas floating penguin saat koin bertambah
function popKoin(n) {
  const r = svg.getBoundingClientRect();
  const e = document.createElement("div");
  e.textContent = `${n > 0 ? "+" : ""}${n} 🪙`;
  e.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${Math.max(40, r.top)}px;translate:-50% 0;z-index:99999;pointer-events:none;white-space:nowrap;font:800 22px system-ui;color:#ffb300;text-shadow:0 2px 0 #7a4b00,0 0 8px #fff`;
  document.body.append(e);
  e.animate([{ transform: "translateY(10px) scale(.5)", opacity: 0 }, { transform: "translateY(-20px) scale(1.2)", opacity: 1, offset: .2 }, { transform: "translateY(-80px) scale(1)", opacity: 0 }], { duration: 2200, easing: "ease-out" }).onfinish = () => e.remove();
  mode(svg, n > 0 ? "happy" : "no", 1500);
}

// ==========================
// TAMPILAN ESTETIK: semua input & select di semua halaman
// ==========================
(() => {
  const INPUT = 'input:is([type="text"],[type="number"],[type="date"],[type="time"],[type="search"],:not([type])):not(#nbJumlah):not([data-jam]):not(#datePickerHidden):not(.finance-calc-display)';
  const panah = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9'%3E%3Cpath d='M2 2l5 5 5-5' fill='none' stroke='%232563eb' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

  document.head.insertAdjacentHTML("beforeend", `<style>
  ${INPUT}, select, textarea{
    box-sizing:border-box;min-height:42px;border:2px solid #93c5fd!important;border-radius:16px!important;
    background-color:#f3f8ff!important;color:#1e3a8a!important;font-family:Poppins,sans-serif!important;
    padding-left:14px!important;padding-right:12px!important;outline:none;color-scheme:light;
    box-shadow:0 3px 10px rgba(37,99,235,.15)!important}
  ${INPUT}::placeholder, textarea::placeholder{color:#5b7db1!important;opacity:1}
  ${INPUT}:focus, select:focus, textarea:focus{border-color:#2563eb!important;box-shadow:0 0 0 4px rgba(96,165,250,.35)!important}
  select{appearance:none;-webkit-appearance:none;pointer-events:none;background-image:${panah}!important;
    background-repeat:no-repeat!important;background-position:right 14px center!important;padding-right:36px!important}
  input[type="file"]::file-selector-button{border:0;border-radius:999px;padding:8px 14px;margin-right:10px;background:#2563eb;color:#fff;font:inherit}
  .pilih-latar{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,20,45,.55)}
  .pilih-kartu{width:100%;max-width:420px;max-height:70vh;overflow:auto;overscroll-behavior:contain;padding:10px 14px calc(18px + env(safe-area-inset-bottom));border-radius:30px 30px 0 0;background:linear-gradient(#f8fbff,#dbeafe)}
  .pilih-kartu::before{content:"💙";display:block;text-align:center;margin-bottom:6px}
  .pilih-kartu button{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:48px;margin:0 0 8px;padding:0 18px;border:2px solid #bfdbfe;border-radius:999px;background:#fff;color:#1e3a8a;font:600 15px Poppins,sans-serif;text-align:left;box-shadow:none}
  .pilih-kartu button[aria-selected="true"]{border-color:#2563eb;background:linear-gradient(135deg,#60a5fa,#2563eb);color:#fff}
  </style>`);

  function buka(select) {
    const latar = document.createElement("div");
    latar.className = "pilih-latar";
    const kartu = document.createElement("div");
    kartu.className = "pilih-kartu";
    kartu.setAttribute("role", "listbox");
    const tutup = () => { latar.remove(); select.focus({ preventScroll: true }); };

    [...select.options].forEach((o, i) => {
      if (o.disabled) return;
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", i === select.selectedIndex);
      b.textContent = o.textContent.trim();
      b.onclick = () => {
        const berubah = select.selectedIndex !== i;
        select.selectedIndex = i;
        tutup();
        if (berubah) ["input", "change"].forEach(n => select.dispatchEvent(new Event(n, { bubbles: true })));
      };
      kartu.appendChild(b);
    });

    latar.onclick = e => { e.stopPropagation(); if (e.target === latar) tutup(); };
    latar.appendChild(kartu);
    document.body.appendChild(latar);
  }

  // select tidak menerima sentuhan (popup bawaan HP tidak muncul), jadi dicek dari posisi tap
  document.addEventListener("click", e => {
    if (!e.clientX && !e.clientY) return;
    const s = [...(e.target.querySelectorAll?.("select") || [])].find(el => {
      const r = el.getBoundingClientRect();
      return !el.disabled && r.width && e.clientX >= r.left && e.clientX <= r.right &&
        e.clientY >= r.top && e.clientY <= r.bottom;
    });
    if (s) { e.preventDefault(); buka(s); }
  }, true);

  document.addEventListener("keydown", e => {
    if (e.target.tagName === "SELECT" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); buka(e.target); }
  });
})();

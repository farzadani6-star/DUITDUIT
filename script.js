// ==========================
// CONFIG
// ==========================
const SHEET_URL = "https://script.google.com/macros/s/AKfycbx2zrud9VaYCOFjH9rCz5b0gs1cKeTlN50zzbL-W3daHI6Ep5C0W6FOpdLOVZU4iiP8/exec";

// ==========================
// ELEMENT
// ==========================
const form = document.getElementById("form");
const tbody = document.getElementById("tbody");

const totalMasukEl = document.getElementById("totalMasuk");
const totalKeluarEl = document.getElementById("totalKeluar");
const saldoEl = document.getElementById("saldo");

const tipeSelect = document.getElementById("tipe");
const kategoriSelect = document.getElementById("kategori");
const ownerSelect = document.getElementById("owner");

const ketInput = document.getElementById("ket");
const jumlahInput = document.getElementById("jumlah");

// ==========================
// STATE
// ==========================
let currentDate = new Date().toISOString().split("T")[0];
let data = [];
let editId = null;
let cart = [];
// ==========================
// FORMAT
// ==========================
function formatRupiah(num) {
  return "Rp " + Number(num).toLocaleString("id-ID");
}

function cleanDate(tgl) {
  if (!tgl) return "";
  return tgl.split("T")[0];
}

function getMonthKey(dateStr) {
  const d = new Date(dateStr);
  return d.getFullYear() + "-" + (d.getMonth() + 1);
}

function formatBulanTahun(dateStr) {
  const bulan = [
    "Januari","Februari","Maret","April","Mei","Juni",
    "Juli","Agustus","September","Oktober","November","Desember"
  ];
  const d = new Date(dateStr);
  return `${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

// Tabungan dipisah dari pemasukan & pengeluaran
function isTabungan(item) {
  // hanya dari Tabungan Pribadi dan Tabungan Goals
  return /^(Menabung (sulala|surere)$|Ambil Tabungan (sulala|surere)$|Nabung - |Refund Goal - )/
    .test(item.ket || "");
}

// keluar = nabung (+), masuk = ambil/refund (-)
function nilaiTabungan(item) {
  return item.tipe === "keluar" ? item.jumlah : -item.jumlah;
}

// total = isi Dompet (Tabungan Pribadi) + Goals saat ini
function updateTotalTabungan() {
  const total =
    tabunganData.reduce((a, i) => a + Number(i.jumlah || 0), 0) +
    goals.reduce((a, g) => a + Number(g.terkumpul || 0), 0);
  document.getElementById("totalTabungan").textContent = formatRupiah(total);
}

function renderPanelTabungan(bulan) {
  updateTotalTabungan();
  document.getElementById("tabunganBulan").textContent = formatRupiah(bulan);

  const rows = data.filter(isTabungan).reverse();

  // tipe "keluar" = uang masuk tabungan, "masuk" = uang keluar tabungan
  const bagian = (judul, tipe) => {
    const list = rows.filter(i => i.tipe === tipe);
    const jumlah = list.reduce((a, i) => a + Number(i.jumlah || 0), 0);
    return `
      <details><summary class="tabungan-judul"><span>${judul}</span><span>${formatRupiah(jumlah)}</span></summary>
      ${list.map(i => `
        <div class="tabungan-row">
          <span>${i.ket}<small>${new Date(i.tanggal).toLocaleDateString("id-ID")}</small></span>
          <b>${formatRupiah(i.jumlah)}</b>
          <button onclick="deleteData('${i.id}')" aria-label="Hapus">🗑️</button>
        </div>`).join("") || "<p>Belum ada</p>"}</details>`;
  };

  document.getElementById("riwayatTabungan").innerHTML =
    bagian("⬇️ Masuk", "keluar") +
    bagian("⬆️ Keluar", "masuk");
}

// ==========================
// DATE NAV
// ==========================
function changeDate(offset) {
  const d = new Date(currentDate);
  d.setDate(d.getDate() + offset);
  currentDate = d.toISOString().split("T")[0];
  render();
}
window.changeDate = changeDate;

// ==========================
// DATE PICKER
// ==========================
function openDatePicker() {
  const picker = document.getElementById("datePickerHidden");
  if (!picker) return;

  const scrollY = window.scrollY;
  picker.showPicker?.();
  setTimeout(() => window.scrollTo(0, scrollY), 50);
}
window.openDatePicker = openDatePicker;

document.addEventListener("change", (e) => {
  if (e.target.id === "datePickerHidden") {
    currentDate = e.target.value;
    render();
  }
});

// ==========================
// INPUT FORMAT
// ==========================
jumlahInput.addEventListener("input", (e) => {
  let value = e.target.value.replace(/\D/g, "");

  if (!value) {
    e.target.value = "";
    return;
  }

  // cuma angka → ubah jadi 1.000 style (tanpa Rp)
  e.target.value = Number(value).toLocaleString("id-ID");
});

// ==========================
// CHART
// ==========================
const chart = new Chart(document.getElementById("myChart"), {
  type: "doughnut",
  data: {
    labels: ["Pemasukan", "Pengeluaran"],
    datasets: [{
      data: [0, 0],
      backgroundColor: ["#22c55e", "#ef4444"]
    }]
  }
});

const kategoriChart = new Chart(document.getElementById("kategoriChart"), {
  type: "pie",
  data: { labels: [], datasets: [{ data: [], backgroundColor: [] }] }
});

const ownerChart = new Chart(document.getElementById("ownerChart"), {
  type: "bar",
  data: {
    labels: ["SULALA", "SURERE"],
    datasets: [{ data: [0, 0], backgroundColor: ["#3b82f6", "#f97316"] }]
  }
});

const bulanChart = new Chart(document.getElementById("bulanChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      label: "Pemasukan",
      data: [],
      borderColor: "#22c55e",
      backgroundColor: "rgba(34,197,94,0.25)",
      fill: true,
      tension: 0.4
    }]
  }
});
window.addEventListener(
  "load",
  () => {

    const tabunganJumlahInput =

      document.getElementById(
        "tabunganJumlah"
      );

    if(!tabunganJumlahInput)
      return;

    tabunganJumlahInput
      .addEventListener(
        "input",
        (e) => {

          let value =

            e.target.value
            .replace(/\D/g,"");

          if(!value){

            e.target.value = "";

            return;

          }

          e.target.value =

            Number(value)
            .toLocaleString(
              "id-ID"
            );

        }
      );

  }
);
// ==========================
// COLORS
// ==========================
function generateColors(count) {
  return Array.from({ length: count }, (_, i) =>
    `hsl(${(360 / count) * i},70%,55%)`
  );
}

// ==========================
// SHOW CATEGORY
// ==========================
tipeSelect.addEventListener("change", () => {
  kategoriSelect.style.display =
    tipeSelect.value === "keluar" ? "block" : "none";
});

// ==========================
// FIREBASE
// ==========================
function startRealtime() {

  // ==========================
  // PENGUIN REF
  // ==========================
  const penguinRef =

    fb.doc(
      db,
      "game",
      "penguin"
    );

  // ==========================
  // REALTIME TRANSAKSI
  // ==========================
  fb.onSnapshot(

    fb.collection(
      db,
      "transaksi"
    ),

    (snap) => {

      data = snap.docs.map(d => {

        const raw =
          d.data();

        return {

          id:d.id,

          ...raw,

          tanggal:
            raw.tanggal ||
            new Date()
            .toISOString()

        };

      });

      // urut
      data.sort(
        (a,b)=>

        new Date(a.tanggal)
        -
        new Date(b.tanggal)
      );

      // render
      render(
        penguinRef
      );

    }

  );

  // ==========================
  // REALTIME COIN
  // ==========================
  fb.onSnapshot(

    penguinRef,

    (snap) => {

      if(
        snap.exists()
      ){

        const data =
          snap.data();

        penguinCoin =
          data.coin || 0;

        updateCoinUI();

      }

    }

  );

  // ==========================
  // REALTIME TABUNGAN
  // ==========================
  fb.onSnapshot(

    fb.collection(
      db,
      "tabungan"
    ),

    (snapshot) => {

      tabunganData =

        snapshot.docs.map(doc => ({

          id:doc.id,

          ...doc.data()

        }));

      setTimeout(() => {

        renderTabungan();

      },100);

    }

  );

}

// ==========================
// CRUD
// ==========================
async function addData(item) {
  await fb.addDoc(fb.collection(db, "transaksi"), item);
}

async function updateData(id, item) {
  await fb.updateDoc(fb.doc(db, "transaksi", id), item);
}

async function deleteData(id) {
  const target = data.find(d => d.id === id);
  if (target && target.tipe === "masuk" &&
      !bolehSaldo(-Number(target.jumlah || 0), "Nggak bisa dihapus, saldo jadi minus")) return;

  const yakin = await customConfirm("Hapus transaksi ini?");

  if (!yakin) return;

  await fb.deleteDoc(fb.doc(db, "transaksi", id));

  showToast("Dah terhaposs!", "success");
}
window.deleteData = deleteData;

function customConfirm(message) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");

    modal.innerHTML = `
      <div class="confirm-box">
        <p>${message}</p>
        <div class="confirm-btn">
          <button id="no">Batal</button>
          <button id="yes">Hapus</button>
        </div>
      </div>
    `;

    modal.className = "confirm-overlay";
    document.body.appendChild(modal);

    document.getElementById("yes").onclick = () => {
      modal.remove();
      resolve(true);
    };

    document.getElementById("no").onclick = () => {
      modal.remove();
      resolve(false);
    };
  });
}


// ==========================
// SUBMIT
// ==========================
form.addEventListener("submit", async (e) => {
  e.preventDefault();

const selectedDate =
  tanggalInput.value;

let finalTanggal;

// kalau user pilih tanggal
if(selectedDate){

  const now = new Date();

  const [year, month, day] =
    selectedDate.split("-");

  // jam dari input; kalau kosong pakai jam sekarang
  const [jam, menit] = jamInput.value
    ? jamInput.value.split(":")
    : [now.getHours(), now.getMinutes()];

  finalTanggal = new Date(

    year,

    month - 1,

    day,

    jam,

    menit,

    now.getSeconds()

  ).toISOString();

} else {

  finalTanggal =
    new Date().toISOString();

}

const item = {

  ket: ketInput.value,

  jumlah: parseInt(
    jumlahInput.value.replace(/\D/g, "")
  ),

  tipe: tipeSelect.value,

  kategori:
    tipeSelect.value === "keluar"
    ? kategoriSelect.value
    : "-",

  owner:
    tipeSelect.value === "masuk"
    ? ownerSelect.value
    : "-",

  tanggal: finalTanggal

};

  if (!(item.jumlah > 0)) return showToast("Jumlah belum diisi", "error");
  const eff = i => (i ? (i.tipe === "masuk" ? i.jumlah : -i.jumlah) : 0);
  const lama = editId ? data.find(d => d.id === editId) : null;
  if (!bolehSaldo(eff(item) - eff(lama))) return;

  if (!editId) await addData(item);
  else {
    await updateData(editId, item);
    editId = null;
  }

  form.reset();
  resetWaktu();
  kategoriSelect.style.display = "none";
});

// ==========================
// EDIT
// ==========================
function editData(id) {
  const item = data.find(d => d.id === id);
  if (!item) return;

  isiWaktu(new Date(item.tanggal));
  tanggalInput.dataset.manual = jamInput.dataset.manual = "1";
  ketInput.value = item.ket;
  jumlahInput.value = formatRupiah(item.jumlah);
  tipeSelect.value = item.tipe;

  if (item.tipe === "keluar") {
    kategoriSelect.style.display = "block";
    kategoriSelect.value = item.kategori;
  }

  ownerSelect.value = item.owner || "";
  syncPemilik();
  tampilkanInputKategori();
  editId = id;
}
window.editData = editData;

// ==========================
// RENDER
// ==========================
let penguinCoin = 0;

let lastIncomeCount = 0;

let firstLoadIncome = true;
let saldoGlobal = 0;

// saldo tidak boleh minus: delta negatif ditolak kalau saldo tidak cukup
function bolehSaldo(delta, pesan) {
  if (!Number.isFinite(delta) || delta >= 0 || saldoGlobal + delta >= 0) return Number.isFinite(delta);
  const rp = n => "Rp " + Number(n).toLocaleString("id-ID");
  showToast(pesan || `Saldo kurang! Tersedia ${rp(Math.max(saldoGlobal, 0))}, butuh ${rp(-delta)}`, "error");
  return false;
}

function render(
  penguinRef
){
  muatKategori();
  tbody.innerHTML = "";

  let totalMasukGlobal = 0;
  let totalKeluarGlobal = 0;

  let totalMasukBulan = 0;
  let totalKeluarBulan = 0;

  let kategoriMap = {};

  let ownerMap = {
    sulala: 0,
    surere: 0
  };

  let bulanMap = {};
  let tabunganTotal = 0;
  let tabunganBulanIni = 0;

  const currentMonth =
    getMonthKey(currentDate);

  // ==========================
  // FILTER + SORT
  // ==========================
  const list = data
    .filter(i =>
      cleanDate(i.tanggal)
      === currentDate
      && (!isTabungan(i) || i.tipe === "masuk")
    )
    .sort((a,b)=>
      new Date(a.tanggal) -
      new Date(b.tanggal)
    );

  let no = 1;

  // ==========================
  // HEADER TANGGAL
  // ==========================
  tbody.innerHTML = `

    <tr
      class="date-row"
      onclick="openDatePicker()"
    >

      <td colspan="7">

        <button
          onclick="
            event.stopPropagation();
            changeDate(-1)
          "
        >
          <
        </button>

        📅
        ${formatTanggalIndo(currentDate)}

        <button
          onclick="
            event.stopPropagation();
            changeDate(1)
          "
        >
          >
        </button>

        <input
          type="date"
          id="datePickerHidden"
          value="${currentDate}"

          style="
            position:fixed;
            bottom:0;
            left:0;
            opacity:0;
          "
        >

      </td>

    </tr>

  `;

  // ==========================
  // HITUNG TOTAL
  // ==========================
  data.forEach(item => {

    const d =
      new Date(item.tanggal);

    const itemMonth =
      getMonthKey(item.tanggal);

    if(isTabungan(item)){
      tabunganTotal += nilaiTabungan(item);
      if(itemMonth === currentMonth) tabunganBulanIni += nilaiTabungan(item);
      return;
    }

    // global
    if(item.tipe === "masuk"){

      totalMasukGlobal +=
        item.jumlah;

    } else {

      totalKeluarGlobal +=
        item.jumlah;

    }

    // bulanan
    if(itemMonth === currentMonth){

      // pemasukan
      if(item.tipe === "masuk"){

        totalMasukBulan +=
          item.jumlah;

        if(item.owner === "sulala"){

          ownerMap.sulala +=
            item.jumlah;

        }

        if(item.owner === "surere"){

          ownerMap.surere +=
            item.jumlah;

        }

        bulanMap[d.getMonth()] =

          (
            bulanMap[d.getMonth()]
            || 0
          )

          + item.jumlah;

      }

      // pengeluaran
      if(item.tipe === "keluar"){

        totalKeluarBulan +=
          item.jumlah;

        kategoriMap[item.kategori] =

          (
            kategoriMap[item.kategori]
            || 0
          )

          + item.jumlah;

      }

    }

  });

  // ==========================
  // RENDER TABLE
  // ==========================
  list.forEach(item => {
    const jam = new Date(item.tanggal)
      .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const masuk = item.tipe === "masuk";
    const info = [jam, item.kategori, item.owner,
      isTabungan(item) ? "ambil tabungan" : ""]
      .filter(v => v && v !== "-").join(" · ");

    tbody.innerHTML += `
      <tr><td class="trx ${masuk ? "in" : "out"}">
        <span class="trx-ikon">${masuk ? "↓" : "↑"}</span>
        <div class="trx-teks"><b>${item.ket}</b><small>${info}</small></div>
        <strong>${masuk ? "+" : "−"}Rp ${Number(item.jumlah).toLocaleString("id-ID")}</strong>
        <div class="trx-aksi">
          <button onclick="editData('${item.id}')">Edit</button>
          <button onclick="deleteData('${item.id}')">Hapus</button>
        </div>
      </td></tr>`;
  });

  if (!list.length) {
    tbody.innerHTML += `<tr><td class="trx-kosong">Belum ada transaksi di tanggal ini.</td></tr>`;
  }

  // ==========================
  // SALDO
  // ==========================
  const saldo =
    totalMasukGlobal -
    totalKeluarGlobal -
    tabunganTotal;

  renderPanelTabungan(tabunganBulanIni);

  saldoGlobal = saldo;

  // ==========================
  // UPDATE UI
  // ==========================
  totalMasukEl.textContent =
    formatRupiah(totalMasukBulan);

  totalKeluarEl.textContent =
    formatRupiah(totalKeluarBulan);

  saldoEl.textContent =
    formatRupiah(saldo);


// 🔥 paling bawah
updatePenguinMood();
  // ==========================
  // CHART UTAMA
  // ==========================
  chart.data.datasets[0].data = [
    totalMasukBulan,
    totalKeluarBulan
  ];

  chart.update();

  // ==========================
  // KATEGORI CHART
  // ==========================
  kategoriChart.data.labels =
    Object.keys(kategoriMap);

  kategoriChart.data.datasets[0].data =
    Object.values(kategoriMap);

  kategoriChart.data.datasets[0].backgroundColor =
    generateColors(
      Object.keys(kategoriMap).length
    );

  kategoriChart.update();

  // ==========================
  // OWNER CHART
  // ==========================
  ownerChart.data.datasets[0].data = [

    ownerMap.sulala,

    ownerMap.surere

  ];

  ownerChart.update();
  
// ==========================
// CEK PEMASUKAN BESAR
// ==========================
const incomeList =

  data.filter(
    i => i.tipe === "masuk" && !isTabungan(i)
  );

// skip awal load
if(firstLoadIncome){

  lastIncomeCount =
    incomeList.length;

  firstLoadIncome =
    false;

}

// pemasukan baru
else if(

  incomeList.length >
  lastIncomeCount

){

  // ambil terakhir
  const latestIncome =

    incomeList[
      incomeList.length - 1
    ];

  // jumlah number
  const jumlahMasuk =

    Number(
      latestIncome.jumlah
    );

  // minimal 100rb
  if(
    jumlahMasuk >= 100000
  ){

    // animasi
    penguinHappy();

    // koin dihitung di coin.js

    console.log(
      "🪙 Coin bertambah!"
    );

  }

  // update counter
  lastIncomeCount =
    incomeList.length;

}
  // ==========================
  // BULAN CHART
  // ==========================
  updateIncomeChart();

  // ==========================
  // BOROS
  // ==========================
  renderBoros();

  // ==========================
  // TABUNGAN
  // ==========================
  if(typeof updateTabunganUI
    === "function") {

    updateTabunganUI();

  }

  // ==========================
  // SALDO GOAL
  // ==========================
  const saldoGoalEl =
    document.getElementById(
      "saldoGoalText"
    );

  if(saldoGoalEl){

    saldoGoalEl.textContent =
      formatRupiah(saldoGlobal);

  }

}

// ==========================
// EXPORT PDF + excel (FINAL FIX)
// ==========================
window.exportPDF = function () {

  const { jsPDF } = window.jspdf;

  const doc =
    new jsPDF("p", "mm", "a4");

  const currentMonth =
    getMonthKey(currentDate);

  // ==========================
  // FILTER + SORT
  // ==========================
  const list = data
    .filter(item =>
      getMonthKey(item.tanggal)
      === currentMonth
    )
    .sort((a,b)=>
      new Date(a.tanggal) -
      new Date(b.tanggal)
    );

  // ==========================
  // TOTAL
  // ==========================
  let totalMasuk = 0;
  let totalKeluar = 0;
  let totalNabung = 0;

  list.forEach(item => {

    if(isTabungan(item)){

      totalNabung += nilaiTabungan(item);

    } else if(item.tipe === "masuk"){

      totalMasuk += item.jumlah;

    } else {

      totalKeluar += item.jumlah;

    }

  });

  const saldo =
    totalMasuk - totalKeluar - totalNabung;

  // ==========================
  // HEADER
  // ==========================
  doc.setFillColor(30,41,59);

  doc.rect(
    0,
    0,
    210,
    35,
    "F"
  );

  doc.setTextColor(255);

  doc.setFontSize(22);

  doc.text(
    "LAPORAN KEUANGAN",
    14,
    18
  );

  doc.setFontSize(11);

  doc.text(
    `Periode: ${formatBulanTahun(currentDate)}`,
    14,
    27
  );

  // ==========================
  // SUMMARY BOX
  // ==========================
  doc.setTextColor(0);

  const summaryY = 48;

  const cards = [

    {
      title:"Pemasukan",
      value:formatRupiah(totalMasuk),
      color:[34,197,94]
    },

    {
      title:"Pengeluaran",
      value:formatRupiah(totalKeluar),
      color:[239,68,68]
    },

    {
      title:"Saldo",
      value:formatRupiah(saldo),
      color:[59,130,246]
    }

  ];

  cards.forEach((c,i)=>{

    const x =
      14 + (i * 63);

    doc.setFillColor(...c.color);

    doc.roundedRect(
      x,
      summaryY,
      56,
      28,
      4,
      4,
      "F"
    );

    doc.setTextColor(255);

    doc.setFontSize(10);

    doc.text(
      c.title,
      x + 4,
      summaryY + 9
    );

    doc.setFontSize(13);

    doc.text(
      c.value,
      x + 4,
      summaryY + 19
    );

  });

  doc.setTextColor(0);
  doc.setFontSize(11);
  doc.text(`Tabungan bulan ini: ${formatRupiah(totalNabung)}`, 14, 84);

  // ==========================
  // CHART
  // ==========================
  try {

    const chartImg =
      document
      .getElementById("myChart")
      .toDataURL("image/png");

    doc.addImage(
      chartImg,
      "PNG",
      35,
      88,
      140,
      90
    );

  } catch {}

  // ==========================
  // HALAMAN 2
  // ==========================
  doc.addPage();

  doc.setFontSize(16);

  doc.text(
    "Analisis Pengeluaran",
    14,
    16
  );

  try {

    const kategoriImg =
      document
      .getElementById("kategoriChart")
      .toDataURL("image/png");

    doc.addImage(
      kategoriImg,
      "PNG",
      12,
      28,
      85,
      85
    );

  } catch {}

  try {

    const ownerImg =
      document
      .getElementById("ownerChart")
      .toDataURL("image/png");

    doc.addImage(
      ownerImg,
      "PNG",
      108,
      28,
      85,
      85
    );

  } catch {}

  // ==========================
  // BOROS
  // ==========================
  const kategoriMap = {};

  list.forEach(item => {

    if(item.tipe === "keluar" && !isTabungan(item)){

      kategoriMap[item.kategori] =
        (kategoriMap[item.kategori] || 0)
        + item.jumlah;

    }

  });

  const borosRank =
    Object.entries(kategoriMap)
    .sort((a,b)=>
      b[1] - a[1]
    );

  let borosY = 132;

  doc.setFontSize(13);

  doc.text(
    "Kategori Paling Boros",
    14,
    borosY
  );

  borosY += 10;

  borosRank
    .slice(0,5)
    .forEach(([nama,total],i)=>{

      doc.setFontSize(11);

      doc.text(
        `#${i+1} ${nama}`,
        18,
        borosY
      );

      doc.text(
        formatRupiah(total),
        140,
        borosY
      );

      borosY += 8;

    });

  // ==========================
  // HALAMAN 3
  // ==========================
  doc.addPage();

  doc.setFontSize(16);

  doc.text(
    "Trend Pemasukan",
    14,
    16
  );

  try {

  const tempCanvas =
    document.createElement("canvas");

  tempCanvas.width = 800;
  tempCanvas.height = 400;

  const tempCtx =
    tempCanvas.getContext("2d");

  new Chart(tempCtx, {
    type: "bar",
    data: {
      labels: bulanChart.data.labels,
      datasets: bulanChart.data.datasets
    },
    options: {
      responsive: false,
      animation: false,
      plugins: {
        legend: {
          position: "top"
        }
      }
    }
  });

  const img =
    tempCanvas.toDataURL("image/png");

  doc.setFontSize(14);

  doc.text(
    "📊 Pemasukan Bulanan (Sulala vs Surere)",
    14,
    18
  );

  doc.addImage(
    img,
    "PNG",
    12,
    25,
    185,
    80
  );

} catch (e) {}

  // ==========================
  // GOALS
  // ==========================
  if(typeof goals !== "undefined"){

    let y = 145;

    doc.setFontSize(15);

    doc.text(
      "Progress Goals",
      14,
      y
    );

    y += 10;

    goals.forEach(goal => {

      const percent =
        Math.min(
          (
            goal.terkumpul /
            goal.target
          ) * 100,
          100
        );

      // bg
      doc.setFillColor(230,230,230);

      doc.roundedRect(
        14,
        y,
        160,
        7,
        3,
        3,
        "F"
      );

      // fill
      doc.setFillColor(
        59,
        130,
        246
      );

      doc.roundedRect(
        14,
        y,
        160 * (percent / 100),
        7,
        3,
        3,
        "F"
      );

      doc.setTextColor(0);

      doc.setFontSize(11);

      doc.text(
        `${goal.nama} (${Math.round(percent)}%)`,
        14,
        y - 2
      );

      doc.text(
        `${formatRupiah(goal.terkumpul)} / ${formatRupiah(goal.target)}`,
        14,
        y + 14
      );

      y += 28;

    });

  }

  // ==========================
  // HALAMAN TABLE
  // ==========================
  doc.addPage();

  doc.setFontSize(16);

  doc.text(
    "Detail Transaksi",
    14,
    16
  );

  // ==========================
  // BODY TABLE
  // ==========================
  const body =
    list.map((item,index) => {

      const tanggal =
        new Date(item.tanggal);

      const tanggalText =
        tanggal.toLocaleDateString(
          "id-ID",
          {
            day:"2-digit",
            month:"2-digit",
            year:"numeric"
          }
        );

      const jamText =
        tanggal.toLocaleTimeString(
          "id-ID",
          {
            hour:"2-digit",
            minute:"2-digit"
          }
        );

      return [

        index + 1,

        `${tanggalText}\n${jamText}`,

        item.ket || "-",

        isTabungan(item) ? "tabungan" : (item.tipe || "-"),

        item.kategori || "-",

        formatRupiah(item.jumlah || 0)

      ];

    });

  // ==========================
  // TABLE
  // ==========================
  doc.autoTable({

    startY: 24,

    head: [[
      "No",
      "Tanggal & Jam",
      "Keterangan",
      "Tipe",
      "Kategori",
      "Jumlah"
    ]],

    body: body,

    theme:"grid",

    styles:{
      fontSize:8,
      cellPadding:2,
      valign:"middle"
    },

    headStyles:{
      fillColor:[30,41,59],
      textColor:255
    },

    alternateRowStyles:{
      fillColor:[245,245,245]
    },

    columnStyles:{

      0:{ cellWidth:10 },

      1:{ cellWidth:28 },

      2:{ cellWidth:55 },

      3:{ cellWidth:22 },

      4:{ cellWidth:30 },

      5:{ cellWidth:35 }

    }

  });

  // ==========================
  // SAVE
  // ==========================
  doc.save(
    `Laporan-${currentMonth}.pdf`
  );

};


window.exportExcel = function () {

  const currentMonth =
    getMonthKey(currentDate);

  // ==========================
  // FILTER + SORT
  // ==========================
  const list = data
    .filter(item =>
      getMonthKey(item.tanggal)
      === currentMonth
    )
    .sort((a,b)=>
      new Date(a.tanggal) -
      new Date(b.tanggal)
    );

  // ==========================
  // TOTAL
  // ==========================
  let totalMasuk = 0;
  let totalKeluar = 0;
  let totalNabung = 0;

  list.forEach(item => {

    if(isTabungan(item)){

      totalNabung += nilaiTabungan(item);

    } else if(item.tipe === "masuk"){

      totalMasuk += item.jumlah;

    } else {

      totalKeluar += item.jumlah;

    }

  });

  const saldo =
    totalMasuk - totalKeluar - totalNabung;

  // ==========================
  // WORKBOOK
  // ==========================
  const wb = XLSX.utils.book_new();

  // ==========================
  // SHEET SUMMARY
  // ==========================
  const summaryData = [

    ["LAPORAN KEUANGAN"],
    ["Periode", formatBulanTahun(currentDate)],
    [],

    ["Pemasukan", totalMasuk],
    ["Pengeluaran", totalKeluar],
    ["Tabungan", totalNabung],
    ["Saldo", saldo]

  ];

  const wsSummary =
    XLSX.utils.aoa_to_sheet(summaryData);

  wsSummary["!cols"] = [
    { wch: 20 },
    { wch: 25 }
  ];

  XLSX.utils.book_append_sheet(
    wb,
    wsSummary,
    "Summary"
  );

  // ==========================
  // SHEET TRANSAKSI
  // ==========================
  const transaksiData = [

    [
      "No",
      "Tanggal",
      "Jam",
      "Keterangan",
      "Tipe",
      "Kategori",
      "Jumlah"
    ]

  ];

  list.forEach((item,index)=>{

    const tgl =
      new Date(item.tanggal);

    const tanggal =
      tgl.toLocaleDateString(
        "id-ID"
      );

    const jam =
      tgl.toLocaleTimeString(
        "id-ID",
        {
          hour:"2-digit",
          minute:"2-digit"
        }
      );

    transaksiData.push([

      index + 1,

      tanggal,

      jam,

      item.ket || "-",

      isTabungan(item) ? "tabungan" : (item.tipe || "-"),

      item.kategori || "-",

      item.jumlah || 0

    ]);

  });

  const wsTransaksi =
    XLSX.utils.aoa_to_sheet(transaksiData);

  wsTransaksi["!cols"] = [

    { wch: 8 },
    { wch: 15 },
    { wch: 10 },
    { wch: 35 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 }

  ];

  XLSX.utils.book_append_sheet(
    wb,
    wsTransaksi,
    "Transaksi"
  );

  // ==========================
  // SHEET BOROS
  // ==========================
  const kategoriMap = {};

  list.forEach(item => {

    if(item.tipe === "keluar" && !isTabungan(item)){

      kategoriMap[item.kategori] =
        (kategoriMap[item.kategori] || 0)
        + item.jumlah;

    }

  });

  const borosRank =
    Object.entries(kategoriMap)
    .sort((a,b)=>
      b[1] - a[1]
    );

  const borosData = [

    ["Ranking", "Kategori", "Total"]

  ];

  borosRank.forEach((item,index)=>{

    borosData.push([

      "#" + (index + 1),

      item[0],

      item[1]

    ]);

  });

  const wsBoros =
    XLSX.utils.aoa_to_sheet(borosData);

  wsBoros["!cols"] = [

    { wch: 12 },
    { wch: 25 },
    { wch: 20 }

  ];

  XLSX.utils.book_append_sheet(
    wb,
    wsBoros,
    "Boros"
  );

  // ==========================
  // SHEET GOALS
  // ==========================
  if(typeof goals !== "undefined"){

    const goalsData = [

      [
        "Nama Goal",
        "Terkumpul",
        "Target",
        "Progress"
      ]

    ];

    goals.forEach(goal => {

      const percent =
        Math.min(
          (
            goal.terkumpul /
            goal.target
          ) * 100,
          100
        );

      goalsData.push([

        goal.nama,

        goal.terkumpul,

        goal.target,

        Math.round(percent) + "%"

      ]);

    });

    const wsGoals =
      XLSX.utils.aoa_to_sheet(goalsData);

    wsGoals["!cols"] = [

      { wch: 30 },
      { wch: 18 },
      { wch: 18 },
      { wch: 15 }

    ];

    XLSX.utils.book_append_sheet(
      wb,
      wsGoals,
      "Goals"
    );

  }

  // ==========================
  // EXPORT
  // ==========================
  XLSX.writeFile(
    wb,
    `Keuangan-${currentMonth}.xlsx`
  );

};

// ==========================
// FORMAT TANGGAL
// ==========================
function formatTanggalIndo(dateStr) {
  const bulan = [
    "Januari","Februari","Maret","April","Mei","Juni",
    "Juli","Agustus","September","Oktober","November","Desember"
  ];
  const d = new Date(dateStr);
  return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

// ==========================
// INIT
// ==========================
window.addEventListener("load", () => {
  startRealtime();        // transaksi
  startCartRealtime();    // cart
  startTagihanRealtime(); // 🔥 tagihan
  startGalleryRealtime(); 
  
});

let mode = "bulanan";

// FIX ERROR: setMode is not defined
window.setMode = function (newMode) {
  mode = newMode;

  // optional UI active state
  document.querySelectorAll(".mode-btn")?.forEach(btn => {
    btn.classList.remove("active");
  });

  const active = document.querySelector(`[data-mode="${newMode}"]`);
  if (active) active.classList.add("active");

  render();
};

// OPTIONAL: helper biar aman kalau HTML panggil mode
window.getMode = function () {
  return mode;
};


if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").then((reg) => {
    reg.update();
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    window.location.reload();
  });
}


// ==========================
// START REALTIME CART
// ==========================
function startCartRealtime() {
  fb.onSnapshot(fb.collection(db, "cart"), (snap) => {
    cart = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    renderCart();
  });
}
window.startCartRealtime = startCartRealtime;


// ==========================
// ADD ITEM
// ==========================
async function addCartItem() {
  const namaInput = document.getElementById("namaBelanja");
  if (!namaInput) return;

  const nama = namaInput.value.trim();
  if (!nama) return showToast("Tuku apa kauni!");

  await fb.addDoc(fb.collection(db, "cart"), {
    nama,
    harga: 0,
    checked: false,
    createdAt: new Date().toISOString()
  });

  namaInput.value = "";
}
window.addCartItem = addCartItem;


// ==========================
// TOGGLE CHECKBOX
// ==========================
async function toggleCart(index) {
  const item = cart[index];
  if (!item) return;

  await fb.updateDoc(
    fb.doc(db, "cart", item.id),
    { checked: !item.checked }
  );
}
window.toggleCart = toggleCart;


// ==========================
// UPDATE HARGA (NO LAG)
// ==========================
let cartTimeout;

function updateCartPriceDebounce(index, el) {
  clearTimeout(cartTimeout);

  cartTimeout = setTimeout(async () => {
    const item = cart[index];
    if (!item) return;

    const clean = parseInt((el.value || "").replace(/\D/g, ""));

    await fb.updateDoc(
      fb.doc(db, "cart", item.id),
      { harga: isNaN(clean) ? 0 : clean }
    );

  }, 300);
}
window.updateCartPriceDebounce = updateCartPriceDebounce;


// ==========================
// DELETE ITEM
// ==========================
async function removeCart(index) {
  const item = cart[index];
  if (!item) return;

  await fb.deleteDoc(fb.doc(db, "cart", item.id));
}
window.removeCart = removeCart;


// ==========================
// RENDER CART
// ==========================
function renderCart() {
  const tbody = document.getElementById("cartBody");
  if (!tbody) return;

  tbody.innerHTML = "";

  let total = 0;

  cart.forEach((item, i) => {
    if (item.checked) total += item.harga || 0;

    tbody.innerHTML += `
      <tr>
        <td>${i + 1}</td>

        <td>${item.nama}</td>

        <td>
          <input type="text"
            value="${item.harga ? formatRupiah(item.harga) : ""}"
            oninput="updateCartPriceDebounce(${i}, this)"
            placeholder="Rp">
        </td>

        <td>
          <input type="checkbox"
            ${item.checked ? "checked" : ""}
            onchange="toggleCart(${i})">
        </td>

        <td>
          <button onclick="removeCart(${i})">🗑️</button>
        </td>
      </tr>
    `;
  });

  const totalEl = document.getElementById("totalBelanja");
  if (totalEl) {
    totalEl.innerText = formatRupiah(total);
  }
}


// ==========================
// SAVE KE KEUANGAN
// ==========================
let savingCart = false;
async function saveCartToFinance() {
  if (savingCart) return;
  if (!cart.some(i => i.checked)) return showToast("Centang dulu barangnya");
  const butuh = cart.filter(i => i.checked).reduce((t, i) => t + Number(i.harga || 0), 0);
  if (!bolehSaldo(-butuh)) return;
  savingCart = true;
  try {
  for (let item of cart) {
    if (!item.checked) continue;

    await addData({
      ket: item.nama,
      jumlah: item.harga || 0,
      tipe: "keluar",
      kategori: "Belanja",
      owner: "-",
      tanggal: new Date().toISOString()
    });

    await fb.deleteDoc(fb.doc(db, "cart", item.id));
  }

  showToast("Cihuyyy!");
  } catch (err) {
    console.error(err);
    showToast("Gagal menyimpan, coba lagi");
  } finally {
    savingCart = false;
  }
}
window.saveCartToFinance = saveCartToFinance;
// ==========================
// TOAST SYSTEM (REPLACE showToast)
// ==========================
function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.className = "toast " + type;
  toast.innerText = message;

  toast.classList.add("show");

  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, type === "error" ? 3200 : 2000);
}
window.showToast = showToast;

function analyzeBoros() {
  const map = {};

  data.forEach(item => {
    if (item.tipe !== "keluar") return;

    const kategori = item.kategori || "lainnya";
    map[kategori] = (map[kategori] || 0) + (item.jumlah || 0);
  });

  const sorted = Object.entries(map)
    .sort((a, b) => b[1] - a[1]); // terbesar ke kecil

  return sorted;
}

function renderBoros(){

  const borosList =
    document.getElementById("borosList");

  if(!borosList) return;

  borosList.innerHTML = "";

  const currentMonth =
    getMonthKey(currentDate);

  const kategoriMap = {};

  // GROUPING
  data.forEach(item => {

    if(
      item.tipe === "keluar" &&
      !isTabungan(item) &&
      getMonthKey(item.tanggal) === currentMonth
    ){

      if(!kategoriMap[item.kategori]){

        kategoriMap[item.kategori] = {
          total:0,
          items:[]
        };

      }

      kategoriMap[item.kategori].total +=
        item.jumlah;

      kategoriMap[item.kategori].items.push(item);

    }

  });

  // SORT
  const sorted =
    Object.entries(kategoriMap)
    .sort((a,b)=>
      b[1].total - a[1].total
    );

  // EMPTY
  if(sorted.length === 0){

    borosList.innerHTML =
      "<p>Belum ada pengeluaran 😄</p>";

    return;

  }

  // RENDER
  sorted.forEach(([kategori,info],index)=>{

    const id =
      "detail-" + index;

    borosList.innerHTML += `

      <div class="boros-card">

        <div class="boros-top">

          <div class="boros-kiri">

            <div class="boros-rank">
              #${index + 1}
            </div>

            <div class="boros-kategori">
              ${kategori}
            </div>

          </div>

          <div class="boros-total">
            ${formatRupiah(info.total)}
          </div>

        </div>

        <button
          class="boros-btn"
          onclick="toggleBoros('${id}')"
        >
          Lihat Detail
        </button>

        <div
          class="boros-detail"
          id="${id}"
        >

          ${info.items.map(item => `

            <div class="boros-detail-item">

              • ${item.ket}
              —
              ${formatRupiah(item.jumlah)}

            </div>

          `).join("")}

        </div>

      </div>

    `;

  });

}

function toggleBoros(id){

  const el =
    document.getElementById(id);

  if(!el) return;

  el.classList.toggle("show");

}
// ==========================
// TAGIHAN REALTIME (FINAL)
// ==========================
let tagihan = [];

// ==========================
// START REALTIME
// ==========================
function startTagihanRealtime() {
  fb.onSnapshot(fb.collection(db, "tagihan"), (snap) => {
    tagihan = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    renderTagihan();
  });
}
window.startTagihanRealtime = startTagihanRealtime;


// ==========================
// ADD TAGIHAN
// ==========================
async function addTagihan() {
  const namaEl = document.getElementById("tagihanNama");
  const tanggalEl = document.getElementById("tagihanTanggal");
  const hargaEl = document.getElementById("tagihanHarga");

  if (!namaEl || !tanggalEl || !hargaEl) return;

  const nama = namaEl.value.trim();
  const tanggal = tanggalEl.value;
  const harga = parseInt((hargaEl.value || "").replace(/\D/g, ""));

  if (!nama || !tanggal || isNaN(harga)) {
    return showToast("Isi Lahh boss!");
  }

  await fb.addDoc(fb.collection(db, "tagihan"), {
    nama,
    tanggal,
    harga,
    done: false,
    pushed: false,
    createdAt: new Date().toISOString()
  });

  namaEl.value = "";
  tanggalEl.value = "";
  hargaEl.value = "";
}
window.addTagihan = addTagihan;


// ==========================
// TOGGLE BAYAR
// ==========================
async function toggleTagihan(id) {
  const item = tagihan.find(t => t.id === id);
  if (!item) return;

  if (!item.done && !item.pushed && !bolehSaldo(-Number(item.harga || 0))) {
    renderTagihan();   // balikin centangnya
    return;
  }

  const newDone = !item.done;

  // update status dulu
  await fb.updateDoc(
    fb.doc(db, "tagihan", id),
    { done: newDone }
  );

  // 🔥 kalau jadi "dibayar" → masuk ke keuangan
  if (newDone && !item.pushed) {
    await addData({
      ket: item.nama,
      jumlah: item.harga,
      tipe: "keluar",
      kategori: "Tagihan",
      owner: "-",
      tanggal: new Date().toISOString()
    });

    await fb.updateDoc(
      fb.doc(db, "tagihan", id),
      { pushed: true }
    );
  }
}
window.toggleTagihan = toggleTagihan;


// ==========================
// DELETE
// ==========================
async function deleteTagihan(id) {
  await fb.deleteDoc(fb.doc(db, "tagihan", id));
}
window.deleteTagihan = deleteTagihan;


// ==========================
// FORMAT INPUT RUPIAH
// ==========================
document.addEventListener("input", (e) => {
  if (e.target.id === "tagihanHarga") {
    let v = e.target.value.replace(/\D/g, "");
    if (!v) return (e.target.value = "");
    e.target.value = formatRupiah(parseInt(v));
  }
});


// ==========================
// RENDER
// ==========================
function renderTagihan() {
  const aktifBox = document.getElementById("tagihanBody");
  const doneBox = document.getElementById("tagihanDone");

  if (!aktifBox) return;

  aktifBox.innerHTML = "";
  if (doneBox) doneBox.innerHTML = "";

  const now = new Date();

  tagihan.forEach(t => {
    const telat = new Date(t.tanggal) < now && !t.done;

    // ======================
    // BELUM BAYAR
    // ======================
    if (!t.done) {
      aktifBox.innerHTML += `
        <div class="note ${telat ? "danger" : ""}">
          <div class="note-title">${t.nama}</div>
          <div class="note-date">📅 ${t.tanggal}</div>
          <div class="note-date">${formatRupiah(t.harga)}</div>

          <div class="note-action">
            <label>
              <input type="checkbox"
                onchange="toggleTagihan('${t.id}')">
              Bayar
            </label>

            <button onclick="deleteTagihan('${t.id}')">🗑️</button>
          </div>
        </div>
      `;
    }

    // ======================
    // SUDAH BAYAR
    // ======================
    else if (doneBox) {
      doneBox.innerHTML += `
        <div class="note done">
          <div class="note-title">${t.nama}</div>
          <div class="note-date">✔ ${formatRupiah(t.harga)}</div>

          <div class="note-action">
            <button onclick="deleteTagihan('${t.id}')">
              🗑️ Hapus
            </button>
          </div>
        </div>
      `;
    }
  });
}

const tanggalInput = document.getElementById("tanggalInput");

const jamInput = document.getElementById("jamInput");

// isi tanggal & jam (waktu HP), kecuali yang sudah diubah manual
function isiWaktu(d) {
  const p = n => String(n).padStart(2, "0");
  if (d || !tanggalInput.dataset.manual) {
    const t = d || new Date();
    tanggalInput.value = `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
  }
  if (d || !jamInput.dataset.manual) {
    const t = d || new Date();
    jamInput.value = `${p(t.getHours())}:${p(t.getMinutes())}`;
  }
}

function resetWaktu() {
  delete tanggalInput.dataset.manual;
  delete jamInput.dataset.manual;
  isiWaktu();
}

[tanggalInput, jamInput].forEach(el =>
  el.addEventListener("input", () => (el.dataset.manual = "1")));
resetWaktu();
setInterval(isiWaktu, 15000);

function setPage(page) {
  const index = pages.indexOf(page);
  if (index !== -1) {
    goToPage(index);
  }
}
window.setPage = setPage;


let photos = [];
let latestPhoto = null;

// ==========================
// INIT REALTIME
// ==========================
function startGalleryRealtime() {
  fb.onSnapshot(fb.collection(db, "gallery"), (snap) => {
    photos = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    console.log("PHOTOS:", photos);

    renderGallery();
  });
}

// ==========================
// OPEN FILE PICKER
// ==========================
function openUpload() {
  document.getElementById("photoInput")?.click();
}
window.openUpload = openUpload;

// ==========================
// HANDLE UPLOAD (FIXED CLEAN)
// ==========================
window.addEventListener("load", () => {
  const photoInput = document.getElementById("photoInput");

  if (!photoInput) return;

photoInput.addEventListener("change", async function (e) {
  const file = e.target.files[0];
  if (!file) return;

  try {
    console.log("SMART COMPRESS START");

    const compressed = await compressImageSmart(file, 700);

    console.log("FINAL SIZE:", Math.round(compressed.length / 1024), "KB");

await fb.addDoc(fb.collection(db, "gallery"), {
  url: compressed,
  date: new Date().toISOString(),
  createdAt: Date.now()
});

    console.log("UPLOAD SUCCESS");

  } catch (err) {
    console.error(err);
    showToast("Upload gagal");
  }

  e.target.value = "";
});
});

// ==========================
// RENDER GALLERY + HERO
// ==========================
let slideIndex = 0;
let slideInterval;

function renderGallery() {

  let startX = 0;
  let isTouching = false;

  const el = document.getElementById("gallery");
  const hero = document.getElementById("heroPhoto");

  if (!el || !hero) return;

  el.innerHTML = "";

  // ==========================
  // EMPTY STATE
  // ==========================
  if (!photos || photos.length === 0) {

    hero.innerHTML = `
      <div class="empty-hero">
        💕 upload foto duluu sayangg
      </div>
    `;

    return;
  }

  // ==========================
  // HERO SLIDESHOW
  // ==========================
  function showSlide(index) {

    slideIndex =
      (index + photos.length) % photos.length;

    hero.innerHTML = `
      <div class="scrap-hero-card">



        <img
          src="${photos[slideIndex].url}"
          class="hero-img slide-anim"
        >



        <div class="scrap-star">✨</div>

        <div class="dots">
          ${photos.map((_, i) => `
            <span class="${
              i === slideIndex ? 'active' : ''
            }"></span>
          `).join("")}
        </div>

      </div>
    `;
  }

  function nextSlide() {
    showSlide(slideIndex + 1);
  }

  function prevSlide() {
    showSlide(slideIndex - 1);
  }

  // ==========================
  // CLEAR INTERVAL
  // ==========================
  if (slideInterval) {
    clearInterval(slideInterval);
  }

  showSlide(slideIndex);

  // autoplay
  slideInterval = setInterval(nextSlide, 3000);

  // ==========================
  // TOUCH SWIPE
  // ==========================
  hero.ontouchstart = (e) => {
    startX = e.touches[0].clientX;
    isTouching = true;

    clearInterval(slideInterval);
  };

  hero.ontouchend = (e) => {

    if (!isTouching) return;

    const endX =
      e.changedTouches[0].clientX;

    const diff = endX - startX;

    if (Math.abs(diff) > 50) {
      diff > 0
        ? prevSlide()
        : nextSlide();
    }

    isTouching = false;

    slideInterval =
      setInterval(nextSlide, 3000);
  };

  // ==========================
  // CLICK NEXT PREV
  // ==========================
  hero.onclick = (e) => {

    const rect =
      hero.getBoundingClientRect();

    const x = e.clientX - rect.left;

    x < rect.width / 2
      ? prevSlide()
      : nextSlide();
  };

  // ==========================
  // SCRAPBOOK GRID
  // ==========================
  const doodles =
    ["💖","✨","🌸","🎀","💕","🫶"];

  photos.forEach((p, i) => {

    const random =
      doodles[
        Math.floor(
          Math.random() * doodles.length
        )
      ];

    el.innerHTML += `
      <div class="scrap-item">

        <div class="scrap-tape"></div>

        <div
          class="scrap-polaroid"

          onclick="openPhoto('${p.url}')"
        >

          <div class="scrap-doodle">
            ${random}
          </div>

          <img src="${p.url}">

<div class="scrap-text">
  ${
    p.createdAt
    ? new Date(p.createdAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    : "Our Moment 💕"
  }
</div>

        </div>

        <button
          class="delete-btn"
          onclick="deletePhoto('${p.id}')"
        >
          ✕
        </button>

      </div>
    `;
  });
}
async function deletePhoto(id) {
  const confirmDel = await customConfirm("Hapus foto ini?");
  if (!confirmDel) return;

  try {
    await fb.deleteDoc(fb.doc(db, "gallery", id));
  } catch (err) {
    console.error(err);
  }
}
// ==========================
// FULLSCREEN VIEW
// ==========================
function openPhoto(url) {
  const div = document.createElement("div");

  let scale = 1;
  let startDistance = 0;

  let posX = 0;
  let posY = 0;
  let startX = 0;
  let startY = 0;

  let lastTap = 0;

  Object.assign(div.style, {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.95)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    overflow: "hidden"
  });

  div.innerHTML = `
    <img src="${url}" id="zoomImg" style="
      max-width:100%;
      max-height:100%;
      transform: translate(0px,0px) scale(1);
      transition: transform 0.15s ease;
      touch-action: none;
    ">
  `;

  const img = div.querySelector("#zoomImg");

  function updateTransform() {
    img.style.transform = `translate(${posX}px, ${posY}px) scale(${scale})`;
  }

  // ===== TOUCH START =====
  div.ontouchstart = (e) => {
    if (e.touches.length === 2) {
      startDistance = getDistance(e.touches[0], e.touches[1]);
    }

    if (e.touches.length === 1) {
      startX = e.touches[0].clientX - posX;
      startY = e.touches[0].clientY - posY;
    }

    // double tap zoom
    const now = Date.now();
    if (now - lastTap < 300) {
      if (scale === 1) {
        scale = 2;
      } else {
        scale = 1;
        posX = 0;
        posY = 0;
      }
      updateTransform();
    }
    lastTap = now;
  };

  // ===== TOUCH MOVE =====
  div.ontouchmove = (e) => {
    if (e.touches.length === 2) {
      const newDistance = getDistance(e.touches[0], e.touches[1]);
      scale = newDistance / startDistance;

      if (scale < 1) scale = 1;
      if (scale > 4) scale = 4;

      updateTransform();
    }

    if (e.touches.length === 1 && scale > 1) {
      posX = e.touches[0].clientX - startX;
      posY = e.touches[0].clientY - startY;

      updateTransform();
    }
  };

  // ===== CLOSE =====
  div.onclick = () => {
    if (scale === 1) div.remove();
  };

  document.body.appendChild(div);
}

function getDistance(t1, t2) {
  return Math.sqrt(
    Math.pow(t2.clientX - t1.clientX, 2) +
    Math.pow(t2.clientY - t1.clientY, 2)
  );
}
// ==========================
// INIT (PENTING)
// ==========================
window.addEventListener("load", startGalleryRealtime);

function setPage(page) {
  // hide semua
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active");
  });

  // show target
  const target = document.getElementById("page-" + page);
  if (target) target.classList.add("active");

  // active nav
  document.querySelectorAll(".nav-item").forEach(n => {
    n.classList.remove("active");
  });

  event.currentTarget.classList.add("active");
}
window.setPage = setPage;

// ==========================
// SWIPE NAVIGATION ENGINE
// ==========================
const pages = ["home", "finance", "belanja", "tagihan", "laporan"];
let currentPageIndex = 0;

let startX = 0;
let endX = 0;

// sync awal
function initPageIndex() {
  const active = document.querySelector(".page.active");
  if (!active) return;

  const id = active.id.replace("page-", "");
  currentPageIndex = pages.indexOf(id);
}

// pindah page
function goToPage(index) {
  if (index < 0 || index >= pages.length) return;

  currentPageIndex = index;

  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active");
  });

  const target = document.getElementById("page-" + pages[index]);
  if (target) target.classList.add("active");

  // update nav bawah
  document.querySelectorAll(".nav-item").forEach(n => {
    n.classList.remove("active");
  });

  const nav = document.querySelectorAll(".nav-item")[index];
  if (nav) nav.classList.add("active");
}

function compressImageSmart(file, maxSizeKB = 700) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = function (e) {
      const img = new Image();
      img.src = e.target.result;

      img.onload = async function () {
        let quality = 0.9;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        // resize awal
        let width = img.width;
        let height = img.height;

        const maxWidth = 900;
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        ctx.drawImage(img, 0, 0, width, height);

        let result;

        // loop turunin kualitas sampai ukuran aman
        while (quality > 0.3) {
          result = canvas.toDataURL("image/jpeg", quality);

          const sizeKB = Math.round(result.length / 1024);

          console.log("TRY:", quality.toFixed(2), "=>", sizeKB, "KB");

          if (sizeKB <= maxSizeKB) break;

          quality -= 0.05;
        }

        resolve(result);
      };
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ==========================
// 💖 GOALS SYSTEM (FINAL)
// ==========================

// ==========================
// 💖 GOALS SYSTEM (FIREBASE REALTIME)
// ==========================

let goals = [];

// ==========================
// INIT REALTIME GOALS
// ==========================
function startGoalsRealtime() {
  fb.onSnapshot(fb.collection(db, "goals"), (snap) => {
    goals = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    renderGoals();
  });
}

// ==========================
// FORMAT RUPIAH INPUT
// ==========================
function initGoalInputFormat() {
  const input = document.getElementById("goalTarget");

  if (!input) return;

  input.addEventListener("input", (e) => {
    let v = e.target.value.replace(/\D/g, "");
    e.target.value = v ? Number(v).toLocaleString("id-ID") : "";
  });
}

// ==========================
// TAMBAH GOAL
// ==========================
async function tambahGoal() {
  const nama = document.getElementById("goalNama").value.trim();
  const raw = document.getElementById("goalTarget").value.replace(/\D/g, "");
  const target = parseInt(raw);

  if (!nama || !target) {
    showToast("Isi lah bosss!!");
    return;
  }

  try {
    await fb.addDoc(fb.collection(db, "goals"), {
      nama,
      target,
      terkumpul: 0,
      createdAt: new Date().toISOString()
    });

    document.getElementById("goalNama").value = "";
    document.getElementById("goalTarget").value = "";

  } catch (err) {
    console.error(err);
    showToast("Gagal tambah goal");
  }
}

// ==========================
// NABUNG KE GOAL (FIXED)
// ==========================
let nabungId = null;
let nabungBusy = false;

function nbRp(n) { return "Rp " + Number(n || 0).toLocaleString("id-ID"); }
function nbEsc(s) {
  return String(s ?? "").replace(/[&<>"']/g,
    c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}

function nbNilai() {
  return parseInt((document.getElementById("nbJumlah").value || "").replace(/\D/g, ""), 10) || 0;
}

function buatModalNabung() {
  if (document.getElementById("nbOverlay")) return;
  const d = document.createElement("div");
  d.id = "nbOverlay";
  d.className = "nb-overlay";
  d.hidden = true;
  d.innerHTML = `
    <div class="nb-sheet" role="dialog" aria-modal="true" aria-labelledby="nbNama">
      <div class="nb-grip"></div>
      <div class="nb-top">
        <span class="nb-ico">🐷</span>
        <div><small>Nabung ke goal</small><h3 id="nbNama"></h3></div>
        <button type="button" class="nb-x" id="nbTutup" aria-label="Tutup">✕</button>
      </div>

      <div class="nb-prog">
        <div class="nb-prog-bar"><div class="nb-lama" id="nbLama"></div><div class="nb-baru" id="nbBaru"></div></div>
        <div class="nb-prog-info"><span id="nbKumpul"></span><span id="nbPct"></span></div>
      </div>

      <label class="nb-field">
        <span>Mau nabung berapa?</span>
        <div class="nb-input"><i>Rp</i><input id="nbJumlah" type="text" inputmode="numeric" autocomplete="off" placeholder="0"></div>
      </label>

      <div class="nb-chips" id="nbChips">
        <button type="button" data-add="50000">+50rb</button>
        <button type="button" data-add="100000">+100rb</button>
        <button type="button" data-add="250000">+250rb</button>
        <button type="button" data-add="500000">+500rb</button>
        <button type="button" data-sisa="1" class="nb-pas">Pas target</button>
      </div>

      <div class="nb-info">
        <div><small>Saldo utama</small><b id="nbSaldo"></b></div>
        <div><small>Saldo setelah nabung</small><b id="nbSetelah"></b></div>
      </div>

      <p class="nb-err" id="nbErr" hidden></p>

      <div class="nb-aksi">
        <button type="button" class="nb-batal" id="nbBatal">Batal</button>
        <button type="button" class="nb-ok" id="nbOk">💖 Nabung</button>
      </div>
    </div>`;
  document.body.appendChild(d);

  d.addEventListener("click", e => { if (e.target === d) tutupNabung(); });
  document.getElementById("nbTutup").onclick = tutupNabung;
  document.getElementById("nbBatal").onclick = tutupNabung;
  document.getElementById("nbOk").onclick = konfirmasiNabung;
  document.addEventListener("keydown", e => {
    if (d.hidden) return;
    if (e.key === "Escape") tutupNabung();
    if (e.key === "Enter") { e.preventDefault(); konfirmasiNabung(); }
  });

  document.getElementById("nbJumlah").addEventListener("input", e => {
    const v = e.target.value.replace(/\D/g, "");
    e.target.value = v ? Number(v).toLocaleString("id-ID") : "";
    nbUpdate();
  });

  document.getElementById("nbChips").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const goal = goals.find(g => g.id === nabungId);
    if (!goal) return;
    let v = nbNilai();
    if (b.dataset.sisa) v = Math.max(Number(goal.target || 0) - Number(goal.terkumpul || 0), 0);
    else v += Number(b.dataset.add);
    document.getElementById("nbJumlah").value = v ? v.toLocaleString("id-ID") : "";
    nbUpdate();
  });
}

function nbUpdate() {
  const goal = goals.find(g => g.id === nabungId);
  if (!goal) return;
  const target = Number(goal.target || 0), kumpul = Number(goal.terkumpul || 0);
  const v = nbNilai();
  const pctLama = target ? Math.min(kumpul / target * 100, 100) : 0;
  const pctBaru = target ? Math.min((kumpul + v) / target * 100, 100) : 0;

  document.getElementById("nbLama").style.width = pctLama + "%";
  document.getElementById("nbBaru").style.width = pctBaru + "%";
  document.getElementById("nbKumpul").textContent = `${nbRp(kumpul + v)} / ${nbRp(target)}`;
  document.getElementById("nbPct").textContent = Math.round(pctBaru) + "%";
  document.getElementById("nbSaldo").textContent = nbRp(saldoGlobal);

  const sisa = saldoGlobal - v;
  const el = document.getElementById("nbSetelah");
  el.textContent = nbRp(sisa);
  el.style.color = sisa < 0 ? "#f87171" : "#4ade80";

  const err = document.getElementById("nbErr");
  if (sisa < 0) {
    err.hidden = false;
    err.textContent = "Duitt mana duitt! Saldo utama kurang " + nbRp(-sisa) + ".";
  } else err.hidden = true;
}

function tutupNabung() {
  const d = document.getElementById("nbOverlay");
  if (d) d.hidden = true;
  document.body.style.overflow = "";
  nabungId = null;
}

async function nabungGoal(id) {
  const goal = goals.find(g => g.id === id);
  if (!goal) return;
  buatModalNabung();
  nabungId = id;
  nabungBusy = false;

  document.getElementById("nbNama").innerHTML = nbEsc(goal.nama);
  document.getElementById("nbJumlah").value = "";
  document.getElementById("nbOk").disabled = false;
  document.getElementById("nbOk").textContent = "💖 Nabung";
  nbUpdate();

  document.getElementById("nbOverlay").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => document.getElementById("nbJumlah").focus(), 250);
}

async function konfirmasiNabung() {
  if (nabungBusy) return;
  const goal = goals.find(g => g.id === nabungId);
  if (!goal) return tutupNabung();

  const value = nbNilai();
  const err = document.getElementById("nbErr");
  if (value <= 0) {
    err.hidden = false;
    err.textContent = "Isi dulu nominalnya ya.";
    return;
  }
  if (value > saldoGlobal) return nbUpdate();

  nabungBusy = true;
  const ok = document.getElementById("nbOk");
  ok.disabled = true;
  ok.textContent = "Menyimpan...";

  try {
    await fb.updateDoc(fb.doc(db, "goals", nabungId), {
      terkumpul: (goal.terkumpul || 0) + value
    });
    await fb.addDoc(fb.collection(db, "transaksi"), {
      ket: "Nabung - " + goal.nama,
      tipe: "keluar",
      kategori: "tabungan",
      jumlah: value,
      tanggal: new Date().toISOString()
    });
    tutupNabung();
    showToast("Masuk tabungan! 💖", "success");
  } catch (e) {
    console.error(e);
    nabungBusy = false;
    ok.disabled = false;
    ok.textContent = "💖 Nabung";
    err.hidden = false;
    err.textContent = "Gagal nabung, cek koneksi lalu coba lagi.";
  }
}
window.nabungGoal = nabungGoal;

// ==========================
// HAPUS GOAL (REFUND FIXED)
// ==========================
async function hapusGoal(id) {
  const goal = goals.find(g => g.id === id);
  if (!goal) return;

  const ok = await customConfirm("Hapus goal ini?");
  if (!ok) return;

  try {
    // refund ke transaksi (saldo otomatis balik)
    if (goal.terkumpul > 0) {
      await fb.addDoc(fb.collection(db, "transaksi"), {
        ket: "Refund Goal - " + goal.nama,
        tipe: "masuk",
        kategori: "tabungan",
        jumlah: goal.terkumpul,
        tanggal: new Date().toISOString()
      });
    }

    // hapus goal
    await fb.deleteDoc(fb.doc(db, "goals", id));

  } catch (err) {
    console.error(err);
    showToast("Gagal hapus goal");
  }
}

// ==========================
// RENDER GOALS UI
// ==========================
function renderGoals() {
  updateTotalTabungan();
  const el = document.getElementById("goalsList");
  if (!el) return;

  const rp = n => "Rp " + Number(n || 0).toLocaleString("id-ID");
  const esc = s => String(s ?? "").replace(/[&<>"']/g,
    c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));

  const list = goals.map(g => {
    const target = Number(g.target || 0), kumpul = Number(g.terkumpul || 0);
    const pct = target > 0 ? Math.min(kumpul / target * 100, 100) : 0;
    return { g, target, kumpul, pct, done: target > 0 && kumpul >= target };
  }).sort((a, b) => (a.done - b.done) || (b.pct - a.pct));

  // ringkasan
  const totK = list.reduce((t, x) => t + x.kumpul, 0);
  const totT = list.reduce((t, x) => t + x.target, 0);
  const set = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
  set("glTotal", rp(totK));
  set("glCount", `${list.length} goal · ${list.filter(x => x.done).length} tercapai`);
  set("glSisa", "dari " + rp(totT));
  const bar = document.getElementById("glBar");
  if (bar) bar.style.width = (totT ? Math.min(totK / totT * 100, 100) : 0) + "%";

  if (!list.length) {
    el.innerHTML = `<div class="gl-empty"><span>🌱</span><b>Belum ada goal</b>Tulis impianmu di atas, lalu mulai nabung sedikit demi sedikit.</div>`;
    return;
  }

  const status = x =>
    x.done ? "Tercapai 🎉" :
    x.pct >= 75 ? "Hampir sampai 🔥" :
    x.pct >= 50 ? "Setengah jalan 💪" :
    x.pct > 0 ? "Sedang jalan ✨" : "Baru mulai 🌱";

  el.innerHTML = list.map(x => `
    <article class="gl-card ${x.done ? "done" : ""}">
      <div class="gl-ring" style="--p:${x.pct}"><b>${Math.round(x.pct)}%</b></div>
      <div class="gl-body">
        <h4>${esc(x.g.nama)}</h4>
        <p class="gl-nom"><b>${rp(x.kumpul)}</b> / ${rp(x.target)}</p>
        <span class="gl-chip">${status(x)}</span>
        <small class="gl-sisa">${x.done ? "Target sudah terpenuhi" : "Kurang " + rp(x.target - x.kumpul)}</small>
      </div>
      <div class="gl-act">
        <button type="button" class="gl-nabung" onclick="nabungGoal('${x.g.id}')">+ Nabung</button>
        <button type="button" class="gl-del" onclick="hapusGoal('${x.g.id}')" aria-label="Hapus goal">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>
        </button>
      </div>
    </article>`).join("");
}

// ==========================
// INIT
// ==========================
window.addEventListener("load", () => {
  startGoalsRealtime();
  initGoalInputFormat();
});

// ==========================
// CHART MODE
// ==========================
let chartMode = "bulan";

// pagination harian
let currentPage = 0;
const perPage = 7;

// ==========================
// SET CHART MODE
// ==========================
window.setChartMode = function (mode) {

  chartMode = mode;
  currentPage = 0;

  document.getElementById("btnBulan")?.classList.remove("active");
  document.getElementById("btnMinggu")?.classList.remove("active");

  if (mode === "bulan") {
    document.getElementById("btnBulan")?.classList.add("active");
  } else {
    document.getElementById("btnMinggu")?.classList.add("active");
  }

  updateIncomeChart();
};

// ==========================
// PAGE BUTTON
// ==========================
window.prevChartPage = function () {
  if (currentPage > 0) {
    currentPage--;
    updateIncomeChart();
  }
};

window.nextChartPage = function () {
  currentPage++;
  updateIncomeChart();
};

// ==========================
// UPDATE CHART
// ==========================
function updateIncomeChart() {

  if (!bulanChart) return;

  const namaBulan = [
    "Jan","Feb","Mar","Apr",
    "Mei","Jun","Jul","Agu",
    "Sep","Okt","Nov","Des"
  ];

  // ==========================
  // BULAN MODE
  // ==========================
  if (chartMode === "bulan") {

    const sulalaMap = {};
    const surereMap = {};

    data.forEach(item => {

      if (item.tipe !== "masuk" || isTabungan(item)) return;

      const d = new Date(item.tanggal);
      const month = d.getMonth();

      if (item.owner === "sulala") {
        sulalaMap[month] =
          (sulalaMap[month] || 0) + item.jumlah;
      }

      if (item.owner === "surere") {
        surereMap[month] =
          (surereMap[month] || 0) + item.jumlah;
      }

    });

    const allKeys = Array.from(
      new Set([
        ...Object.keys(sulalaMap),
        ...Object.keys(surereMap)
      ])
    ).sort((a, b) => a - b);

    bulanChart.data.labels =
      allKeys.map(i => namaBulan[i]);

    bulanChart.data.datasets = [
      {
        label: "Pemasukan Sulala",
        backgroundColor: "#3b82f6",
        borderColor: "#3b82f6",
        data: allKeys.map(i => sulalaMap[i] || 0)
      },
      {
        label: "Pemasukan Surere",
        backgroundColor: "#f97316",
        borderColor: "#f97316",
        data: allKeys.map(i => surereMap[i] || 0)
      }
    ];

    document.getElementById("chartNav").style.display = "none";
  }

  // ==========================
  // HARIAN MODE
  // ==========================
  else {

    const sulalaMap = {};
    const surereMap = {};

    data.forEach(item => {

      if (item.tipe !== "masuk" || isTabungan(item)) return;

      const d = new Date(item.tanggal);

      const tanggal =
        String(d.getDate()).padStart(2, "0") +
        "-" +
        String(d.getMonth() + 1).padStart(2, "0");

      if (item.owner === "sulala") {
        sulalaMap[tanggal] =
          (sulalaMap[tanggal] || 0) + item.jumlah;
      }

      if (item.owner === "surere") {
        surereMap[tanggal] =
          (surereMap[tanggal] || 0) + item.jumlah;
      }

    });

    const allTanggal = [
      ...Object.keys(sulalaMap),
      ...Object.keys(surereMap)
    ].filter((v, i, a) => a.indexOf(v) === i)
     .sort((a, b) => {

      const [da, ma] = a.split("-");
      const [db, mb] = b.split("-");

      return new Date(2025, ma - 1, da)
        - new Date(2025, mb - 1, db);

    });

    const start = currentPage * perPage;
    const end = start + perPage;
    const paged = allTanggal.slice(start, end);

    document.getElementById("chartNav").style.display =
      allTanggal.length > 7 ? "flex" : "none";

    document.getElementById("prevChartBtn").disabled =
      currentPage === 0;

    document.getElementById("nextChartBtn").disabled =
      end >= allTanggal.length;

    bulanChart.data.labels = paged;

    bulanChart.data.datasets = [
      {
        label: "Pemasukan Sulala",
        backgroundColor: "#3b82f6",
        borderColor: "#3b82f6",
        data: paged.map(t => sulalaMap[t] || 0)
      },
      {
        label: "Pemasukan Surere",
        backgroundColor: "#f97316",
        borderColor: "#f97316",
        data: paged.map(t => surereMap[t] || 0)
      }
    ];
  }

  bulanChart.update();
}

// ==========================
// INIT
// ==========================
window.addEventListener("load", () => {
  document.getElementById("btnBulan")?.classList.add("active");
  updateIncomeChart();
});




// ==========================
// DATA TABUNGAN
// ==========================
let tabunganData = [];

// ==========================
// OPEN PAGE
// ==========================
function openTabunganPage(){

  const page =
    document.getElementById(
      "tabunganPage"
    );

  if(page){

    page.style.display =
      "block";

  }

}

// ==========================
// CLOSE PAGE
// ==========================
function closeTabunganPage(){

  const page =
    document.getElementById(
      "tabunganPage"
    );

  if(page){

    page.style.display =
      "none";

  }

}

// ==========================
// TOGGLE WALLET
// ==========================
function toggleWallet(id){

  const wallet =
    document.getElementById(id);

  if(!wallet) return;

  // ==========================
  // TUTUP
  // ==========================
  if(
    wallet.classList.contains(
      "open"
    )
  ){

    wallet.style.maxHeight =
      "0px";

    wallet.style.opacity =
      "0";

    wallet.classList.remove(
      "open"
    );

  }

  // ==========================
  // BUKA
  // ==========================
  else {

    wallet.classList.add(
      "open"
    );

    wallet.style.maxHeight =

      wallet.scrollHeight
      + "px";

    wallet.style.opacity =
      "1";

  }

}

// ==========================
// FORMAT INPUT TABUNGAN
// ==========================
window.addEventListener(
  "load",
  () => {

    const input =

      document.getElementById(
        "tabunganJumlah"
      );

    if(!input) return;

    input.addEventListener(
      "input",
      (e) => {

        let value =

          e.target.value
          .replace(/\D/g,"");

        if(!value){

          e.target.value =
            "";

          return;

        }

        e.target.value =

          Number(value)
          .toLocaleString(
            "id-ID"
          );

      }
    );

  }
);

// ==========================
// SAVE TABUNGAN
// ==========================
async function saveTabungan(){

  const owner =

    document
      .getElementById(
        "tabunganOwner"
      )
      .value;

  const jumlah =

    parseInt(

      document
        .getElementById(
          "tabunganJumlah"
        )
        .value

        .replace(/\D/g,"")

    );

  const file =

    document
      .getElementById(
        "tabunganFoto"
      )
      .files[0];

  // ==========================
  // VALIDASI
  // ==========================
  if(!jumlah || jumlah <= 0){

    showToast(
      "Nabung berapaa kaunii "
    );

    return;

  }

  if(!file){

    showToast(
      "No bukti HOAXXX"
    );

    return;

  }

  if(!bolehSaldo(-jumlah)) return;

  // ==========================
  // LOADING
  // ==========================
  showToast(
    "SABAR ..."
  );

  // ==========================
  // READER FOTO
  // ==========================
// ==========================
// COMPRESS FOTO
// ==========================
const compressedFoto =

  await compressImageSmart(
    file,
    400
  );

try{

  const item = {

    owner,

    jumlah,

    foto:
      compressedFoto,

    tanggal:
      new Date()
      .toISOString()

  };

  // ==========================
  // SAVE FIRESTORE
  // ==========================
  await fb.addDoc(

    fb.collection(
      db,
      "tabungan"
    ),

    item

  );

  // ==========================
  // MASUK PENGELUARAN
  // ==========================
  if(
    typeof addData
    === "function"
  ){

    await addData({

      ket:
        "Menabung "
        + owner,

      jumlah,

      tipe:
        "keluar",

      kategori:
        "Tabungan",

      owner:
        "-",

      tanggal:
        new Date()
        .toISOString()

    });

  }

  // ==========================
  // RESET
  // ==========================
  document
    .getElementById(
      "tabunganJumlah"
    )
    .value = "";

  document
    .getElementById(
      "tabunganFoto"
    )
    .value = "";

  showToast(
    "Masukk tabunganmu!"
  );

}

catch(err){

  console.error(err);

  showToast(
    "Gagal upload 😭"
  );

}

}

// ==========================
// RENDER TABUNGAN
// ==========================
function renderTabungan(){

  updateTotalTabungan();

  const sulalaWallet =

    document.getElementById(
      "walletSulala"
    );

  const surereWallet =

    document.getElementById(
      "walletSurere"
    );

  if(
    !sulalaWallet
    || !surereWallet
  ) return;

  // ==========================
  // RESET
  // ==========================
  sulalaWallet.innerHTML =
    "";

  surereWallet.innerHTML =
    "";

  let totalSulala = 0;
  let totalSurere = 0;

  // ==========================
  // SORT TERBARU
  // ==========================
  const sorted =

    [...tabunganData]

    .sort((a,b)=>

      new Date(b.tanggal)

      -

      new Date(a.tanggal)

    );

  // ==========================
  // LOOP
  // ==========================
  sorted.forEach(item => {

    const tanggal =

      new Date(
        item.tanggal
      )

      .toLocaleString(
        "id-ID"
      );

    const html = `

      <div class="wallet-item">

        <img

          src="${item.foto}"

          onclick="
            event.stopPropagation();
            openImageModal(
              '${item.foto}'
            )
          "

        >

        <div class="wallet-info">

          <h4>
            ${formatRupiah(
              item.jumlah
            )}
          </h4>

          <p>
            ${tanggal}
          </p>
<button
  class="delete-tabungan-btn"

  onclick="
    event.stopPropagation();
    deleteTabungan('${item.id}')
  "
>
  Hapus
</button>
        </div>

      </div>

    `;

    // ==========================
    // SULALA
    // ==========================
    if(
      item.owner
      === "sulala"
    ){

      totalSulala +=
        item.jumlah;

      sulalaWallet.innerHTML +=
        html;

    }

    // ==========================
    // SURERE
    // ==========================
    if(
      item.owner
      === "surere"
    ){

      totalSurere +=
        item.jumlah;

      surereWallet.innerHTML +=
        html;

    }

  });

  // ==========================
  // TOTAL
  // ==========================
  document
    .getElementById(
      "totalSulala"
    )
    .textContent =

      formatRupiah(
        totalSulala
      );

  document
    .getElementById(
      "totalSurere"
    )
    .textContent =

      formatRupiah(
        totalSurere
      );

}

// ==========================
// OPEN IMAGE
// ==========================
function openImageModal(src){

  const modal =

    document.getElementById(
      "imageModal"
    );

  const img =

    document.getElementById(
      "modalImage"
    );

  if(!modal || !img)
    return;

  img.src = src;

  modal.style.display =
    "flex";

}

// ==========================
// CLOSE IMAGE
// ==========================
function closeImageModal(){

  const modal =

    document.getElementById(
      "imageModal"
    );

  if(modal){

    modal.style.display =
      "none";

  }

}

// ==========================
// DELETE TABUNGAN
// ==========================
async function deleteTabungan(id){

  const yakin =
    await customConfirm(
      "Hapus tabungan ini?"
    );

  if(!yakin) return;

  try{

    await fb.deleteDoc(

      fb.doc(
        db,
        "tabungan",
        id
      )

    );

    showToast(
      "Dah Terhaposss"
    );

  }

  catch(err){

    console.error(err);

    showToast(
      "Tak bisee "
    );

  }

}

let ambilOwner = "";

// ==========================
// OPEN POPUP
// ==========================
function openAmbilPopup(owner){

  ambilOwner = owner;

  document
    .getElementById(
      "ambilPopup"
    )
    .style.display = "flex";

}

// ==========================
// CLOSE POPUP
// ==========================
function closeAmbilPopup(){

  document
    .getElementById(
      "ambilPopup"
    )
    .style.display = "none";

}

// ==========================
// CONFIRM AMBIL
// ==========================
async function confirmAmbil(){

  const jumlah = parseInt(

    document
      .getElementById(
        "ambilJumlah"
      )
      .value

      .replace(/\D/g,"")

  );

  if(!jumlah){

    showToast(
      "Isi nominal 😭"
    );

    return;

  }

  // ==========================
  // FILTER TABUNGAN OWNER
  // ==========================
  const ownerData =

    tabunganData.filter(i =>

      i.owner === ambilOwner

    );

  // ==========================
  // TOTAL TABUNGAN
  // ==========================
  const total = ownerData
    .reduce((a,b)=>

      a + b.jumlah

    ,0);

  // ==========================
  // VALIDASI
  // ==========================
  if(jumlah > total){

    showToast(
      "Tabungan tidak cukup 😭"
    );

    return;

  }

  try{

    // ==========================
    // MASUK PEMASUKAN
    // ==========================
    await addData({

      ket:
        "Ambil Tabungan "
        + ambilOwner,

      jumlah,

      tipe:
        "masuk",

      kategori:
        "Tabungan",

      owner:
        ambilOwner,

      tanggal:
        new Date()
        .toISOString()

    });

    // ==========================
    // KURANGI TABUNGAN
    // ==========================
    let sisa =
      jumlah;

    // terbaru dulu
    const sorted =

      [...ownerData]

      .sort((a,b)=>

        new Date(b.tanggal)

        -

        new Date(a.tanggal)

      );

    for(const item of sorted){

      if(sisa <= 0)
        break;

      // hapus full
      if(item.jumlah <= sisa){

        sisa -= item.jumlah;

        await fb.deleteDoc(

          fb.doc(
            db,
            "tabungan",
            item.id
          )

        );

      }

      // kurangi sebagian
      else {

        await fb.updateDoc(

          fb.doc(
            db,
            "tabungan",
            item.id
          ),

          {

            jumlah:
              item.jumlah - sisa

          }

        );

        sisa = 0;

      }

    }

    // ==========================
    // RESET
    // ==========================
    document
      .getElementById(
        "ambilJumlah"
      )
      .value = "";

    closeAmbilPopup();

    showToast(
      "💸 Berhasil ambil tabungan!"
    );

  }

  catch(err){

    console.error(err);

    showToast(
      "Gagal ambil 😭"
    );

  }

}

const mataKiri =
  document.getElementById(
    "mataKiri"
  );

const mataKanan =
  document.getElementById(
    "mataKanan"
  );

function blinkPenguin(){

  mataKiri.setAttribute(
    "ry",
    "1"
  );

  mataKanan.setAttribute(
    "ry",
    "1"
  );

  setTimeout(() => {

    mataKiri.setAttribute(
      "ry",
      "6"
    );

    mataKanan.setAttribute(
      "ry",
      "6"
    );

  },150);

}

// blink random
setInterval(() => {

  blinkPenguin();

},4000);



// ==========================
// UPDATE PENGUIN MOOD
// ==========================
function updatePenguinMood(){

  const mulut =
    document.getElementById(
      "mulut"
    );

  const penguin =
    document.getElementById(
      "penguin"
    );

  const pipiKiri =
    document.querySelectorAll(
      'ellipse[fill="#F888A2"]'
    )[0];

  const pipiKanan =
    document.querySelectorAll(
      'ellipse[fill="#F888A2"]'
    )[1];

  if(
    !mulut ||
    !penguin
  ) return;

  // ==========================
  // SALDO KRITIS
  // ==========================
if(
  Number(saldoGlobal || 0)
  <= 100000
){

    // mulut sedih
    mulut.setAttribute(

      "d",

      "M52 78 Q60 70 68 78"

    );

    // pipi redup
    if(pipiKiri)
      pipiKiri.style.opacity = ".35";

    if(pipiKanan)
      pipiKanan.style.opacity = ".35";

    // badan turun dikit
    penguin.style.transform =
      "translateY(4px)";

  }

  // ==========================
  // NORMAL
  // ==========================
  else {

    // senyum
    mulut.setAttribute(

      "d",

      "M52 74 Q60 79 68 74"

    );

    // pipi normal
    if(pipiKiri)
      pipiKiri.style.opacity = ".75";

    if(pipiKanan)
      pipiKanan.style.opacity = ".75";

    penguin.style.transform =
      "translateY(0px)";

  }

}

// ==========================
// PENGUIN HAPPY
// ==========================

function penguinHappy(){

  const penguin =
    document.getElementById(
      "penguin"
    );

  if(!penguin) return;

  // reset
  penguin.classList.remove(
    "penguin-happy"
  );

  // trigger ulang animasi
  void penguin.offsetWidth;

  penguin.classList.add(
    "penguin-happy"
  );

const mataKiri =
  document.getElementById(
    "mataKiri"
  );

const mataKanan =
  document.getElementById(
    "mataKanan"
  );

// mata > <
mataKiri.setAttribute(
  "ry",
  "1"
);

mataKanan.setAttribute(
  "ry",
  "1"
);

  // stop
  setTimeout(() => {

    penguin.classList.remove(
      "penguin-happy"
    );
    
mataKiri.setAttribute(
  "ry",
  "6"
);

mataKanan.setAttribute(
  "ry",
  "6"
);

  },2000);

}

/* =========================================
   FINANCE CALCULATOR FULL JS (+ - × ÷)
========================================= */
const FINANCE_HISTORY_KEY = "financeCalcHistory";
let financeCalcHistory = [];
let calcExpr = ""; // contoh: "1500+2*3"

// format angka aplikasi (dipakai juga di luar kalkulator)
function formatRupiah(num) {
  return " " + Number(num).toLocaleString("id-ID");
}

// tampilan: titik ribuan, koma desimal, simbol × ÷ −
function calcTampil(expr) {
  return expr
    .replace(/\d+(\.\d*)?/g, n => {
      const [bulat, desimal] = n.split(".");
      return Number(bulat).toLocaleString("id-ID") + (desimal === undefined ? "" : "," + desimal);
    })
    .replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−");
}

// kali & bagi didahulukan, tanpa eval
function calcHitung(expr) {
  const t = expr.replace(/[+\-*/.]+$/, "").match(/^-?[\d.]+|[\d.]+|[+\-*/]/g);
  if (!t) return null;
  const suku = [Number(t[0])];
  for (let i = 1; i < t.length; i += 2) {
    const op = t[i], n = Number(t[i + 1]);
    if (op === "*") suku[suku.length - 1] *= n;
    else if (op === "/") suku[suku.length - 1] /= n;
    else suku.push(op === "-" ? -n : n);
  }
  const hasil = suku.reduce((a, b) => a + b, 0);
  return Number.isFinite(hasil) ? Number(hasil.toFixed(8)) : NaN;
}

function calcTeks(hasil) {
  return Number.isNaN(hasil) ? "Tidak bisa dibagi 0" : calcTampil(String(hasil));
}

function calcUpdate() {
  const layar = document.getElementById("financeCalcDisplay");
  const intip = document.getElementById("financeCalcPreview");
  if (layar) {
    layar.value = calcTampil(calcExpr);
    layar.scrollLeft = layar.scrollWidth;
  }
  if (intip) {
    const adaHitungan = /\d[+\-*/]\d/.test(calcExpr);
    intip.textContent = adaHitungan ? "= " + calcTeks(calcHitung(calcExpr)) : "";
  }
}

window.financeCalcInput = function (v) {
  const angkaAkhir = calcExpr.split(/[+\-*/]/).pop();
  if ("+-*/".includes(v)) {
    if (!calcExpr && v !== "-") return;
    calcExpr = calcExpr.replace(/[+\-*/.]+$/, "") + v;
  } else if (v === ".") {
    if (angkaAkhir.includes(".")) return;
    calcExpr += angkaAkhir ? "." : "0.";
  } else {
    calcExpr = angkaAkhir === "0" ? calcExpr.slice(0, -1) + v : calcExpr + v;
  }
  calcUpdate();
};

window.financeCalcBackspace = function () {
  calcExpr = calcExpr.slice(0, -1);
  calcUpdate();
};

window.financeCalcClear = function () {
  calcExpr = "";
  calcUpdate();
};

window.financeCalculate = function () {
  if (!/\d[+\-*/]\d/.test(calcExpr)) return;
  const hasil = calcHitung(calcExpr);
  if (Number.isNaN(hasil)) return;

  financeCalcHistory.unshift({
    expression: calcTampil(calcExpr),
    result: calcTeks(hasil),
    time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
    createdAt: Date.now()
  });
  financeCalcHistory = financeCalcHistory.slice(0, 20);
  localStorage.setItem(FINANCE_HISTORY_KEY, JSON.stringify(financeCalcHistory));

  calcExpr = String(hasil);
  calcUpdate();
  renderFinanceCalcHistory();
};

function renderFinanceCalcHistory() {
  const list = document.getElementById("financeCalcHistoryList");
  if (!list) return;
  list.innerHTML = financeCalcHistory.map(i => `
    <div class="finance-calc-history-item">
      <div class="finance-calc-expression">${i.expression}</div>
      <div class="finance-calc-result">= ${i.result}</div>
    </div>`).join("") || '<p class="finance-calc-empty">Belum ada history</p>';
}

window.toggleFinanceCalc = function () {
  document.getElementById("financeCalcBox")?.classList.toggle("active");
};

window.toggleFinanceCalcMini = function () {
  document.getElementById("financeCalcBox")?.classList.toggle("minimized");
};

// keyboard: hanya saat kalkulator terbuka & tidak sedang mengetik di form
document.addEventListener("keydown", e => {
  const box = document.getElementById("financeCalcBox");
  if (!box?.classList.contains("active")) return;
  if (e.target.matches("input:not([readonly]), select, textarea")) return;

  if (/^[0-9+\-*/]$/.test(e.key)) financeCalcInput(e.key);
  else if (e.key === "." || e.key === ",") financeCalcInput(".");
  else if (e.key === "Enter" || e.key === "=") { e.preventDefault(); financeCalculate(); }
  else if (e.key === "Backspace") financeCalcBackspace();
  else if (e.key === "Escape") financeCalcClear();
});

window.addEventListener("load", () => {
  try {
    const tersimpan = JSON.parse(localStorage.getItem(FINANCE_HISTORY_KEY) || "[]");
    financeCalcHistory = tersimpan.filter(i => Date.now() - i.createdAt < 7 * 86400000);
  } catch {
    financeCalcHistory = [];
  }
  renderFinanceCalcHistory();
});

/* ============================================
   HEALTHY ROUTINE: rutinitas tetap + kalender
   Firestore project duit-6d8a8, collection "healthy_routine"
   - tipe "rutin"  : rutinitas tetap (muncul tiap hari sejak "mulai")
   - tipe "centang": rutin yang dicentang pada tanggal tertentu
   - tipe "tugas"  : kegiatan sekali jalan di satu tanggal
============================================ */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  if (!$("page-sehat")) return;

  const COL = "healthy_routine";

  // Database khusus halaman Sehat (project duit-6d8a8), diisi di index.html.
  // Data keuangan tetap di project lama.
  let db;
  const esc = s => String(s ?? "").replace(/[&<>"']/g,
    c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const kunci = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dariKunci = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const hariIni = () => kunci(new Date());
  const cid = (tgl, id) => `c_${tgl}_${id}`;

  // pilihan rutinitas: [jam, kegiatan]. Jam kerja 08.00-17.00 sengaja tidak diisi.
  const PRESET = {
    pagi: [
      ["06:00", "Bangun & minum air putih"],
      ["06:10", "Peregangan ringan"],
      ["06:30", "Olahraga pagi (jalan / jogging)"],
      ["06:50", "Mandi & skincare"],
      ["07:15", "Sarapan bergizi"],
      ["07:40", "Cek barang bawaan kerja"]
    ],
    siang: [
      ["10:00", "Minum air putih"],
      ["10:15", "Peregangan di kursi"],
      ["12:00", "Makan siang tenang"],
      ["12:30", "Jalan santai 10 menit"],
      ["15:00", "Camilan sehat (buah / kacang)"],
      ["15:15", "Istirahat mata (lihat jauh 20 detik)"]
    ],
    malam: [
      ["17:30", "Istirahat sebentar setelah pulang"],
      ["18:00", "Makan malam"],
      ["18:30", "Olahraga (kekuatan / cardio)"],
      ["19:30", "Mandi & bersih-bersih"],
      ["20:00", "Waktu santai / hobi"],
      ["20:30", "Siapkan baju & tas besok"],
      ["21:00", "Skincare & sikat gigi"],
      ["21:30", "Matikan layar & relaksasi"],
      ["22:00", "Tidur"]
    ]
  };
  const CATATAN = {
    pagi: "Sebelum berangkat kerja. Tap yang mau kamu lakukan.",
    siang: "Jam kerja 08.00–17.00 nggak perlu diisi. Ini cuma pilihan buat jeda kerja.",
    malam: "Setelah pulang kerja. Tap yang mau kamu lakukan."
  };
  const GRUP = [
    ["pagi", "🌤️ Pagi"],
    ["siang", "💼 Siang (jam kerja)"],
    ["malam", "🌙 Malam"],
    ["lain", "📝 Tanpa jam"]
  ];
  const blok = w => !w ? "lain" : w < "08:00" ? "pagi" : w < "17:00" ? "siang" : "malam";

  const ICON_DEL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';

  let hari = hariIni();
  let bulan = new Date(dariKunci(hari).getFullYear(), dariKunci(hari).getMonth(), 1);
  let tab = "pagi";
  let rutin = [], tugas = [], centang = new Set();
  let mulaiDipanggil = false;

  // ---------- data per hari ----------
  const aktif = (r, d) => (r.mulai || "") <= d && (!r.berhenti || d < r.berhenti);

  function itemsHari(d) {
    const out = [];
    rutin.forEach(r => {
      if (aktif(r, d)) out.push({ kind: "rutin", id: r.id, teks: r.teks, waktu: r.waktu || "",
        createdAt: r.createdAt || 0, selesai: centang.has(cid(d, r.id)) });
    });
    tugas.forEach(t => {
      if (t.tanggal === d) out.push({ kind: "tugas", id: t.id, teks: t.teks, waktu: t.waktu || "",
        createdAt: t.createdAt || 0, selesai: !!t.selesai });
    });
    return out.sort((a, b) =>
      (a.waktu || "99:99").localeCompare(b.waktu || "99:99") || a.createdAt - b.createdAt);
  }

  function hitung(d) {
    const l = itemsHari(d);
    return { total: l.length, done: l.filter(i => i.selesai).length };
  }
  const sukses = d => { const h = hitung(d); return h.total > 0 && h.done === h.total; };

  function streak() {
    const d = new Date();
    if (!sukses(kunci(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (n < 366 && sukses(kunci(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- render ----------
  function renderHari() {
    const list = itemsHari(hari);
    const { total, done } = hitung(hari);
    const persen = total ? Math.round(done / total * 100) : 0;

    $("shTanggal").textContent = new Intl.DateTimeFormat("id-ID", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    }).format(dariKunci(hari));
    $("shHint").textContent = hari === hariIni() ? "Hari ini" : "Ketuk untuk ke hari ini";

    $("shCount").textContent = `${done} / ${total}`;
    $("shPersen").textContent = persen + "%";
    $("shBar").style.width = persen + "%";
    $("shMsg").textContent = !total
      ? "Belum ada kegiatan. Pilih rutinitas di bawah ya 🌷"
      : done === total ? "Mantap, semua kegiatan selesai! 🎉"
      : done === 0 ? "Yuk mulai satu per satu 💪"
      : "Bagus, lanjutkan ya 💗";

    if (!total) {
      $("shList").innerHTML = `<div class="sh-empty"><b>Belum ada kegiatan</b>Pilih rutinitas atau tulis sendiri di bawah.</div>`;
      return;
    }
    $("shList").innerHTML = GRUP.map(([g, judul]) => {
      const isi = list.filter(i => blok(i.waktu) === g);
      if (!isi.length) return "";
      return `<p class="sh-grup">${judul}</p>` + isi.map(i => `
        <div class="sh-item">
          <label class="sh-check">
            <input type="checkbox" data-k="${i.kind}" data-id="${esc(i.id)}" ${i.selesai ? "checked" : ""}>
            <span class="sh-text">${esc(i.teks)}${i.kind === "rutin" ? "<small>📌 Tiap hari</small>" : ""}</span>
          </label>
          ${i.waktu ? `<span class="sh-time">${esc(i.waktu)}</span>` : ""}
          <button type="button" class="sh-del" data-hapus="${esc(i.id)}" data-k="${i.kind}" aria-label="Hapus">${ICON_DEL}</button>
        </div>`).join("");
    }).join("");
  }

  // jam pilihan rutinitas yang diubah sendiri (disimpan per nama kegiatan)
  const KUNCI_JAM = "healthyJam";
  let jamKu = {};
  try { jamKu = JSON.parse(localStorage.getItem(KUNCI_JAM)) || {}; } catch {}
  Object.values(PRESET).forEach(l => l.forEach(p => { if (jamKu[p[1]]) p[0] = jamKu[p[1]]; }));

  function renderChips() {
    $("shTabs").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    $("shTabNote").textContent = CATATAN[tab];
    const ada = new Set(itemsHari(hari).map(i => i.teks.toLowerCase()));
    $("shChips").innerHTML = PRESET[tab].map((p, i) => `
      <div style="position:relative">
        <button type="button" class="sh-chip ${ada.has(p[1].toLowerCase()) ? "on" : ""}" data-i="${i}">
          <i>${p[0].replace(":", ".")}</i><span style="padding-right:34px">${esc(p[1])}</span>
        </button>
        <label style="position:absolute;right:44px;top:50%;transform:translateY(-50%);width:28px;height:28px;display:grid;place-items:center;border:2px solid #475569;border-radius:8px;font-size:13px;overflow:hidden">
          ✏️
          <input type="time" value="${p[0]}" data-jam="${i}" aria-label="Edit jam ${esc(p[1])}"
            onclick="this.showPicker?.()"
            style="position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;padding:0;opacity:0">
        </label>
      </div>`).join("");
  }

  function renderKalender() {
    const y = bulan.getFullYear(), m = bulan.getMonth();
    $("shBulan").textContent = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(bulan);
    const awal = new Date(y, m, 1).getDay();
    const jumlah = new Date(y, m + 1, 0).getDate();
    const today = hariIni();
    let html = "", ok = 0;

    for (let i = 0; i < awal; i++) html += '<div class="sh-day is-empty" aria-hidden="true"></div>';
    for (let d = 1; d <= jumlah; d++) {
      const k = kunci(new Date(y, m, d));
      const { total, done } = hitung(k);
      const penuh = total > 0 && done === total;
      if (penuh) ok++;
      const cls = [penuh ? "is-ok" : done > 0 ? "is-part" : "", k === today ? "is-today" : "", k === hari ? "is-sel" : ""]
        .filter(Boolean).join(" ");
      html += `<button type="button" class="sh-day ${cls}" data-hari="${k}" aria-label="${k}${penuh ? ", semua selesai" : ""}">
        <span>${d}</span>${penuh ? "<i>✓</i>" : ""}</button>`;
    }
    $("shGrid").innerHTML = html;
    $("shSukses").textContent = ok + " hari";
    $("shStreak").textContent = streak() + " hari";
  }

  function render() { renderHari(); renderChips(); renderKalender(); }

  function status(pesan) {
    const el = $("shStatus");
    el.textContent = pesan || "";
    el.hidden = !pesan;
  }

  // ---------- aksi ----------
  async function tambahItem(teks, waktu) {
    if (!db) return showToast("Database belum siap, coba lagi", "error");
    try {
      if ($("shUlang").checked) {
        await fb.addDoc(fb.collection(db, COL), {
          tipe: "rutin", teks, waktu: waktu || "", mulai: hari, berhenti: "", createdAt: Date.now()
        });
      } else {
        await fb.addDoc(fb.collection(db, COL), {
          tipe: "tugas", teks, waktu: waktu || "", selesai: false, tanggal: hari, createdAt: Date.now()
        });
      }
      return true;
    } catch (err) {
      console.error("Tambah kegiatan gagal:", err);
      alert("Gagal simpan.\n" + err.name + ": " + err.message);
    }
  }

  async function hapusItem(kind, id) {
    try {
      if (kind === "tugas") {
        await fb.deleteDoc(fb.doc(db, COL, id));
      } else {
        const r = rutin.find(x => x.id === id);
        if (!r) return;
        // dibuat hari ini atau setelahnya: hapus total. Kalau tidak: berhenti mulai hari ini (hari lalu tetap aman)
        if ((r.mulai || "") >= hari) await fb.deleteDoc(fb.doc(db, COL, id));
        else await fb.updateDoc(fb.doc(db, COL, id), { berhenti: hari });
      }
    } catch (err) {
      console.error("Hapus kegiatan gagal:", err);
      showToast("Gagal hapus", "error");
    }
  }

  async function centangItem(kind, id, nilai) {
    try {
      if (kind === "tugas") {
        await fb.updateDoc(fb.doc(db, COL, id), { selesai: nilai });
      } else if (nilai) {
        await fb.setDoc(fb.doc(db, COL, cid(hari, id)), { tipe: "centang", tanggal: hari, tid: id, at: Date.now() });
      } else {
        await fb.deleteDoc(fb.doc(db, COL, cid(hari, id)));
      }
    } catch (err) {
      console.error("Update kegiatan gagal:", err);
      showToast("Gagal update, cek koneksi", "error");
      render();
    }
  }

  async function tambahManual() {
    const teks = $("shTeks").value.trim();
    const waktu = $("shWaktu").value;
    if (!teks) return showToast("Isi dulu kegiatannya", "error");
    const btn = $("shTambah");
    btn.disabled = true;
    const ok = await tambahItem(teks, waktu);
    btn.disabled = false;
    if (ok) { $("shTeks").value = ""; $("shWaktu").value = ""; $("shTeks").focus(); }
  }

  function pindahHari(k) {
    hari = k;
    const d = dariKunci(k);
    bulan = new Date(d.getFullYear(), d.getMonth(), 1);
    render();
  }

  // ---------- events ----------
  $("shTambah").addEventListener("click", tambahManual);
  $("shTeks").addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); tambahManual(); }
  });
  $("shPrev").addEventListener("click", () => { const d = dariKunci(hari); d.setDate(d.getDate() - 1); pindahHari(kunci(d)); });
  $("shNext").addEventListener("click", () => { const d = dariKunci(hari); d.setDate(d.getDate() + 1); pindahHari(kunci(d)); });
  $("shMid").addEventListener("click", () => pindahHari(hariIni()));
  $("shBlnPrev").addEventListener("click", () => { bulan = new Date(bulan.getFullYear(), bulan.getMonth() - 1, 1); renderKalender(); });
  $("shBlnNext").addEventListener("click", () => { bulan = new Date(bulan.getFullYear(), bulan.getMonth() + 1, 1); renderKalender(); });

  $("shGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-hari]");
    if (b) pindahHari(b.dataset.hari);
  });
  $("shTabs").addEventListener("click", e => {
    const b = e.target.closest("[data-tab]");
    if (b) { tab = b.dataset.tab; renderChips(); }
  });
  $("shChips").addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const [waktu, teks] = PRESET[tab][Number(b.dataset.i)];
    const ada = itemsHari(hari).find(i => i.teks.toLowerCase() === teks.toLowerCase());
    if (ada) hapusItem(ada.kind, ada.id);   // tap lagi = batal
    else tambahItem(teks, waktu);
  });

  $("shChips").addEventListener("change", async e => {
    const el = e.target.closest("[data-jam]");
    if (!el || !el.value) return;
    const p = PRESET[tab][Number(el.dataset.jam)];
    p[0] = jamKu[p[1]] = el.value;
    try {
      await fb.setDoc(fb.doc(db, COL, "jam"), { tipe: "jam", jam: jamKu }, { merge: true });
      // kegiatan yang sudah dipilih ikut ganti jam
      const sama = x => x.teks.toLowerCase() === p[1].toLowerCase() && !x.berhenti;
      for (const x of [...rutin, ...tugas].filter(sama)) {
        await fb.updateDoc(fb.doc(db, COL, x.id), { waktu: el.value });
      }
    } catch (err) {
      console.error("Ubah jam gagal:", err);
      alert("Gagal simpan.\n" + err.name + ": " + err.message);
    }
  });

  $("shList").addEventListener("change", e => {
    const cb = e.target.closest("input[data-id]");
    if (cb) centangItem(cb.dataset.k, cb.dataset.id, cb.checked);
  });
  $("shList").addEventListener("click", async e => {
    const b = e.target.closest("[data-hapus]");
    if (!b) return;
    if (b.dataset.k === "rutin" &&
        !(await customConfirm("Hapus rutinitas ini mulai hari ini dan seterusnya? Hari yang sudah lewat tetap aman."))) return;
    hapusItem(b.dataset.k, b.dataset.hapus);
  });

  // ---------- realtime ----------
  // sekali saja: data yang tadinya cuma di HP ini dikirim ke database
  async function pindahkanDataHP() {
    if (localStorage.getItem("healthyPindah")) return;
    try {
      const lama = JSON.parse(localStorage.getItem("healthyRoutine") || "{}");
      for (const [id, v] of Object.entries(lama)) await fb.setDoc(fb.doc(db, COL, id), v);
      const jam = JSON.parse(localStorage.getItem("healthyJam") || "{}");
      if (Object.keys(jam).length) await fb.setDoc(fb.doc(db, COL, "jam"), { tipe: "jam", jam }, { merge: true });
      localStorage.setItem("healthyPindah", "1"); // data lama di HP dibiarkan sebagai cadangan
    } catch (err) {
      console.error("Pindah data gagal:", err);
      status("Data lama di HP belum terkirim. Cek koneksi dan Firestore Rules.");
    }
  }

  function mulai() {
    if (mulaiDipanggil) return;
    if (!window.fb || !window.dbSehat) return void setTimeout(mulai, 500);
    db = window.dbSehat;
    mulaiDipanggil = true;
    pindahkanDataHP();

    fb.onSnapshot(
      fb.collection(db, COL),
      snap => {
        const semua = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        rutin = semua.filter(x => x.tipe === "rutin");
        tugas = semua.filter(x => x.tipe === "tugas");
        const jamBaru = semua.find(x => x.id === "jam");
        if (jamBaru) {
          jamKu = jamBaru.jam || {};
          Object.values(PRESET).forEach(l => l.forEach(p => { if (jamKu[p[1]]) p[0] = jamKu[p[1]]; }));
        }
        centang = new Set(semua.filter(x => x.tipe === "centang").map(x => x.id));
        status("");
        render();
      },
      err => {
        console.error("Healthy Routine listener:", err);
        status("Data belum bisa dimuat. Cek koneksi dan Firestore Rules.");
      }
    );
  }

  render();
  window.addEventListener("load", mulai);
})();

// ==========================
// INPUT KATEGORI (sinkron dengan dropdown)
// ==========================
const kategoriInput = document.getElementById("kategoriInput");

function cariKategori(nama) {
  return [...kategoriSelect.options].find(
    o => !o.dataset.ketik && o.value.toLowerCase() === nama.toLowerCase()
  );
}

// kategori dari transaksi lama ikut masuk dropdown
function muatKategori() {
  data.forEach(i => {
    const nama = String(i.kategori || "").trim();
    if (i.tipe === "keluar" && nama && nama !== "-" && !isTabungan(i) && !cariKategori(nama)) {
      kategoriSelect.add(new Option(nama, nama));
    }
  });
}

function tampilkanInputKategori() {
  const keluar = tipeSelect.value === "keluar";
  kategoriInput.style.display = keluar ? "block" : "none";
  kategoriInput.value = keluar ? kategoriSelect.value : "";
}

kategoriInput.addEventListener("input", () => {
  const nama = kategoriInput.value.trim();
  kategoriSelect.querySelector("[data-ketik]")?.remove();
  if (!nama) return (kategoriSelect.value = "");

  let opsi = cariKategori(nama);
  if (!opsi) {
    opsi = new Option(nama, nama);
    opsi.dataset.ketik = "1";
    kategoriSelect.add(opsi);
  }
  kategoriSelect.value = opsi.value;
});

kategoriSelect.addEventListener("change", () => {
  kategoriInput.value = kategoriSelect.value;
});
tipeSelect.addEventListener("change", tampilkanInputKategori);
form.addEventListener("reset", () => {
  kategoriInput.style.display = "none";
});


// ==========================
// PAYLATER (halaman belanja)
// Firestore: collection "paylater" (1 dokumen = 1 paylater)
// ==========================
(() => {
  const $ = id => document.getElementById(id);
  const BLN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  const rp = n => "Rp " + Number(n || 0).toLocaleString("id-ID");
  const tgl = d => `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`;
  const esc = s => String(s ?? "").replace(/[&<>"']/g,
    c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

  let plans = [];
  const picked = new Map();   // id -> Set nomor cicilan
  const open = new Set();     // id kartu yang daftar cicilannya terbuka penuh
  let editingId = null;
  let armed = null, armTimer;

  const col = () => fb.collection(db, "paylater");

  // ---------- tanggal ----------
  function dueDate(p, i) {
    const [y, m, d] = String(p.mulai).split("-").map(Number);
    const last = new Date(y, m + i, 0).getDate();      // akhir bulan target
    return new Date(y, m - 1 + i, Math.min(d, last));  // 31 -> aman di bulan pendek
  }
  function diff(p, i) {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((dueDate(p, i) - t) / 86400000);
  }
  function stat(d) {
    if (d < 0) return { cls: "late", txt: `Telat ${-d} hari` };
    if (d === 0) return { cls: "soon", txt: "Hari ini" };
    return { cls: d <= 7 ? "soon" : "", txt: `${d} hari lagi` };
  }
  const info = p => {
    const n = Number(p.tenor) || 0, paid = p.paid || {};
    const unpaid = [...Array(n).keys()].filter(i => !paid[i + 1]);
    return { n, nom: Number(p.nominal) || 0, paid, unpaid, paidCount: n - unpaid.length };
  };

  // ---------- render ----------
  const ICON_EDIT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  const ICON_DEL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
  const ICON_SHIELD = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>';

  function card(p) {
    const { n, nom, paid, unpaid, paidCount } = info(p);
    const sel = picked.get(p.id) || new Set();
    const exp = open.has(p.id);
    const all = [...Array(n).keys()];
    const show = exp ? all : unpaid.slice(0, 4);

    let hero;
    if (unpaid.length) {
      const nx = unpaid[0], st = stat(diff(p, nx));
      hero = `
        <p class="pl-hero-label">Tagihan berikutnya, cicilan ${nx + 1} dari ${n}</p>
        <div class="pl-hero-amount">${rp(nom)}</div>
        <div class="pl-hero-due"><span>Jatuh tempo ${tgl(dueDate(p, nx))}</span><span class="pl-chip">${st.txt}</span></div>`;
    } else {
      hero = `
        <p class="pl-hero-label">Semua cicilan sudah lunas</p>
        <div class="pl-hero-amount">${rp(0)}</div>
        <div class="pl-hero-due"><span>Tidak ada tagihan tersisa</span></div>`;
    }

    const rows = show.map(i => {
      const k = i + 1, isPaid = !!paid[k], st = stat(diff(p, i));
      const sub = isPaid ? "Lunas"
        : `Jatuh tempo ${tgl(dueDate(p, i))}${st.cls ? ", " + st.txt.toLowerCase() : ""}`;
      return `
        <label class="pl-row ${isPaid ? "paid" : ""}">
          <input type="checkbox" data-n="${k}" ${isPaid ? "checked disabled" : sel.has(k) ? "checked" : ""}>
          <span class="pl-row-main"><b>Cicilan ${k} dari ${n}</b><small class="${isPaid ? "" : st.cls}">${sub}</small></span>
          <span class="pl-amt">${rp(nom)}</span>
        </label>`;
    }).join("");

    const sub = [p.produk, Number(p.lainnya) > 0 ? `+${p.lainnya} produk lainnya` : ""].filter(Boolean).join("  ");

    return `
      <article class="pl-card ${unpaid.length ? "" : "done"}" data-id="${p.id}">
        <div class="pl-chead">
          <div class="pl-ctitle"><h4>${esc(p.merchant)}</h4>${sub ? `<p>${esc(sub)}</p>` : ""}</div>
          <div class="pl-tools">
            <button type="button" class="pl-ico" data-act="edit" aria-label="Edit">${ICON_EDIT}</button>
            <button type="button" class="pl-ico danger" data-act="del" aria-label="Hapus">${ICON_DEL}</button>
          </div>
        </div>
        ${p.asuransi ? `<span class="pl-shield">${ICON_SHIELD}Dilindungi asuransi</span>` : ""}
        <div class="pl-hero">
          ${hero}
          <div class="pl-track"><div style="width:${n ? paidCount / n * 100 : 0}%"></div></div>
          <div class="pl-hero-stats"><span>${paidCount} dari ${n} lunas</span><span>Sisa ${rp(unpaid.length * nom)}</span></div>
        </div>
        <div class="pl-list">${rows || '<p class="pl-done-msg">Semua cicilan lunas. Mantap!</p>'}</div>
        ${n > 4 ? `<button type="button" class="pl-more-btn" data-act="toggle">${exp ? "Tampilkan lebih sedikit" : `Lihat semua ${n} cicilan`}</button>` : ""}
        ${unpaid.length ? `
        <div class="pl-pay">
          <div class="pl-pay-top">
            <label class="pl-all"><input type="checkbox" data-all ${sel.size === unpaid.length ? "checked" : ""}><span>Pilih semua</span></label>
            <small>${unpaid.length} tagihan</small>
          </div>
          <div class="pl-pay-row">
            <div><small>Total tagihan</small><b>${rp(sel.size * nom)}</b></div>
            <button type="button" class="pl-pay-btn ${armed === p.id ? "armed" : ""}" data-act="pay" ${sel.size ? "" : "disabled"}>${armed === p.id ? "Yakin? Tap lagi" : "Bayar tagihan"}</button>
          </div>
        </div>` : ""}
      </article>`;
  }

  function render() {
    const box = $("plPlans");
    if (!box) return;

    const sorted = [...plans].sort((a, b) => {
      const ia = info(a), ib = info(b);
      if (!ia.unpaid.length !== !ib.unpaid.length) return ia.unpaid.length ? -1 : 1;
      if (!ia.unpaid.length) return 0;
      return dueDate(a, ia.unpaid[0]) - dueDate(b, ib.unpaid[0]);
    });

    const aktif = plans.filter(p => info(p).unpaid.length);
    $("plSisaAll").textContent = rp(plans.reduce((s, p) => { const i = info(p); return s + i.unpaid.length * i.nom; }, 0));
    $("plAktif").textContent = aktif.length;

    box.innerHTML = sorted.length
      ? sorted.map(card).join("")
      : `<div class="pl-empty"><b>Belum ada paylater</b>Tap "+ Tambah" untuk mencatat cicilan pertamamu.</div>`;
  }

  // ---------- form ----------
  const val = id => $(id).value.trim();
  const nominalNum = () => parseInt(val("plfNominal").replace(/\D/g, "")) || 0;

  function syncChips() {
    document.querySelectorAll("#plfChips button").forEach(b =>
      b.classList.toggle("on", b.dataset.v === val("plfTenor")));
  }

  function preview() {
    const nom = nominalNum(), t = parseInt(val("plfTenor")) || 0, el = $("plfPreview");
    if (!nom || !t) { el.textContent = "Isi nominal dan tenor untuk lihat ringkasan."; return; }
    let akhir = "";
    if (val("plfMulai")) {
      akhir = `, lunas pada <b>${tgl(dueDate({ mulai: val("plfMulai") }, t - 1))}</b>`;
    }
    el.innerHTML = `${t} × ${rp(nom)} = <b>${rp(nom * t)}</b>${akhir}`;
  }

  function openForm(id) {
    editingId = id;
    const p = plans.find(x => x.id === id);
    $("plFormTitle").textContent = p ? "Edit paylater" : "Paylater baru";
    $("plfMerchant").value = p?.merchant || "";
    $("plfProduk").value = p?.produk || "";
    $("plfLainnya").value = p?.lainnya || "";
    $("plfNominal").value = p ? Number(p.nominal).toLocaleString("id-ID") : "";
    $("plfTenor").value = p?.tenor || 12;
    $("plfMulai").value = p?.mulai || "";
    $("plfAsuransi").checked = p ? !!p.asuransi : true;
    syncChips(); preview();
    $("plScanNote").hidden = true;
    $("plForm").hidden = false;
    $("plForm").scrollIntoView({ block: "start" });
  }

  function closeForm() {
    $("plForm").hidden = true;
    editingId = null;
  }

  async function save() {
    const merchant = val("plfMerchant"), nominal = nominalNum();
    const tenor = parseInt(val("plfTenor")), mulai = val("plfMulai");
    if (!merchant) return showToast("Nama tokonya mana?", "error");
    if (!nominal) return showToast("Cicilan per bulan belum diisi", "error");
    if (!tenor || tenor < 1 || tenor > 60) return showToast("Tenor 1 sampai 60 bulan", "error");
    if (!mulai) return showToast("Pilih tanggal jatuh tempo pertama", "error");

    const data = {
      merchant, produk: val("plfProduk"),
      lainnya: parseInt(val("plfLainnya")) || 0,
      nominal, tenor, mulai,
      asuransi: $("plfAsuransi").checked
    };

    try {
      if (editingId) await fb.updateDoc(fb.doc(db, "paylater", editingId), data);
      else await fb.addDoc(col(), { ...data, paid: {}, createdAt: new Date().toISOString() });
      showToast(editingId ? "Paylater diperbarui" : "Paylater ditambahkan", "success");
      closeForm();
    } catch (err) {
      console.error("Simpan paylater gagal:", err);
      showToast("Gagal simpan, cek koneksi", "error");
    }
  }

  async function remove(id) {
    if (!(await customConfirm("Hapus paylater ini?"))) return;
    try {
      await fb.deleteDoc(fb.doc(db, "paylater", id));
      picked.delete(id); open.delete(id);
      showToast("Dah terhaposs!", "success");
    } catch (err) {
      console.error(err);
      showToast("Gagal hapus", "error");
    }
  }

  // ---------- bayar ----------
  async function pay(id) {
    const p = plans.find(x => x.id === id), sel = picked.get(id);
    if (!p || !sel || !sel.size) return;
    if (!bolehSaldo(-sel.size * Number(p.nominal))) { armed = null; render(); return; }

    // tap pertama = konfirmasi, tap kedua = bayar
    if (armed !== id) {
      armed = id; render();
      clearTimeout(armTimer);
      armTimer = setTimeout(() => { armed = null; render(); }, 3000);
      return;
    }
    clearTimeout(armTimer); armed = null;

    const list = [...sel].sort((a, b) => a - b);
    const t = info(p).n;
    try {
      const now = new Date().toISOString(), upd = {};
      for (const k of list) {
        await addData({
          ket: `Paylater ${p.produk || p.merchant} (cicilan ${k}/${t})`,
          jumlah: Number(p.nominal), tipe: "keluar", kategori: "Paylater",
          owner: "-", tanggal: now
        });
        upd["paid." + k] = now;
      }
      await fb.updateDoc(fb.doc(db, "paylater", id), upd);
      picked.delete(id);
      showToast(list.length > 1 ? `${list.length} cicilan lunas!` : "Cicilan lunas!", "success");
    } catch (err) {
      console.error("Bayar paylater gagal:", err);
      showToast("Gagal bayar, coba lagi", "error");
      render();
    }
  }

  // ---------- scan foto (OCR di browser, tanpa API key) ----------
  const MON = { jan:0, feb:1, mar:2, apr:3, mei:4, jun:5, jul:6, agu:7, agt:7, sep:8, okt:9, nov:10, des:11 };
  const SKIP = /INDODANA|FINANCE|DILINDUNGI|ASURANSI|SEMUA|BAYAR|TAGIHAN|HOME|DANA TUNAI|SCAN|TRANSAKSI|AKUN|JATUH|TEMPO|CICILAN/;

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
      s.onload = res;
      s.onerror = () => rej(new Error("Tesseract gagal dimuat"));
      document.head.appendChild(s);
    });
  }

  const titleCase = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  const pad = n => String(n).padStart(2, "0");

  // baca teks hasil OCR jadi data paylater
  function parseText(raw) {
    const out = {};
    const text = raw.replace(/\|/g, "I");

    // cicilan ke-N dari T
    const hits = [...text.matchAll(/cicilan\s*(\d{1,2})\s*dari\s*(\d{1,2})/gi)]
      .map(m => ({ n: +m[1], t: +m[2] }));
    if (hits.length) out.tenor = Math.max(...hits.map(h => h.t));

    // nominal = angka Rp yang paling sering muncul
    const count = {};
    for (const m of text.matchAll(/Rp\.?\s*([\d.,]{4,})/gi)) {
      const v = parseInt(m[1].replace(/\D/g, ""));
      if (v >= 1000) count[v] = (count[v] || 0) + 1;
    }
    const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    if (top) out.nominal = Number(top[0]);

    // tanggal jatuh tempo pertama (mundur kalau foto mulai dari cicilan > 1)
    const d = text.match(/(\d{1,2})\s*(jan|feb|mar|apr|mei|jun|jul|agu|agt|sep|okt|nov|des)[a-z]*\.?\s*(20\d\d)/i);
    if (d) {
      const geser = hits.length ? hits[0].n - 1 : 0;
      const bulan = MON[d[2].toLowerCase()] - geser;
      const last = new Date(+d[3], bulan + 1, 0).getDate();
      const dt = new Date(+d[3], bulan, Math.min(+d[1], last));
      out.mulai = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
    }

    // nama toko = baris huruf kapital berurutan (bisa terpotong 2 baris)
    const lines = text.split("\n").map(l => l.replace(/[^A-Za-z0-9 &.\-]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
    const caps = l => {
      const huruf = l.replace(/[^A-Za-z]/g, "");
      return huruf.length >= 4 && huruf === huruf.toUpperCase() && !SKIP.test(l);
    };
    const start = lines.findIndex(caps);
    if (start >= 0) {
      const parts = [];
      for (let i = start; i < lines.length && caps(lines[i]) && parts.length < 3; i++) parts.push(lines[i]);
      out.merchant = titleCase(parts.join(" "));
    }

    // barang: "Lainnya Maju Protec +2 produk lainnya"
    const l = lines.find(x => /^lainnya\s+\S/i.test(x));
    if (l) out.produk = l.replace(/^lainnya\s+/i, "").replace(/\s*\+?\s*\d+\s*produk.*$/i, "").trim();
    const more = text.match(/\+\s*(\d+)\s*produk/i);
    if (more) out.lainnya = +more[1];

    out.asuransi = /asuransi/i.test(text);
    return out;
  }

  async function scanFoto(file) {
    const btn = document.querySelector(".pl-scan");
    const label = btn.querySelector("span");
    btn.disabled = true;
    openForm(null);
    const note = $("plScanNote");
    note.hidden = false;
    note.className = "pl-scan-note";
    note.textContent = "Menyiapkan pembaca foto...";

    try {
      await loadTesseract();
      const { data } = await Tesseract.recognize(file, "eng", {
        logger: m => {
          if (m.status === "recognizing text") {
            const p = Math.round(m.progress * 100) + "%";
            label.textContent = "Membaca foto... " + p;
            note.textContent = "Membaca foto... " + p;
          } else {
            note.textContent = "Mengunduh data bahasa (sekali saja)...";
          }
        }
      });

      const r = parseText(data.text || "");
      console.log("OCR paylater:", data.text, r);

      if (r.merchant) $("plfMerchant").value = r.merchant;
      if (r.produk) $("plfProduk").value = r.produk;
      if (r.lainnya != null) $("plfLainnya").value = r.lainnya;
      if (r.nominal) $("plfNominal").value = r.nominal.toLocaleString("id-ID");
      if (r.tenor) $("plfTenor").value = r.tenor;
      if (r.mulai) $("plfMulai").value = r.mulai;
      $("plfAsuransi").checked = !!r.asuransi;
      syncChips(); preview();

      const kebaca = ["merchant", "nominal", "tenor", "mulai"].filter(k => r[k]).length;
      if (kebaca === 4) {
        note.textContent = "Foto terbaca. Cek dulu datanya, lalu tap Simpan.";
      } else if (kebaca > 0) {
        note.className = "pl-scan-note warn";
        note.textContent = "Sebagian terbaca. Lengkapi yang kosong, lalu tap Simpan.";
      } else {
        note.className = "pl-scan-note warn";
        note.textContent = "Foto belum bisa dibaca. Coba screenshot yang lebih jelas atau isi manual.";
      }
    } catch (err) {
      console.error("Scan paylater gagal:", err);
      note.className = "pl-scan-note warn";
      note.textContent = "Gagal membaca foto. Cek koneksi, atau isi manual.";
    } finally {
      btn.disabled = false;
      label.textContent = "Scan dari foto tagihan";
    }
  }

  // ---------- events ----------
  function onClick(e) {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const id = el.closest(".pl-card")?.dataset.id;
    switch (el.dataset.act) {
      case "add": openForm(null); break;
      case "scan": $("plScanInput").click(); break;
      case "cancel": closeForm(); break;
      case "save": save(); break;
      case "tenor": $("plfTenor").value = el.dataset.v; syncChips(); preview(); break;
      case "edit": openForm(id); break;
      case "del": remove(id); break;
      case "toggle": open.has(id) ? open.delete(id) : open.add(id); render(); break;
      case "pay": pay(id); break;
    }
  }

  function onChange(e) {
    const cardEl = e.target.closest(".pl-card");
    if (!cardEl) return;
    const p = plans.find(x => x.id === cardEl.dataset.id);
    if (!p) return;
    const { n, paid } = info(p);
    const sel = picked.get(p.id) || new Set();
    picked.set(p.id, sel);

    if (e.target.matches("[data-n]")) {
      const k = Number(e.target.dataset.n);
      // cicilan harus berurutan
      for (let j = 1; j <= n; j++) {
        if (paid[j]) continue;
        if (e.target.checked && j <= k) sel.add(j);
        if (!e.target.checked && j >= k) sel.delete(j);
      }
    } else if (e.target.matches("[data-all]")) {
      sel.clear();
      if (e.target.checked) for (let j = 1; j <= n; j++) if (!paid[j]) sel.add(j);
    } else return;

    armed = null;
    render();
  }

  function start() {
    const panel = $("paylaterPanel");
    if (!panel) return;
    panel.addEventListener("click", onClick);
    panel.addEventListener("change", onChange);

    $("plfNominal").addEventListener("input", e => {
      const v = e.target.value.replace(/\D/g, "");
      e.target.value = v ? Number(v).toLocaleString("id-ID") : "";
      preview();
    });
    $("plfTenor").addEventListener("input", () => { syncChips(); preview(); });
    $("plfMulai").addEventListener("input", preview);
    $("plScanInput").addEventListener("change", e => {
      const f = e.target.files[0];
      e.target.value = "";
      if (f) scanFoto(f);
    });

    render();
    if (!window.fb || !window.db) return;

    fb.onSnapshot(
      col(),
      snap => {
        plans = snap.docs.map(d => ({ id: d.id, ...d.data(), paid: d.data().paid || {} }));
        picked.forEach((set, id) => {
          const p = plans.find(x => x.id === id);
          if (!p) return picked.delete(id);
          set.forEach(k => { if (p.paid[k]) set.delete(k); });
        });
        render();
      },
      err => {
        console.warn("Paylater listener:", err);
        showToast("Paylater: cek Firestore Rules", "error");
      }
    );
  }

  window.addEventListener("load", start);
})();


// ==========================
// SCAN NOTA -> LIST BELANJA
// ==========================
function parseNota(text) {
  const stop = /sub\s*-?total|total|jumlah bayar/i;
  const skip = /\bbrs\b|\bqty\s*=|tunai|cash|kembali|ppn|pajak|diskon|disc|hemat|debit|kredit|qris|npwp|telp|jl\.|kasir|tanggal|member/i;
  const harga = /(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{3,7})(?:[.,]00)?$/i;
  const items = [];
  let namaSebelum = "";

  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    if (stop.test(line) && items.length) break;
    if (skip.test(line) || stop.test(line)) { namaSebelum = ""; continue; }

    const m = line.match(harga);
    const nama = (m ? line.slice(0, m.index) : line)
      .replace(/\b\d+\s*(x|pcs|pc|@)(?![a-z])/gi, " ")   // jumlah
      .replace(/(rp\.?\s*)?\b\d{1,3}([.,]\d{3})+\b/gi, " ") // harga satuan
      .replace(/(\s+(\d{1,6}|x|@|rp\.?))+\s*$/i, "")
      .replace(/[^A-Za-z0-9 .\-\/%]/g, " ")
      .replace(/\s+/g, " ").trim();
    const adaNama = nama.replace(/[^A-Za-z]/g, "").length >= 3;

    if (!m) { namaSebelum = adaNama ? nama : ""; continue; }
    const nilai = parseInt(m[1].replace(/\D/g, ""), 10);
    const dipakai = adaNama ? nama : namaSebelum;
    if (dipakai && nilai >= 500) items.push({ nama: dipakai, harga: nilai });
    namaSebelum = "";
  }
  return items;
}

async function scanNota(input) {
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  const btn = document.getElementById("notaBtn");
  const status = document.getElementById("notaStatus");
  btn.disabled = true;
  status.textContent = "Menyiapkan pembaca nota...";

  try {
    if (!window.Tesseract) {
      await new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
        s.onload = res;
        s.onerror = rej;
        document.head.appendChild(s);
      });
    }
    const { data } = await Tesseract.recognize(file, "eng", {
      logger: m => {
        if (m.status === "recognizing text")
          status.textContent = "Membaca nota... " + Math.round(m.progress * 100) + "%";
      }
    });
    const items = parseNota(data.text || "");
    for (const item of items) {
      await fb.addDoc(fb.collection(db, "cart"), {
        ...item, checked: true, createdAt: new Date().toISOString()
      });
    }
    status.textContent = items.length
      ? items.length + " barang masuk list. Cek nama dan harganya, lalu tap Masukkan ke Laporan."
      : "Barang belum terbaca. Foto lebih dekat dan terang, atau tambah manual.";
  } catch (err) {
    console.error("Scan nota gagal:", err);
    status.textContent = "Gagal scan nota. Cek koneksi, lalu coba lagi.";
  } finally {
    btn.disabled = false;
  }
}
window.scanNota = scanNota;


// ==========================
// TOTAL HARIAN
// ==========================
function renderTotalHari() {
  const el = document.getElementById("lapHari");
  if (!el) return;
  const total = tipe => "Rp " + data
    .filter(i => !isTabungan(i) && i.tipe === tipe && cleanDate(i.tanggal) === currentDate)
    .reduce((t, i) => t + Number(i.jumlah || 0), 0)
    .toLocaleString("id-ID");
  el.innerHTML =
    `<div class="in"><small>Masuk</small><b>${total("masuk")}</b></div>` +
    `<div class="out"><small>Keluar</small><b>${total("keluar")}</b></div>`;
}

const renderAsli = render;
render = function (...args) {
  renderAsli.apply(this, args);
  renderTotalHari();
};


// ==========================
// SCAN BUKTI PEMBAYARAN -> FORM LAPORAN
// ==========================
function parseBukti(text) {
  const lines = text.split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const uang = l => {
    const m = l.match(/(?:rp|idr)\s*\.?\s*(\d[\d.,]*)/i);
    return m ? parseInt(m[1].replace(/[.,]\d{2}$/, "").replace(/\D/g, ""), 10) : 0;
  };
  const out = {};

  // nominal: utamakan baris Total, lalu Nominal/Jumlah, lalu angka Rp pertama
  for (const label of [/total/i, /nominal|jumlah/i]) {
    const i = lines.findIndex((l, n) => label.test(l) && (uang(l) || uang(lines[n + 1] || "")));
    if (i >= 0) { out.jumlah = uang(lines[i]) || uang(lines[i + 1]); break; }
  }
  if (!out.jumlah) {
    out.jumlah = uang(lines.find(l => uang(l) && !/saldo|admin|biaya/i.test(l)) || "");
  }

  const semua = lines.join(" ");
  const bulan = ["jan","feb","mar","apr","mei","jun","jul","agu","sep","okt","nov","des"];
  const pad = n => String(n).padStart(2, "0");
  let d;
  if ((d = semua.match(/(\d{1,2})\s+(jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)[a-z]*\.?\s+(20\d\d)/i)))
    out.tanggal = `${d[3]}-${pad(bulan.indexOf(d[2].toLowerCase()) + 1)}-${pad(d[1])}`;
  else if ((d = semua.match(/\b(\d{2})[\/-](\d{2})[\/-](20\d\d)\b/)))
    out.tanggal = `${d[3]}-${d[2]}-${d[1]}`;

  out.tipe = /menerima|diterima|uang masuk|dana masuk|transfer masuk/i.test(semua) ? "masuk" : "keluar";

  // keterangan: catatan > nama tujuan > jenis transaksi
  const ambil = label => {
    const i = lines.findIndex(l => label.test(l));
    if (i < 0) return "";
    let isi = lines[i].replace(label, "").replace(/^[\s:\-]+/, "");
    if (!isi) isi = lines[i + 1] || "";
    return /[a-z]{3}/i.test(isi) && !uang(isi) ? isi.slice(0, 60) : "";
  };
  const catatan = ambil(/^(catatan|berita|keterangan|pesan)\b/i);
  const nama = ambil(/^(nama penerima|penerima|nama merchant|merchant|kepada|tujuan|kirim uang ke|transfer ke|bayar ke|pembayaran ke|ke)\b/i)
    || (semua.match(/(?:kirim uang|transfer|bayar|pembayaran)[^\n]{0,30}?\b(?:ke|kepada|di)\s+([A-Z][A-Za-z .&']{2,30})/) || [])[1] || "";
  const jenis = (semua.match(/kirim uang|top ?up|qris|transfer|pembayaran|pembelian|tarik tunai|terima uang/i) || [])[0] || "";
  out.ket = catatan || [jenis, nama.trim()].filter(Boolean).join(" - ");
  return out;
}

async function scanBukti(input) {
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  const btn = document.getElementById("buktiBtn");
  const status = document.getElementById("buktiStatus");
  btn.disabled = true;
  status.hidden = false;
  status.textContent = "Membaca bukti...";

  try {
    if (!window.Tesseract) {
      await new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
        s.onload = res;
        s.onerror = rej;
        document.head.appendChild(s);
      });
    }
    const { data: hasil } = await Tesseract.recognize(file, "eng");
    const r = parseBukti(hasil.text || "");

    if (!r.jumlah) {
      status.textContent = "Nominal belum terbaca. Coba screenshot yang lebih jelas, atau isi manual.";
      return;
    }
    document.getElementById("jumlah").value = r.jumlah.toLocaleString("id-ID");
    if (r.ket) document.getElementById("ket").value = r.ket;
    if (r.tanggal) { tanggalInput.value = r.tanggal; tanggalInput.dataset.manual = "1"; }
    const tipe = document.getElementById("tipe");
    tipe.value = r.tipe;
    tipe.dispatchEvent(new Event("change"));
    status.textContent = r.tipe === "masuk" ? "Sudah terisi. Cek dulu, pilih pemilik, lalu tap Tambah." : "Sudah terisi. Cek dulu, lalu tap Tambah.";
  } catch (err) {
    console.error("Scan bukti gagal:", err);
    status.textContent = "Gagal scan. Cek koneksi, lalu coba lagi.";
  } finally {
    btn.disabled = false;
  }
}
window.scanBukti = scanBukti;


// ==========================
// PENGELUARAN TANPA PEMILIK
// ==========================
function syncPemilik() {
  const keluar = tipeSelect.value === "keluar";
  ownerSelect.disabled = keluar;
  if (keluar) ownerSelect.value = "";
  ownerSelect.options[0].textContent = keluar ? "Tanpa pemilik" : "Pilih Pemilik";
  ownerSelect.style.opacity = keluar ? "0.45" : "";
}
tipeSelect.addEventListener("change", syncPemilik);
form.addEventListener("reset", () => setTimeout(syncPemilik));
syncPemilik();


// ==========================
// KALKULATOR: GESER & UKURAN
// ==========================
(() => {
  const box = document.getElementById("financeCalcBox");
  const header = box?.querySelector(".finance-calc-header");
  if (!box || !header) return;

  const batas = (v, min, max) => Math.max(min, Math.min(v, max));
  let atur = { w: 270, h: 42, x: null, y: null };
  try { Object.assign(atur, JSON.parse(localStorage.getItem("kalkulatorAtur2") || "{}")); } catch {}
  const simpan = () => {
    try { localStorage.setItem("kalkulatorAtur2", JSON.stringify(atur)); } catch {}
  };

  function pasang() {
    box.style.setProperty("--lebar", Math.min(atur.w, innerWidth - 16) + "px");
    box.style.setProperty("--baris", atur.h + "px");
    if (!box.offsetWidth) return; // masih tertutup
    const x = atur.x ?? innerWidth - box.offsetWidth - 12;
    const y = atur.y ?? innerHeight - box.offsetHeight - 90;
    box.style.left = batas(x, 8, Math.max(8, innerWidth - box.offsetWidth - 8)) + "px";
    box.style.top = batas(y, 8, Math.max(8, innerHeight - box.offsetHeight - 8)) + "px";
    box.style.right = box.style.bottom = "auto";
  }

  // satu pointer = satu gerakan; jalan untuk jari maupun mouse
  function tarik(el, gerak, boleh) {
    let awal = null;
    el.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (boleh && !boleh(e)) return;
      awal = { id: e.pointerId, px: e.clientX, py: e.clientY,
        x: box.offsetLeft, y: box.offsetTop, w: box.offsetWidth, h: atur.h };
      try { el.setPointerCapture(e.pointerId); } catch {}
    });
    el.addEventListener("pointermove", e => {
      if (!awal || e.pointerId !== awal.id) return;
      gerak(e.clientX - awal.px, e.clientY - awal.py, awal);
      pasang();
    });
    const selesai = e => {
      if (!awal || e.pointerId !== awal.id) return;
      awal = null;
      simpan();
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => el.addEventListener(n, selesai));
  }

  // geser: tahan di judul / tombol ✥ (tombol — dan ✕ tetap bisa dipencet biasa)
  tarik(header, (dx, dy, a) => { atur.x = a.x + dx; atur.y = a.y + dy; },
    e => { const b = e.target.closest("button"); return !b || b.classList.contains("fc-geser"); });

  // tepi kiri: lebar (tepi kanan tetap di tempat)
  tarik(box.querySelector(".fc-kiri"), (dx, dy, a) => {
    atur.w = batas(a.w - dx, 220, Math.min(380, a.x + a.w - 8));
    atur.x = a.x + a.w - atur.w;
    atur.y = a.y;
  });
  // tepi bawah: tinggi tombol
  tarik(box.querySelector(".fc-bawah"), (dx, dy, a) => {
    atur.h = batas(a.h + dy / 4, 30, 64);
    atur.x = a.x;
    atur.y = a.y;
  });

  // supaya geser kalkulator tidak ikut pindah halaman
  ["touchstart", "touchmove", "touchend"].forEach(n =>
    box.addEventListener(n, e => e.stopPropagation(), { passive: true }));
  new MutationObserver(pasang).observe(box, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", pasang);
})();

// ==========================
// KALKULATOR: BETULKAN ANGKA DI TENGAH
// ==========================
(() => {
  const layar = document.getElementById("financeCalcDisplay");
  if (!layar) return;
  const ketik = document.createElement("div");
  ketik.id = "calcKetik";
  ketik.className = "finance-calc-display";
  layar.after(ketik);
  layar.hidden = true;

  let kursor = null; // null = di ujung, angka = sesudah karakter ke-n

  function gambar() {
    let n = 0;
    ketik.innerHTML = "";
    for (const c of layar.value) {
      const span = document.createElement("span");
      span.textContent = c;
      if (c !== ".") {
        const i = ++n;
        if (i === kursor) span.className = "pilih";
        span.onclick = e => { e.stopPropagation(); kursor = i; gambar(); };
      }
      ketik.appendChild(span);
    }
    if (kursor === null) ketik.scrollLeft = ketik.scrollWidth;
  }
  ketik.onclick = () => { kursor = null; gambar(); };

  const updateAsli = calcUpdate;
  calcUpdate = () => { kursor = null; updateAsli(); gambar(); };

  const rapikan = e => e
    .replace(/[+\-*/]+(?=[+\-*/])/g, "")
    .replace(/^[+*/]/, "")
    .replace(/(^|[+\-*/])0+(?=\d)/g, "$1");

  function ubah(baru, k) {
    calcExpr = rapikan(baru);
    calcUpdate();
    kursor = k;
    gambar();
  }

  const inputAsli = window.financeCalcInput;
  const hapusAsli = window.financeCalcBackspace;
  window.financeCalcBackspace = () => {
    if (kursor === null) return hapusAsli();
    if (kursor > 0) ubah(calcExpr.slice(0, kursor - 1) + calcExpr.slice(kursor), kursor - 1);
  };
  window.financeCalcInput = v => {
    if (kursor === null || !/^\d$/.test(v)) return inputAsli(v);
    ubah(calcExpr.slice(0, kursor) + v + calcExpr.slice(kursor), kursor + 1);
  };
  gambar();
})();


// ==========================
// PINGUIN BISA DIGESER
// ==========================
(() => {
  const box = document.querySelector(".container-penguin");
  if (!box) return;
  const link = box.querySelector("a");
  const KEY = "penguinPos";
  const batas = (v, min, max) => Math.max(min, Math.min(v, max));

  function taruh(x, y) {
    const w = box.offsetWidth || 90, h = box.offsetHeight || 90;
    x = batas(x, 6, Math.max(6, innerWidth - w - 6));
    y = batas(y, 6, Math.max(6, innerHeight - h - 6));
    box.style.left = x + "px";
    box.style.top = y + "px";
    box.style.right = box.style.bottom = "auto";
    return { x, y };
  }
  const simpan = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ x: box.offsetLeft, y: box.offsetTop })); } catch {}
  };

  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (p) taruh(p.x, p.y);
  } catch {}

  if (link) {
    link.draggable = false;
    link.addEventListener("click", e => { if (digeser) { e.preventDefault(); digeser = false; } });
  }

  let awal = null, digeser = false;

  box.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    awal = { id: e.pointerId, px: e.clientX, py: e.clientY, x: box.offsetLeft, y: box.offsetTop };
    digeser = false;
  });

  box.addEventListener("pointermove", e => {
    if (!awal || e.pointerId !== awal.id) return;
    const dx = e.clientX - awal.px, dy = e.clientY - awal.py;
    if (!digeser && Math.hypot(dx, dy) < 6) return;   // masih dianggap tap biasa
    if (!digeser) {
      digeser = true;
      box.classList.remove("snap");
      box.classList.add("seret");
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    taruh(awal.x + dx, awal.y + dy);
  });

  const lepas = e => {
    if (!awal || e.pointerId !== awal.id) return;
    awal = null;
    box.classList.remove("seret");
    if (!digeser) return;
    // menempel ke sisi layar terdekat
    const w = box.offsetWidth;
    const kiri = box.offsetLeft + w / 2 < innerWidth / 2;
    box.classList.add("snap");
    box.style.left = (kiri ? 8 : innerWidth - w - 8) + "px";
    setTimeout(() => { box.classList.remove("snap"); simpan(); }, 300);
    setTimeout(() => { digeser = false; }, 50);
  };
  ["pointerup", "pointercancel"].forEach(n => box.addEventListener(n, lepas));

  addEventListener("resize", () => { if (box.style.left) taruh(box.offsetLeft, box.offsetTop); });
})();

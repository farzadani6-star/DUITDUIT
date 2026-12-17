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

  finalTanggal = new Date(

    year,

    month - 1,

    day,

    now.getHours(),

    now.getMinutes(),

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

  if (!editId) await addData(item);
  else {
    await updateData(editId, item);
    editId = null;
  }

  form.reset();
  kategoriSelect.style.display = "none";
});

// ==========================
// EDIT
// ==========================
function editData(id) {
  const item = data.find(d => d.id === id);
  if (!item) return;

  ketInput.value = item.ket;
  jumlahInput.value = formatRupiah(item.jumlah);
  tipeSelect.value = item.tipe;

  if (item.tipe === "keluar") {
    kategoriSelect.style.display = "block";
    kategoriSelect.value = item.kategori;
  }

  ownerSelect.value = item.owner || "";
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

    // jam
    const jam =
      new Date(item.tanggal)
      .toLocaleTimeString(
        "id-ID",
        {
          hour:"2-digit",
          minute:"2-digit"
        }
      );

    tbody.innerHTML += `

      <tr>

        <td>
          ${no++}
        </td>

        <td>

          <div>
            ${item.ket}
          </div>

          <small
            style="
              opacity:.6;
              font-size:11px;
            "
          >
            ${jam}
          </small>

        </td>

<td class="${item.tipe}">
  ${isTabungan(item) ? "ambil tabungan" : item.tipe}
</td>

<td>
  ${item.owner || "-"}
</td>

<td>
  ${item.kategori}
</td>

        <td>
          ${formatRupiah(item.jumlah)}
        </td>

        <td>

          <button
            onclick="editData('${item.id}')"
          >
            ✏️
          </button>

          <button
            onclick="deleteData('${item.id}')"
          >
            🗑️
          </button>

        </td>

      </tr>

    `;

  });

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

    // tambah coin firestore
fb.setDoc(

  penguinRef,

  {

    coin:
      penguinCoin +0

  },

  {
    merge:true
  }

);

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
  const namaBulan = [

    "Jan","Feb","Mar","Apr",

    "Mei","Jun","Jul","Agu",

    "Sep","Okt","Nov","Des"

  ];

  bulanChart.data.labels =

    Object.keys(bulanMap)
    .map(i => namaBulan[i]);

  bulanChart.data.datasets[0].data =

    Object.values(bulanMap);

  bulanChart.update();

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
async function saveCartToFinance() {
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
  }, 2000);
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

if (tanggalInput) {
  tanggalInput.value = new Date().toISOString().split("T")[0];
}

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
async function nabungGoal(id) {
  const value = parseInt(prompt("Masukkan jumlah nabung:"));

  if (!value || value <= 0) return;

  if (value > saldoGlobal) {
    showToast("Duitt mana duitt!");
    return;
  }

  const goal = goals.find(g => g.id === id);
  if (!goal) return;

  try {
    // update progress goal
    await fb.updateDoc(fb.doc(db, "goals", id), {
      terkumpul: (goal.terkumpul || 0) + value
    });

    // masuk ke transaksi (SALDO otomatis dari sini)
    await fb.addDoc(fb.collection(db, "transaksi"), {
      ket: "Nabung - " + goal.nama,
      tipe: "keluar",
      kategori: "tabungan",
      jumlah: value,
      tanggal: new Date().toISOString()
    });

  } catch (err) {
    console.error(err);
    showToast("Gagal nabung");
  }
}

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

  el.innerHTML = "";

  if (goals.length === 0) {
    el.innerHTML = "<p style='color:#888'>Belum ada goals 💭</p>";
    return;
  }

  goals.forEach(g => {
    const target = Number(g.target || 0);
    const terkumpul = Number(g.terkumpul || 0);

    const percent = target > 0
      ? Math.min((terkumpul / target) * 100, 100)
      : 0;

    el.innerHTML += `
      <div class="goal-card">
        <h4>${g.nama}</h4>

        <p>
          ${formatRupiah(terkumpul)} / ${formatRupiah(target)}
        </p>

        <div class="goal-progress">
          <div class="goal-fill" style="width:${percent}%"></div>
        </div>

        <small style="color:#aaa">${percent.toFixed(0)}% tercapai</small>

        <button onclick="nabungGoal('${g.id}')">💰 Nabung</button>
        <button onclick="hapusGoal('${g.id}')">❌ Hapus</button>
      </div>
    `;
  });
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
        data: allKeys.map(i => sulalaMap[i] || 0)
      },
      {
        label: "Pemasukan Surere",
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
        data: paged.map(t => sulalaMap[t] || 0)
      },
      {
        label: "Pemasukan Surere",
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
   HEALTHY ROUTINE + SUCCESS CALENDAR
   Firebase Firestore + localStorage backup
   Collection: healthy_routine
============================================ */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const STORAGE_KEY = "healthyRoutine_v1";
  const COLLECTION = "healthy_routine";

  let todayKey = "";
  let todayData = { checked: {}, finished: false };
  let history = {};
  let calendarDate = new Date();
  let busy = false;
  let initialized = false;

  // ==========================================
  // JADWAL RUTINITAS
  // ==========================================

  const workdaySchedule = [
    {
      group: "🌤️ Rutinitas Pagi",
      tasks: [
        ["06.00–06.05", "Bangun tidur dan merapikan tempat tidur"],
        ["06.05–06.10", "Minum air putih sesuai kebutuhan"],
        ["06.10–06.20", "Peregangan ringan"],
        ["06.20–06.40", "Mandi dan perawatan diri"],
        ["06.40–06.50", "Sarapan bergizi"],
        ["06.50–07.00", "Bersiap berangkat kerja"]
      ]
    },
    {
      group: "💼 Saat Bekerja",
      tasks: [
        ["09.30", "Istirahat sejenak dan bergerak ringan"],
        ["12.00–12.30", "Makan siang dengan tenang"],
        ["15.00", "Istirahat dan camilan jika lapar"],
        ["Sepanjang hari", "Minum air secara teratur sesuai kebutuhan"]
      ]
    },
    {
      group: "🌷 Sore dan Malam",
      tasks: [
        ["17.00–18.00", "Perjalanan pulang dan beristirahat"],
        ["18.00–18.30", "Makan malam bergizi"],
        ["18.30–19.00", "Latihan ringan sesuai jadwal hari ini"],
        ["19.00–20.30", "Waktu santai dan kegiatan pribadi"],
        ["20.30–20.45", "Perawatan diri dan menyikat gigi"],
        ["20.45–21.15", "Relaksasi dan persiapan tidur"],
        ["21.15–21.30", "Mulai tidur agar tubuh cukup istirahat"]
      ]
    }
  ];

  const sundaySchedule = [
    {
      group: "☀️ Minggu yang Santai",
      tasks: [
        ["07.00–07.15", "Bangun santai dan minum air"],
        ["07.15–07.25", "Peregangan ringan"],
        ["07.30–08.00", "Sarapan bergizi"],
        ["08.00–08.30", "Jalan santai sesuai kemampuan"],
        ["09.00–11.30", "Waktu bebas dan kegiatan pribadi"]
      ]
    },
    {
      group: "🌸 Isi Energi Kembali",
      tasks: [
        ["12.00–13.00", "Makan siang dan istirahat"],
        ["13.00–15.00", "Waktu santai atau tidur siang"],
        ["15.30–16.00", "Peregangan atau aktivitas menyenangkan"],
        ["18.00–18.30", "Makan malam"],
        ["20.30–20.45", "Perawatan diri dan menyikat gigi"],
        ["21.00–21.30", "Relaksasi dan persiapan tidur"]
      ]
    }
  ];

  // ==========================================
  // TANGGAL DAN JADWAL
  // ==========================================

  function dateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function scheduleFor(date = new Date()) {
    const sunday = date.getDay() === 0;

    // Salin jadwal agar perubahan tidak mengubah jadwal asli.
    const groups = JSON.parse(JSON.stringify(
      sunday ? sundaySchedule : workdaySchedule
    ));

    if (!sunday) {
      const exercise = groups[2].tasks.find(
        task => task[1].startsWith("Latihan ringan")
      );

      if (exercise) {
        if ([1, 3, 5].includes(date.getDay())) {
          exercise[1] = "Latihan kekuatan ringan 20–30 menit";
          exercise[2] =
            "Contoh: squat ke kursi, glute bridge, wall push-up dan bird-dog. Sesuaikan kemampuan.";
        } else {
          exercise[1] = "Jalan ringan atau peregangan 10–20 menit";
          exercise[2] =
            "Hari pemulihan, tidak perlu memaksakan latihan.";
        }
      }
    }

    return { sunday, groups };
  }

  function taskCount(date = new Date()) {
    return scheduleFor(date).groups.reduce(
      (total, group) => total + group.tasks.length,
      0
    );
  }

  function countChecked(data, date) {
    let index = 0;
    let count = 0;

    scheduleFor(date).groups.forEach(group => {
      group.tasks.forEach(() => {
        if (data?.checked?.[`healthy-task-${index}`]) {
          count++;
        }
        index++;
      });
    });

    return count;
  }

  function isSuccess(data, date) {
    return data?.finished === true &&
      countChecked(data, date) === taskCount(date) &&
      taskCount(date) > 0;
  }

  function formatToday() {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(new Date());
  }

  // ==========================================
  // LOCAL BACKUP
  // ==========================================

  function readLocal() {
    try {
      return JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
      );
    } catch (error) {
      console.warn("Gagal membaca backup lokal:", error);
      return {};
    }
  }

  function saveLocal(key, data) {
    try {
      const all = readLocal();
      all[key] = data;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (error) {
      console.warn("Gagal menyimpan backup lokal:", error);
    }
  }

  // ==========================================
  // FIREBASE
  // ==========================================

  function firebaseReady() {
    return !!(
      window.db &&
      window.fb &&
      window.fb.doc &&
      window.fb.setDoc &&
      window.fb.getDocs &&
      window.fb.collection
    );
  }

  async function getFirestoreHistory() {
    if (!firebaseReady()) {
      throw new Error("Firebase belum siap.");
    }

    const snapshot = await window.fb.getDocs(
      window.fb.collection(window.db, COLLECTION)
    );

    const result = {};

    snapshot.forEach(item => {
      result[item.id] = item.data();
    });

    return result;
  }

  async function saveFirestoreDay(key, data) {
    if (!firebaseReady()) {
      throw new Error("Firebase belum siap.");
    }

    const record = {
      date: key,
      checked: data.checked || {},
      finished: !!data.finished,
      updatedAt: new Date().toISOString()
    };

    await window.fb.setDoc(
      window.fb.doc(window.db, COLLECTION, key),
      record,
      { merge: true }
    );

    history[key] = record;
  }

  async function loadToday() {
    todayKey = dateKey();

    const local = readLocal();
    const localData = local[todayKey] || {
      checked: {},
      finished: false
    };

    history = await getFirestoreHistory();

    // Jika data tanggal ini belum ada di Firestore,
    // gunakan backup lokal lalu migrasikan ke Firestore.
    if (!history[todayKey]) {
      todayData = {
        checked: localData.checked || {},
        finished: !!localData.finished
      };

      await saveFirestoreDay(todayKey, todayData);
    } else {
      const cloudData = history[todayKey];

      todayData = {
        checked: cloudData.checked || {},
        finished: !!cloudData.finished
      };

      saveLocal(todayKey, todayData);
    }
  }

  // ==========================================
  // RENDER CHECKLIST
  // ==========================================

  function renderSchedule() {
    const list = $("healthyScheduleList");
    if (!list) return;

    const { sunday, groups } = scheduleFor(new Date());

    $("healthyDate").textContent = formatToday();

    $("healthyDayBadge").textContent = sunday
      ? "🌼 Hari Minggu • Libur"
      : "🌷 Senin–Sabtu • Hari Kerja";

    $("healthyScheduleTitle").textContent = sunday
      ? "Rutinitas Hari Libur"
      : "Rutinitas Hari Kerja";

    let html = "";
    let index = 0;

    groups.forEach(group => {
      html += `
        <div class="healthy-task-group">
          <h3>${group.group}</h3>
        </div>
      `;

      group.tasks.forEach(task => {
        const id = `healthy-task-${index}`;
        const checked = !!todayData.checked[id];

        html += `
          <label class="healthy-task" for="${id}">
            <input
              type="checkbox"
              id="${id}"
              data-healthy-task="${id}"
              ${checked ? "checked" : ""}
              ${todayData.finished ? "disabled" : ""}
            >

            <span class="healthy-task-copy">
              <span class="healthy-task-time">${task[0]}</span>
              <span class="healthy-task-name">${task[1]}</span>
              ${task[2]
                ? `<span class="healthy-task-note">${task[2]}</span>`
                : ""}
            </span>
          </label>
        `;

        index++;
      });
    });

    list.innerHTML = html;
    updateProgress();
  }

  function updateProgress() {
    const list = $("healthyScheduleList");
    if (!list) return;

    const inputs = [
      ...list.querySelectorAll("input[data-healthy-task]")
    ];

    const checked = inputs.filter(input => input.checked).length;
    const total = inputs.length;
    const percent = total
      ? Math.round(checked / total * 100)
      : 0;

    $("healthyProgressText").textContent =
      `${checked} / ${total} kegiatan`;

    $("healthyProgressPercent").textContent = `${percent}%`;
    $("healthyProgressBar").style.width = `${percent}%`;

    $("healthyProgressMessage").textContent =
      percent === 100
        ? "Luar biasa! Semua kegiatan sudah dicentang. ♡"
        : checked === 0
          ? "Yuk, mulai hari ini dengan semangat! 🌷"
          : "Bagus! Sedikit demi sedikit, lanjutkan ya. 💗";

    const button = $("healthyFinishBtn");
    button.disabled =
      total === 0 ||
      checked !== total ||
      todayData.finished ||
      busy;

    button.innerHTML = todayData.finished
      ? "♡ Hari Ini Sudah Selesai"
      : `<svg viewBox="0 0 24 24" width="20" height="20" fill="none">
          <path d="m5 12 4 4L19 6"
            stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round"/>
        </svg> Selesaikan Hari Ini`;

    $("healthyCompleteMessage").style.display =
      todayData.finished ? "block" : "none";
  }

  async function handleCheck(event) {
    const input = event.target.closest(
      "input[data-healthy-task]"
    );

    if (!input || busy || todayData.finished) return;

    todayData.checked[input.dataset.healthyTask] = input.checked;
    saveLocal(todayKey, todayData);

    updateProgress();

    busy = true;
    updateProgress();

    try {
      await saveFirestoreDay(todayKey, todayData);
      renderCalendar();
      setCalendarStatus("Progres berhasil disimpan ke Firestore ♡");
    } catch (error) {
      console.error("Gagal menyimpan checklist:", error);
      setCalendarStatus(
        "Gagal menyimpan ke Firestore. Periksa koneksi dan Firestore Rules."
      );
    } finally {
      busy = false;
      updateProgress();
    }
  }

  async function finishToday() {
    if (busy) return;

    const inputs = [
      ...$("healthyScheduleList").querySelectorAll(
        "input[data-healthy-task]"
      )
    ];

    if (!inputs.length || !inputs.every(input => input.checked)) {
      return;
    }

    busy = true;
    todayData.finished = true;
    saveLocal(todayKey, todayData);
    updateProgress();

    try {
      await saveFirestoreDay(todayKey, todayData);
      renderSchedule();
      renderCalendar();
      setCalendarStatus("Yeay! Hari ini sukses dan sudah tersimpan ♡");
    } catch (error) {
      todayData.finished = false;
      saveLocal(todayKey, todayData);

      console.error("Gagal menyelesaikan hari:", error);
      setCalendarStatus(
        "Hari belum tersimpan ke Firestore. Periksa koneksi, lalu coba lagi."
      );
    } finally {
      busy = false;
      updateProgress();
    }
  }

  // ==========================================
  // RENDER KALENDER BULANAN
  // ==========================================

  function renderCalendar() {
    const grid = $("healthyCalendarGrid");
    if (!grid) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    $("healthyCalendarMonth").textContent =
      new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric"
      }).format(calendarDate);

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = dateKey();

    let html = "";
    let successCount = 0;

    for (let i = 0; i < firstWeekday; i++) {
      html += `
        <div class="healthy-calendar-day is-empty"
          aria-hidden="true"></div>
      `;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const key = dateKey(date);
      const success = isSuccess(history[key], date);
      const isToday = key === today;

      if (success) successCount++;

      html += `
        <div
          class="healthy-calendar-day
            ${success ? "is-success" : ""}
            ${isToday ? "is-today" : ""}"
          title="${success ? "Hari sukses!" : key}"
          aria-label="${key}${success ? ", hari sukses" : ""}"
        >
          <span>${day}</span>
          ${success
            ? '<span class="healthy-day-check">✓</span>'
            : ""}
        </div>
      `;
    }

    grid.innerHTML = html;

    $("healthyCalendarStatus").textContent =
      `${successCount} hari sukses pada bulan ini. ` +
      (successCount
        ? "Pertahankan kebiasaan baikmu! 💗"
        : "Ayo kumpulkan centang pertamamu! 🌷");
  }

  function setCalendarStatus(message) {
    const status = $("healthyCalendarStatus");
    if (status) status.textContent = message;
  }

  async function changeMonth(offset) {
    const now = new Date();
    const next = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth() + offset,
      1
    );

    // Jangan izinkan pindah ke bulan yang belum tiba.
    if (
      next.getFullYear() > now.getFullYear() ||
      (next.getFullYear() === now.getFullYear() &&
       next.getMonth() > now.getMonth())
    ) {
      return;
    }

    calendarDate = next;

    try {
      setCalendarStatus("Memuat riwayat kalender...");
      history = await getFirestoreHistory();
      renderCalendar();
    } catch (error) {
      console.error("Gagal memuat kalender:", error);
      setCalendarStatus(
        "Riwayat tidak dapat dimuat. Periksa koneksi dan Firestore Rules."
      );
    }
  }

  // ==========================================
  // INISIALISASI
  // ==========================================

  async function init() {
    if (initialized || !$("page-sehat")) return;
    initialized = true;

    if (!firebaseReady()) {
      $("healthyCalendarMonth").textContent = "Firebase belum siap";
      setCalendarStatus(
        "Firebase belum tersedia. Pastikan script Firebase selesai dimuat."
      );
      initialized = false;
      return;
    }

    $("healthyCalendarMonth").textContent = "Memuat kalender...";
    setCalendarStatus("Menghubungkan ke Firestore...");

    try {
      await loadToday();

      renderSchedule();
      renderCalendar();

      $("healthyScheduleList").addEventListener(
        "change",
        handleCheck
      );

      $("healthyFinishBtn").addEventListener(
        "click",
        finishToday
      );

      $("healthyPrevMonth").addEventListener(
        "click",
        () => changeMonth(-1)
      );

      $("healthyNextMonth").addEventListener(
        "click",
        () => changeMonth(1)
      );

      document.addEventListener("visibilitychange", async () => {
        if (document.hidden) return;

        const currentKey = dateKey();

        try {
          if (currentKey !== todayKey) {
            await loadToday();
            renderSchedule();
          } else {
            history = await getFirestoreHistory();
          }

          renderCalendar();
        } catch (error) {
          console.error("Gagal menyegarkan Healthy Routine:", error);
        }
      });

      console.log("Healthy Routine + Calendar siap.");
    } catch (error) {
      console.error("Healthy Routine gagal dimuat:", error);

      $("healthyCalendarMonth").textContent = "Gagal memuat";
      setCalendarStatus(
        "Gagal mengambil data Firestore. Pastikan Firestore aktif dan Rules mengizinkan akses."
      );

      // Izinkan mencoba lagi setelah Firebase atau koneksi pulih.
      initialized = false;
    }
  }

  function start() {
    if (firebaseReady()) {
      init();
    } else {
      window.addEventListener("firebase-ready", init, { once: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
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

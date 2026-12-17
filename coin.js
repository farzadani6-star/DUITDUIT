// Konversi pemasukan jadi koin penguin. Ubah angka ini kalau mau ganti kurs.
const RUPIAH_PER_KOIN = 10000; // 50rb = 5 koin, 100rb = 10 koin

const FS = "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

(async function start() {
  if (!window.fb || !window.db) return void setTimeout(start, 500);
  const { runTransaction } = await import(FS);
  const { db, fb } = window;
  const ref = fb.doc(db, "game", "penguin");

  fb.onSnapshot(fb.collection(db, "transaksi"), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache) return; // tunggu data lengkap dari server
    const total = snap.docs
      .map(d => d.data())
      .filter(i => i.tipe === "masuk" && !window.isTabungan?.(i))
      .reduce((n, i) => n + (Number(i.jumlah) || 0), 0);
    const layak = Math.floor(total / RUPIAH_PER_KOIN);

    // transaksi Firestore: walau dibuka di banyak HP, koin tidak dobel
    runTransaction(db, async t => {
      const d = (await t.get(ref)).data() || {};
      // sekali saja: setel saldo jadi 100 koin
      if (d.resetKoin !== "set-100") {
        t.set(ref, { coin: 100, coinPemasukan: layak, resetKoin: "set-100" }, { merge: true });
        return;
      }
      const sudah = d.coinPemasukan ?? layak; // pertama kali: mulai hitung dari sekarang
      if (d.coinPemasukan === layak) return;
      t.set(ref, { coin: (d.coin || 0) + layak - sudah, coinPemasukan: layak }, { merge: true });
    }).catch(e => console.error(e));
  });
})();

// Cloudflare Worker pengirim notif chat. JANGAN ditaruh di web/GitHub: berisi kunci rahasia.
const PUB = "BNcRIqiXIlF8LuF5naF26x8vAMp2wis-iMf83fvb9q36rO2xo4v8AWssQc_rTq5qud3LYnO9W26d1qjUDkEu8T0";
const JWK = {"kty":"EC","crv":"P-256","x":"1xEiqJciUXwu4XmdoXbrHy8AynbCKz6Ix_zd-9v2rfo","y":"rO2xo4v8AWssQc_rTq5qud3LYnO9W26d1qjUDkEu8T0","d":"K611Y1ZIbWygH-VmUq0MiM97egqm8CjM5TqoDd1yo48"};
const enc = new TextEncoder();
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const gabung = (...a) => new Uint8Array(a.flatMap(x => [...new Uint8Array(x)]));
const ecdh = { name: "ECDH", namedCurve: "P-256" };

async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}

async function kirimPush(sub, teks) {
  const ua = un64(sub.keys.p256dh), auth = un64(sub.keys.auth);
  const as = await crypto.subtle.generateKey(ecdh, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, ecdh, false, []);
  const rahasia = await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256);
  const ikm = await hkdf(auth, rahasia, gabung(enc.encode("WebPush: info\0"), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const iv = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const kunci = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const sandi = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, kunci, gabung(enc.encode(teks), [2]));
  const body = gabung(salt, [0, 0, 16, 0, 65], asPub, sandi);

  const data = [{ typ: "JWT", alg: "ES256" }, { aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: "mailto:admin@example.com" }]
    .map(o => b64(enc.encode(JSON.stringify(o)))).join(".");
  const tanda = await crypto.subtle.importKey("jwk", JWK, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const jwt = data + "." + b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, tanda, enc.encode(data)));

  return fetch(sub.endpoint, { method: "POST", body, headers: {
    Authorization: "vapid t=" + jwt + ", k=" + PUB, "Content-Encoding": "aes128gcm", TTL: "86400", Urgency: "high" } });
}

export default {
  async fetch(req) {
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type" };
    if (req.method !== "POST") return new Response("ok", { headers: cors });
    try {
      const { sub, judul, isi } = await req.json();
      if (new URL(sub.endpoint).hostname !== "fcm.googleapis.com") return new Response("ditolak", { status: 403, headers: cors });
      const r = await kirimPush(sub, JSON.stringify({ judul: String(judul).slice(0, 50), isi: String(isi).slice(0, 300) }));
      return new Response(String(r.status), { status: r.ok ? 200 : 502, headers: cors });
    } catch (e) {
      return new Response("gagal", { status: 400, headers: cors });
    }
  }
};

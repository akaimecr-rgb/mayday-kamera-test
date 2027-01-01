// Yıldız haritası: 5 sütunlu dallanan rota, duraklar, oylama. Durum `s.rota` ve `s.oylama`. Havuz veri/rota.json.
import { Rasgele } from './rasgele.js';
import { suc } from './sistemler.js';

const yaz2 = x => Math.round(x * 100) / 100;
/** s.rota = {kat: [[durak...] x5], yer: [sütun, sıra] (en son varılan), yol: [gidilen id...]}; durak = {id, ly (varınca kalan ışık yılı), hava, odul} */
export function rotaKur(O) {
  const s = O.s, V = O.V.rota.durak, L = O.sefer.ly, r = new Rasgele((s.tohum * 7 + 13) >>> 0), kar = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r.bir() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const ids = Object.keys(V).filter(k => !V[k].gec), kat = []; let once = [], say = {};
  for (let c = 0; c < L.durak.length; c++) {
    const uy = kar(ids.filter(k => !once.includes(k) && (c > 0 || V[k].kolay))).sort((a, b) => (say[a] ?? 0) - (say[b] ?? 0)), D = uy.slice(0, 3); if (c === 4 && r.sans(.5)) D[2] = 'karadelik';
    if (c === 0) D.splice(0, 3, 'mezarlik'); /* ilk durak: enkazdan yerçekimi parçası */ for (const k of D) say[k] = (say[k] ?? 0) + 1; once = D; kat.push(D.map(id => ({ id, ly: yaz2(L.durak[c] + r.ara(-L.sap, L.sap)), hava: c === 0 && V[id].hava[0] !== 'enkaz' ? V[id].hava[0] : r.sec(V[id].hava), odul: V[id].odul })));
  }
  s.rota = { kat, yer: [-1, 0], yol: [] }; s.oylama = {};
}
/** Şu an bulunulan/son ayrılınan durak; yolun başında null. */
export const buradaki = O => { const [c, i] = O.s.rota.yer; return c < 0 ? null : O.s.rota.kat[c][i]; };
/** Gidilebilecek duraklar: bir sonraki sütunda komşu sıralar. Daha önce gidilen yer başka durakla değişir. */
export function secenekler(O) {
  const R = O.s.rota, [c, i] = R.yer, K = R.kat[c + 1]; if (!K) return []; const L = K.map((_, k) => k).filter(k => c <= 0 || Math.abs(k - i) < 2);
  for (const k of L) if (R.yol.includes(K[k].id)) { const V = O.V.rota.durak, y = Object.keys(V).find(a => !R.yol.includes(a) && !K.some(x => x.id === a) && !V[a].gec); if (y) Object.assign(K[k], { id: y, hava: V[y].hava[0], odul: V[y].odul }); }
  return L;
}
/** Oylama aç. tur: 'rota' | 'gelisim' | 'kirilma'; L: seçenekler. */
export function oylamaAc(O, tur, L, sure = null) { if (O.s.oylama[tur] || !L.length) return; O.s.oylama[tur] = { L, oy: {}, t: null, sure, ac: O.s.t }; O.de('oylama', { tur }); }
export function oyVer(O, o, tur, k) {
  const Y = O.s.oylama[tur]; if (!Y || k == null || k >= Y.L.length || O.tahmin) return false; if (Y.oy[o.i] === k) return false; Y.oy[o.i] = k; Y.t = null; O.de('oy', { tur, k, ne: Y.L[k], i: o.i }); return true;
}
/** Panodan oy: her basışta sıradaki seçeneğe geçer. */
export const oyCevir = (O, o, tur) => { const Y = O.s.oylama[tur]; if (Y) oyVer(O, o, tur, Y.oy[o.i] == null ? 0 : (Y.oy[o.i] + 1) % Y.L.length); };
/** Oylar tamamlanınca (ya da süre dolunca) sonucu bir kez `bitti(tur, seçim, sıra)` ile bildirir. */
export function oylamaAdim(O, dt, bitti) {
  const s = O.s, B = O.sefer.oylama, C = s.oy.filter(o => o.yer !== 'yok' && o.bagli !== false); for (const tur of Object.keys(s.oylama)) {
    const Y = s.oylama[tur], oy = C.filter(o => Y.oy[o.i] != null), n = {}; for (const o of oy) n[Y.oy[o.i]] = (n[Y.oy[o.i]] ?? 0) + 1;
    if (Y.sure != null) Y.sure = Math.max(0, Y.sure - dt); if (oy.length) { const hepsi = oy.length >= C.length, ayni = Object.keys(n).length === 1; if (Y.t == null) Y.t = hepsi && ayni ? (C.length < 2 ? .8 : 2) : tur === 'kirilma' && !hepsi ? Math.max(B.bekle, B.kirilmaAz - (s.t - (Y.ac ?? 0))) : B.bekle; /* oda kararına geç kalan da yetişsin */ Y.t -= dt; } else if (Y.sure == null || Y.sure > 0) continue;
    if (oy.length && Y.t > 0 && !(Y.sure != null && Y.sure <= 0)) continue;
    const en = Object.keys(n).sort((a, b) => n[b] - n[a] || (+a === C[0]?.oy ? -1 : 0)), ust = en.filter(k => n[k] === n[en[0]]), kap = C.find(o => Y.oy[o.i] != null && ust.includes(String(Y.oy[o.i]))), k = oy.length ? Y.oy[kap.i] : Math.floor(O.r.bir() * Y.L.length); /* eşitlikte ilk oyuncunun (kaptan) dediği; kimse seçmezse zar */
    delete s.oylama[tur]; if (!oy.length) suc(O, 'sen', 'secmedi'); O.de('secildi', { tur, k, ne: Y.L[k], kendi: !oy.length }); bitti(tur, Y.L[k], k);
  }
}
/** Seçilen durağa yola çıkılır: etap bilgisi döner. */
export function rotaGit(O, sira) { const R = O.s.rota, c = R.yer[0] + 1, D = R.kat[c][sira]; R.hedef = [c, sira]; return D; }
export const hedefDurak = O => { const h = O.s.rota?.hedef; return h ? O.s.rota.kat[h[0]][h[1]] : null; };
/** Varıldı. */
export function rotaVar(O) { const R = O.s.rota, D = hedefDurak(O); R.yer = R.hedef; R.hedef = null; if (D) { R.yol.push(D.id); O.s.ly = D.ly; } return D; }

// Hayvanlar: kurulum, her adım, etkileşim adayları, sorunlar. Bağlantı: SOZLESME-2.md "Hayvan bağlantısı".
import { D, bul, tur, gec, atla, birak, kucaktan, ucur, de, serbest, oyuncular, yercekimsiz, it, kis, uz2, bosYer } from './ortak.js';
import * as maymun from './maymun.js';
import * as tavuk from './tavuk.js';
import * as kedi from './kedi.js';
import * as kopek from './kopek.js';
import { ozelAdim, ozelBas, ozelBit, inekYem, OZEL } from './ozel.js';
export const TURLER = ['inek', 'maymun', 'tavuk', 'kedi', 'kopek'];
const M = { maymun, tavuk, kedi, kopek }, KATI = { tavuk: .14, maymun: .22, kedi: .18, kopek: .26 };
export { D as HAYVAN_VERI, OZEL, ozelBas as hayvanOzel };

/** Sefer başında bir kez. turler: ['maymun','tavuk'] gibi; 'inek' yalnız ikili anlar için bilinir. */
export function hayvanKur(O, turler) {
  const b0 = D.baslangic, y = O.hy = { turler: [...turler], L: [], yuk: {}, bekle: {}, son: {}, aktif: null, bosluk: 0, ozel: null, ozelT: O.r.ara(...D.bela.ozelIlk), ozelBit, say: [], yum: [], gosterdi: [], gurultu: [], suru: { h: [...b0.tavuk], m: [...b0.tavuk], t: 12, tok: 0, kork: 0, kos: 0, no: 0, yem: null, yumT: O.r.ara(...D.tavuk.yumurtaAra) } };
  let k = 0; for (const t of turler) { if (!M[t]) continue; y.bekle[t] = O.r.ara(...D.bela.ilk) + k++ * 45; const n = t === 'tavuk' ? Math.round(O.r.ara(...D.tavuk.sayi)) : 1, b = b0[t];
    for (let i = 0; i < n; i++) y.L.push({ id: t + (i || ''), tur: t, no: i, p: bosYer(O, [b[0] + (i % 3) * .5, 0, b[2] + Math.floor(i / 3) * .5]), yaw: O.r.ara(-3, 3), v: [0, 0, 0], hiz: 0, hal: t === 'tavuk' ? 'suru' : 'bos', t: 0, klip: 'idle', kNo: 0, el: null, tas: null, bin: null, atla: null, asama: 0, bk: null, h: 0, sic: 0, yT: i * .03 }); }
  for (const o of O.s.oy) o.tasi = null; O.s.hayvan = y.L.map(n => acik({}, n, true)); O.s.yumurta = []; return O.s.hayvan;
}
/** Herkese giden küçük kopya: p 2 cm, yon 0,05 rad duyarlıkla ve seyrek */
function acik(q, n, hep) {
  const h = D.yayin.yuva; q.id = n.id; q.tur = n.tur; q.hal = n.hal; q.klip = n.klip; q.kNo = n.kNo;
  if (hep || typeof n.tas !== 'number') { if (hep || Math.abs(q.p[0] - n.p[0]) + Math.abs(q.p[1] - n.p[1]) + Math.abs(q.p[2] - n.p[2]) > .025) q.p = n.p.map(x => Math.round(x / h) * h); const f = Math.atan2(Math.sin(n.yaw), Math.cos(n.yaw)); if (hep || Math.abs(Math.atan2(Math.sin(f - q.yon), Math.cos(f - q.yon))) > .07) q.yon = Math.round(f * 20) / 20; }
  q.tas = n.tas; q.bin = n.bin ?? null; q.bk = n.bk ?? null; q.el = n.el ? (q.el?.id === n.el.id ? q.el : { ...n.el }) : null; q.h = Math.round(n.h * 50) / 50; q.sic = Math.round(n.sic / 5) * 5; q.k = n.hal === 'dugme_git' || n.hal === 'bas' ? n.k : n.hal === 'yat' || n.hal === 'yat_git' ? n.sicak : null; return q;
}
function yayinla(O, dt) {
  const L = O.s.hayvan; O.hy.L.forEach((n, i) => { const q = L[i]; n.yT -= dt; if (n.yT <= 0 || q.kNo !== n.kNo || q.tas !== n.tas || q.bin !== n.bin || (q.el?.id ?? null) !== (n.el?.id ?? null)) { n.yT = n.tur === 'tavuk' ? D.yayin.tavuk : D.yayin.diger; acik(q, n); } });
  const Y = O.hy.yum, S = O.s.yumurta; if (S.length !== Y.length || S.some((s, i) => s.id !== Y[i].id || s.k !== Y[i].k)) O.s.yumurta = Y.map(y => ({ id: y.id, p: y.p.map(x => Math.round(x * 50) / 50), k: y.k }));
}

/** Dışarı süzüldü (cik) ya da gemiye döndü: içerideki kaydı bekler, dışarıdaki hareketi eva modülü yürütür. */
export function hayvanDisi(O, id, cik, p) { const n = O.hy && bul(O, id); if (!n || !!n.disarida === cik) return false; if (cik) { if (n.tas) kucaktan(O, n); if (n.el) birak(O, n, [0, .3, 0]); n.disarida = true; n.bin = n.tas = n.atla = null; n.p = [0, -50, 0]; gec(n, 'dis', 'float'); } else { n.disarida = false; n.p = bosYer(O, p); n.v = [0, .4, 0]; gec(n, yercekimsiz(O) ? 'uc' : 'ucus', 'float'); } return true; }
/** Bölümle birlikte giden ya da uzayda kalan hayvanlar listeden düşer. f(yer, hayvan) doğruysa. */
export function hayvanAtildi(O, f) { const y = O.hy; if (!y) return; const L = y.L.filter(n => n.tas == null && f(n.p, n)); for (const n of L) { if (n.el) n.el = null; const i = y.L.indexOf(n); y.L.splice(i, 1); O.s.hayvan.splice(i, 1); O.s.kayip?.push(n.id); } if (L.length) { y.aktif = y.ozel = null; y.turler = y.turler.filter(t => t === 'inek' ? !O.s.inek.yok : y.L.some(n => n.tur === t)); for (const t in y.bekle) if (!y.turler.includes(t)) delete y.bekle[t]; } }
export function hayvanAdim(O, dt) {
  const y = O.hy, s = O.s; if (!y || O.tahmin || !y.L.length) return; const uc = yercekimsiz(O);
  for (const i in y.yuk) y.yuk[i] *= Math.exp(-dt / D.bela.yukSon); sesler(O);
  if (uc !== !!y.uc) { y.uc = uc; if (uc) yercekimiGitti(O); else for (const n of y.L) if (n.hal === 'uc') { n.v = [n.v[0] * .4, 0, n.v[2] * .4]; gec(n, 'ucus', n.tur === 'tavuk' ? 'flap' : 'panic'); } }
  if (!uc && !['istasyon', 'kalkis', 'uyku', 'varis'].includes(s.evre)) { yonet(O, dt); ozelAdim(O, dt); } if (!uc) { if (y.turler.includes('tavuk') && y.turler.includes('inek')) inekYem(O, dt); }
  if (y.turler.includes('tavuk')) { const h = y.suru.h; tavuk.suruAdim(O, dt); if (h !== y.suru.h) y.suru.no++; tavuk.ayir(O, dt); tavuk.yumurtaAdim(O, dt); }
  for (const n of y.L) {
    n.t += dt; n.hiz = 0; if (n.disarida) continue; if (n.tas) { tasinan(O, n, dt); continue; }
    if (n.atla) { const a = n.atla; a.t += dt; n.t -= dt; const k = Math.min(1, a.t / a.T); for (let i = 0; i < 3; i++) n.p[i] = a.a[i] + (a.b[i] - a.a[i]) * k; n.p[1] += Math.sin(k * Math.PI) * a.y; if (k >= 1) n.atla = null; continue; }
    if (n.bin) { const b = n.bin === 'inek' ? s.inek : bul(O, n.bin); if (b) { n.p = [b.p[0] - Math.sin(b.yaw) * .1, b.p[1] + (n.bin === 'inek' ? 1.28 : .42), b.p[2] - Math.cos(b.yaw) * .1]; n.yaw = b.yaw; vuruldu(O, n); } else n.bin = null; continue; }
    if (n.hal === 'uc') { suzul(O, n, dt); continue; } if (n.hal === 'ucus') { ucus(O, n, dt); continue; }
    if (n.tur === 'kopek') kopek.gozle(O, n);
    if (n.hal === 'ozel') { if (!y.ozel) { if (n.p[1] > .06) atla(O, n, bosYer(O, n.p), .4); gec(n, 'bos', 'idle'); } continue; }
    M[n.tur].HAL[n.hal]?.(O, n, dt); if (!n.atla) vuruldu(O, n);
    if (!isFinite(n.p[0] + n.p[1] + n.p[2])) { n.p = [0, 0, 9]; n.yaw = 0; gec(n, n.tur === 'tavuk' ? 'suru' : 'bos', 'idle'); }
  }
  yayinla(O, dt);
}
/** Sırası gelen türe, uygun ve sonuncudan farklı bir bela verir. */
function yonet(O, dt) {
  const y = O.hy, b = D.bela, yav = O.s.baski >= b.baskiSinir ? b.baskiYavas : 1; if (y.aktif) { y.aktif.t += dt; if (y.aktif.t > 170) y.aktif = null; } else y.bosluk -= dt;
  if (!O.s.sabit) return; /* yolculukta sırayı yönetmen verir: hayvanSira */ for (const t in y.bekle) y.bekle[t] -= dt * yav; if (y.aktif || y.ozel || y.bosluk > 0 || !oyuncular(O).length) return;
  const t = Object.keys(y.bekle).filter(t => y.bekle[t] <= 0).sort((a, c) => y.bekle[a] - y.bekle[c])[0]; if (!t) return; const n = tur(O, t).find(n => serbest(n) && ['bos', 'suru'].includes(n.hal) && !n.el && !(n.tok > 0)); if (!n) { y.bekle[t] = 5; return; }
  const B = M[t].BELA, L = Object.keys(B).filter(k => B[k].uygun(O, n)), F = L.filter(k => k !== y.son[t]), ne = F.length ? O.r.sec(F) : Object.keys(B).length === 1 ? L[0] : null; if (!ne) { y.bekle[t] = 12; if (L.length) y.son[t] = null; return; }
  y.son[t] = ne; y.bekle[t] = O.r.ara(...b.ara); M[t].bela(O, n, ne);
}
/** Yönetmen (tempo.js) bu türün sırasını getirdi: sonuncudan farklı bir bela; iki türde bir ikili an. */
export function hayvanSira(O, t) { const y = O.hy; if (!y || y.aktif || y.ozel || yercekimsiz(O) || !oyuncular(O).length) return false; y.sn = (y.sn ?? 0) + 1; if (y.sn % 2 === 0 && ozelBas(O)) return true; y.bekle[t] = 0; for (const n of tur(O, t).filter(n => serbest(n) && ['bos', 'suru'].includes(n.hal) && !n.el && !(n.tok > 0))) { const B = M[t].BELA, L = Object.keys(B).filter(k => B[k].uygun(O, n)), F = L.filter(k => k !== y.son[t]), ne = F.length ? O.r.sec(F) : L[0]; if (!ne) return false; y.son[t] = ne; M[t].bela(O, n, ne); return true; } return false; }
/** Belirli bir belayı şimdi başlatır (deneme, kart destesi) */
export function hayvanBela(O, t, ne) { const n = tur(O, t).find(serbest); if (!n || !M[t].BELA[ne].uygun(O, n)) return false; O.hy.aktif = null; O.hy.son[t] = ne; M[t].bela(O, n, ne); return true; }

function sesler(O) { // ani sesler tavuğu dağıtır, bağırma maymunu ürkütür
  const L = O.olaylar, y = O.hy, G = y.gurultu; let i = L.length; while (i-- > 0 && L[i] !== y.sonOlay) { const e = L[i]; if (e.tip === 'carpma' && e.hiz > D.ses.carpma) G.push([...e.p, 5]); else if (e.tip === 'bagirdi') G.push([...e.p, D.ses.uzak, 1]); else if (e.tip === 'sarsinti' && e.guc > D.ses.sars) G.push([0, 0, 0, 99]); else if (e.tip === 'kisa_devre') G.push([...e.p, 6]); } y.sonOlay = L.at(-1);
  for (const g of G.splice(0)) { if (yercekimsiz(O)) continue; if (y.turler.includes('tavuk')) tavuk.dagil(O, g, g[3], 'ses'); const m = tur(O, 'maymun')[0]; if (g[4] && m && serbest(m) && uz2(m.p, g) < g[3] && ['sin', 'uyar', 'dugme_git', 'gozet'].includes(m.hal)) { de(O, 'maymun_urktu', m); gec(m, 'urk', 'panic'); } }
}
/** Atılan eşya maymuna çarptı: elindekini düşürür, bindiği hayvandan iner */
function vuruldu(O, n) {
  if (n.tur !== 'maymun' || !n.el && !n.bin) return; for (const e of O.s.esya) if (e.havada && e.atan && Math.hypot(...e.v) > 3 && Math.hypot(e.p[0] - n.p[0], e.p[1] - n.p[1] - (n.klip === 'hang' ? -.35 : .35), e.p[2] - n.p[2]) < .6) { const i = e.atan - 1; e.v = e.v.map(v => v * -.25); de(O, 'maymun_vuruldu', n, { i }); if (n.bin) { n.bin = null; ucur(O, n, [0, 1.5, 0]); } else maymun.dusur(O, n, 'vuruldu', false); return; }
}
function yercekimiGitti(O) { const y = O.hy; y.aktif = null; y.ozel = null; for (const n of y.L) { if (n.tas || n.disarida) continue; if (n.hal === 'sikis') { tavuk.cikar(O, n); continue; } if (n.el) birak(O, n, [O.r.ara(-.3, .3), .3, O.r.ara(-.3, .3)]); n.atla = null; n.bin = null; n.sic = 0; n.sicak = null; const g = n.tur === 'tavuk' ? .9 : n.tur === 'maymun' ? 1.1 : .45; n.v = [O.r.ara(-g, g) * .5, O.r.ara(.35, .8), O.r.ara(-g, g)]; gec(n, 'uc', 'float'); } de(O, 'yercekimsiz', y.L[0]); }
/** Yerçekimsiz: süzülür, duvardan seker. Tavuklar bütün gemiye yayılır; maymun itinerek hızlanır, yanından geçtiğinden kapar. */
function suzul(O, n, dt) {
  const r = KATI[n.tur] + .06; for (let i = 0; i < 3; i++) n.p[i] += n.v[i] * dt; const e = [...n.p]; if (it(n.p, r, O.h.kutular, false, n.p[1], n.p[1] + .3)) for (let i = 0; i < 3; i++) if (Math.abs(n.p[i] - e[i]) > 1e-4) n.v[i] = Math.sign(n.p[i] - e[i]) * Math.max(.12, Math.abs(n.v[i]) * .8);
  const S = O.h.sinir, k = O.h.kapilar.find(k => (O.s.kapi[k.id] ?? 1) < .5 && Math.abs(n.p[2] - k.z) < r + .15); if (k) { const d = Math.sign(n.p[2] - k.z || 1); n.p[2] = k.z + d * (r + .15); n.v[2] = d * Math.abs(n.v[2]); }
  for (const [i, a, b] of [[0, S[0] + .15 + r, S[1] - .15 - r], [1, .1, O.h.v.tavan - r - .3], [2, S[2] + .4, S[3] - .4]]) if (n.p[i] < a || n.p[i] > b) { n.p[i] = kis(n.p[i], a, b); n.v[i] = -Math.sign(n.v[i]) * Math.max(.12, Math.abs(n.v[i]) * .8); }
  n.yaw += dt * .25 * (n.no % 2 ? 1 : -1); if ((n.itT = (n.itT ?? 4) - dt) <= 0) { n.itT = O.r.ara(4, 9); const g = n.tur === 'maymun' ? 1.5 : n.tur === 'tavuk' ? .8 : .4; n.v[0] += O.r.ara(-g, g) * .4; n.v[1] += O.r.ara(-g, g) * .3; n.v[2] += O.r.ara(-g, g); const m = Math.hypot(...n.v); if (m > g) n.v = n.v.map(v => v * g / m); }
  if (n.tur !== 'maymun') return; n.kapT = Math.max(0, (n.kapT ?? 12) - dt); if (n.el) { if (n.kapT < 22) { birak(O, n, [0, .1, 0]); de(O, 'maymun_birakti', n, { neden: 'sikildi' }); } return; }
  if (!n.kapT) for (const o of oyuncular(O)) { const q = o.el && O.esya(o.el); if (q && q.tur !== 'elma' && Math.hypot(o.p[0] - n.p[0], o.p[1] + .7 - n.p[1], o.p[2] - n.p[2]) < 1) { o.el = null; o.kul = null; n.el = { id: q.id, tur: q.tur, dolu: !!q.dolu }; O.esyaSil(q); n.kapT = 50; n.v[2] = Math.sign(n.p[2] - o.p[2] || 1) * 1.6; de(O, 'maymun_caldi', n, { i: o.i, k: q.tur }); break; } }
}
function ucus(O, n, dt) {
  const t = n.tur === 'tavuk'; n.v[1] = Math.max(t ? -1.3 : -7, n.v[1] - 9.8 * O.s.g * dt * (t ? D.tavuk.ucusG : 1)); for (let i = 0; i < 3; i++) n.p[i] += n.v[i] * dt; if (it(n.p, KATI[n.tur], O.h.kutular, false, n.p[1], n.p[1] + .25)) { n.v[0] *= -.3; n.v[2] *= -.3; } n.p[0] = kis(n.p[0], -4.7, 4.7); n.p[2] = kis(n.p[2], -29.5, 45.5); n.p[1] = Math.min(3, n.p[1]);
  if (n.p[1] > 0 && n.t < 6 && !(n.v[1] < 0 && n.t > .3 && Math.abs(n.p[1] - (n.oy ?? -1)) < 1e-4)) { n.oy = n.p[1]; return; }
  if (n.p[1] > .06) { atla(O, n, bosYer(O, n.p), .4); } else n.p[1] = 0; n.oy = null; n.v = [0, 0, 0]; const b = bosYer(O, n.p); if (!n.atla && uz2(b, n.p) > .5) n.p = b; de(O, 'kondu', n);
  if (t) { n.yeri = null; n.kac = [Math.sin(n.yaw), Math.cos(n.yaw)]; gec(n, 'panik', 'panic'); } else if (n.tur === 'kedi') kedi.indi(O, n); else if (n.tur === 'kopek') { gec(n, 'bos', 'idle'); n.sure = 2; } else if (n.el) maymun.kacir(O, n, null); else gec(n, 'urk', 'panic');
}
/** Bir oyuncunun kucağında ya da başka hayvanın ağzında/elinde */
function tasinan(O, n) {
  if (typeof n.tas === 'string') { const b = bul(O, n.tas.slice(1)); if (!b || b.el?.id !== n.id) { n.tas = null; ucur(O, n, [0, 1, 0]); return; } n.p = [b.p[0] + Math.sin(b.yaw) * .4, b.p[1] + .25, b.p[2] + Math.cos(b.yaw) * .4]; n.yaw = b.yaw; return; }
  const o = O.s.oy[n.tas - 1]; if (!o || o.tasi !== n.id) { n.tas = null; ucur(O, n, [0, .5, 0]); return; } n.p = [o.p[0] + Math.sin(o.govde) * D.tasi.p[2], o.p[1] + D.tasi.p[1], o.p[2] + Math.cos(o.govde) * D.tasi.p[2]]; n.yaw = o.govde;
  if (o.yer !== 'ic' || o.olu > 0 || o.sersem > .3 || o.el || o.kilavuz || o.cek) { birakKucak(O, n); return; } if (n.tur === 'kedi' && kedi.kucakta(O, n, o)) { birakKucak(O, n, [Math.sin(o.govde) * 2, 1.6, Math.cos(o.govde) * 2]); kedi.tirmala(O, n, o); }
}
const birakKucak = (O, n, v) => { const o = kucaktan(O, n, v); de(O, 'birakildi', n, { i: o?.i ?? null }); };
/** oyuncu.js tutma() başında çağrılır: kucakta hayvan varsa bırakma tuşu indirir, fırlatma tuşu atar. true: tuşu kullandı. */
export function hayvanTut(O, o, g) { if (!o.tasi || !O.hy) return false; const n = bul(O, o.tasi); if (!n) { o.tasi = null; return false; } if (g.firlat) { const c = Math.cos(o.pitch), k = n.tur === 'tavuk' ? 6.5 : 3; birakKucak(O, n, [-Math.sin(o.yaw) * c * k, Math.sin(o.pitch) * k + 2, -Math.cos(o.yaw) * c * k]); de(O, 'atildi', n, { i: o.i }); } else if (g.tut) birakKucak(O, n); return true; }

/** Etkileşim adayları (oyuncu.js `adaylar` biçimi). Misafirde de çalışır: orada yalnız s.hayvan okunur, `yap` ev sahibinde koşar. */
export function hayvanAdaylar(O, no) {
  const o = O.s.oy[no], L = [], ek = (id, p, m, sure, tur, yap, x) => L.push({ id, p, m, sure, tur, yap, ...x }); if (o.yer !== 'ic' || !O.s.hayvan) return L; const e = o.el && O.esya(o.el), y = O.hy, uzakta = O.tahmin || !y, G = uzakta ? O.s.hayvan : y.L;
  if (o.tasi) { const n = G.find(n => n.id === o.tasi); if (n) ek('h_birak', [o.p[0], o.p[1] + 1, o.p[2]], ['et_h_birak', { k: n.tur }], 0, 'push_button', () => birakKucak(O, n), { onem: -.45, yakin: 9 }); return L; }
  for (const n of G) if (!n.tas && n.hal !== 'dis' && Math.abs(n.p[2] - o.p[2]) < 3 && n.hal !== 'ucus' && !(n.hal === 'uc' && n.tur !== 'tavuk' && !n.el)) M[n.tur].aday(O, n, o, e, ek);
  if (!e) for (const q of (uzakta ? O.s.yumurta : y.yum) ?? []) if (!q.k && Math.abs(q.p[2] - o.p[2]) < 3) ek('h_yum_' + q.id, [q.p[0], q.p[1] + .08, q.p[2]], ['et_h_yumurta'], .5, 'push_button', () => { const i = y.yum.findIndex(x => x.id === q.id); if (i < 0) return; y.yum.splice(i, 1); const e = O.esyaKoy('yumurta', o.p); e.el = o.i + 1; o.el = e.id; de(O, 'yumurta_alindi', null, { p: [...q.p], i: o.i }); }, { onem: -.04 });
  return L;
}
/** `sefer.js` sorunlar() biçimi */
export function hayvanSorunlar(O) { const L = [], G = O.tahmin || !O.hy ? O.s.hayvan ?? [] : O.hy.L, ek = (n, onem, m, x) => L.push({ id: 'h_' + n.id, onem, p: [n.p[0], n.p[1] + .4, n.p[2]], m: [m, x ?? {}] }); for (const n of G) if (n.hal !== 'dis') M[n.tur].sorun(O, { ...n, sicak: n.sicak ?? n.k }, ek); return L; }

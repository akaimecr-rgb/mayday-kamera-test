// Kırılma (3. duraktan sonra): fren yakıtı sızmış. Geminin bir bölümü atılır (gerçekten kopar, kapısı mühürlenir, koridor tüp olarak kalır) ya da kara delik sapanına gidilir.
import { uz2 } from './geo.js';
import { kayit, sars, suc } from './sistemler.js';
import { oylamaAc } from './rota.js';
import { fidanYarala, fidanYeri } from './sera.js';

export const BOLUM = ['yemek', 'ahir', 'kargo'];
/** Koridorun yarı eni: bunun dışı bölümle birlikte gider. */
export const TUP = 1.35;
const oda = (O, id) => O.h.odalar.find(o => o.id === id);
/** Bu nokta atılacak bölümün içinde mi. */
export const bolumde = (O, id, p) => { const o = oda(O, id); return !!o && p[2] > o.a && p[2] < o.b && Math.abs(p[0]) > TUP - .1; };
export function kirilmaBasla(O) { const s = O.s; s.fren = 'eksik'; s.motor.yan = false; O.de('motor_dur', {}); O.de('kirilma', {}); oylamaAc(O, 'kirilma', [...BOLUM, 'sapan'], O.sefer.oylama.kirilma); O.mesaj('kr_basla'); }
export function kirilmaSecildi(O, ne) {
  const s = O.s; if (ne === 'sapan') { s.fren = 'sapan'; O.sapanaGit(); O.mesaj('kr_sapan_o'); return; }
  s.atilacak = { id: ne, t: O.sefer.oylama.at }; O.mesaj('kr_at_' + ne, { sn: O.sefer.oylama.at });
}
export function kirilmaAdim(O, dt) {
  const A = O.s.atilacak; if (!A) return; const a = Math.ceil(A.t); A.t -= dt; const b = Math.ceil(A.t); if (a !== b && (b <= 10 || b % 10 === 0)) O.de('at_sayim', { n: b }); if (A.t <= 0) at(O, A.id);
}
/** Bölüm kopar: içinde kalan her şey uzaya gider. */
function at(O, id) {
  const s = O.s; s.atilacak = null; s.atilan = id; s.fren = 'tamam'; s.kayip = []; O.gor('kirilma', id); kayit(O, 'atti_bolum', { k: id, kim: 'sen' });
  if (id === 'kargo') { s.depo.yemek = Math.floor(s.depo.yemek * .3); s.parca = 0; s.tohumS = 0; for (const k of ['kargo_kolu', 'sirtlik']) if (s.gel[k]) { delete s.gel[k]; s.kayip.push(k); } }
  else {
    O.h.atik(id); const F = s.fidan; if (F.hal === 'askida' && bolumde(O, id, fidanYeri(O).p)) fidanYarala(O, 999, 'sen', 'fidan_atildi'); if (s.gel.sera && bolumde(O, id, fidanYeri(O).p)) { delete s.gel.sera; s.sera = []; s.kayip.push('sera'); }
    for (const e of [...s.esya]) if (!e.el && !e.kemer && bolumde(O, id, e.p)) { if (e.tur === 'fidan') fidanYarala(O, 999, 'sen', 'fidan_atildi'); else O.esyaSil(e); }
    for (const o of s.oy) if (o.yer === 'ic' && !(o.olu > 0) && bolumde(O, id, o.p)) { suc(O, 'sen', 'atildi', { i: o.i }); O.olum(o, 'atildi'); }
    for (const y of s.yolcu) if (!y.gitti && y.hal !== 'uyur' && bolumde(O, id, y.p)) { y.gitti = true; y.hal = 'uyur'; s.kayip.push('yolcu_' + y.no); for (const o of s.oy) if (o.kilavuz === y.no) o.kilavuz = null; }
    if (!s.inek.yok && bolumde(O, id, s.inek.p)) { s.inek.yok = true; s.kayip.push('inek'); for (const o of s.oy) o.cek = false; } else if (!s.inek.yok && id === 'ahir') { s.inek.evsiz = true; if (s.inek.hal === 'ahir') { s.inek.hal = 'saskin'; s.inek.t = 0; } }
    O.hm?.hayvanAtildi?.(O, p => bolumde(O, id, p)); s.delik = s.delik.filter(d => !bolumde(O, id, d.p)); s.yama = s.yama.filter(d => !bolumde(O, id, d.p)); s.yangin = s.yangin.filter(d => !bolumde(O, id, d.p));
    if (id === 'yemek') { s.depo.yemek = 0; s.depo.elma = 0; delete s.gel.mutfak; } if (id === 'ahir') { s.kapi.ahir = false; s.yemlik = 0; delete s.gel.ahir_bolme; }
  }
  sars(O, .95, 'atildi'); O.de('atildi', { id, kayip: s.kayip }); O.mesaj('kr_atildi_' + id); void uz2;
}

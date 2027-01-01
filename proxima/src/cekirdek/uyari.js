// UYARI GEÇERLİLİĞİ: bir sözün (mesaj/olay metni) nedeni hâlâ sürüyor mu. Görüntü söz kuyruğu her karede sorar; false → söz hemen düşer, sıradakiyse hiç çıkmaz. Kural değiştirmez, misafirde de çalışır.
import { bozukMu, calisir } from './sistemler.js';

const yol = s => s.evre === 'yol', kalkik = s => s.yolcu.some(y => y.hal !== 'uyur'), disari = s => s.inek.disarida || (s.disHayvan?.length ?? 0) > 0;
/** Söz → koşul (s, x, O, i). Burada olmayan söz her zaman geçerlidir. i: bakan oyuncu. */
const KOSUL = {
  o_isi: s => s.motor.yan && s.isi > 66, o_motor_uzun: s => s.yangin.length > 0 || s.isi > 60, o_asiri: s => s.asiri > 0, o_oks: s => s.oks < 42, o_havaaz: (s, x, O, i) => s.oy[i]?.yer === 'dis', o_ipsiz: (s, x, O, i) => s.oy[i]?.yer === 'dis' && !s.oy[i].ip, o_ip_yok: (s, x, O, i) => s.oy[i]?.yer === 'dis' && !s.oy[i].ip,
  o_acikti: (s, x, O, i) => (s.oy[i]?.tok ?? 0) < 45, o_ac_kaldi: (s, x, O, i) => (s.oy[i]?.tok ?? 0) < 20, o_hava_kilidi: s => !!s.kilit, o_zor: s => !!s.hk?.zor, ol_kacak: s => !!s.kilit, o_kapi_acik: s => !s.inek.yok && s.inek.hal !== 'ahir', o_kapi_yolcu: s => !s.inek.yok && s.inek.hal !== 'ahir', ko_inek: s => s.kapi.ahir, ko_inek_yuzdu: s => s.inek.hal === 'uc', ko_inek_kopru: s => !s.inek.yok && s.inek.hal !== 'ahir', hd_kapi: s => s.evre === 'durak' && !s.inek.yok && !s.inek.disarida, hd_inek: disari,
  o_kablo_yedi: (s, x) => !x?.k || x.k === 'fidan' || !!(s.sis[x.k] ?? s.mak[x.k])?.bozuk, o_salter_indirdi: (s, x) => !x?.k || !s.sis[x.k]?.acik, o_reaktor: (s, x, O) => bozukMu(O, 'reaktor'), o_kol_soktu: (s, x, O) => bozukMu(O, 'motor_kol'), o_motor_yakti: s => s.motor.yan, o_bant_ac: (s, x) => !x?.k || (s.sis[x.k] ?? s.mak[x.k])?.gecici > 0, o_el_ac: (s, x) => !x?.k || (s.sis[x.k] ?? s.mak[x.k])?.gecici > 0,
  o_ucus_bant: s => yol(s) && s.motor.yan && s.ucus?.dumen == null, o_ucus_acildi: s => yol(s) && s.motor.yan && s.ucus?.dumen == null, fir_dalga: s => !!s.firtina, ol_firtina: s => !!s.firtina, m2_goktasi: s => !!s.goktasi, fi_su: s => s.fidan.hal === 'askida' && s.fidan.su < 30, ko_fidan: s => s.fidan.hal === 'askida' && s.fidan.su < 30,
  ya_az: s => s.yakitD < 9 && s.evre === 'yol', ya_bitti: s => s.yakitD <= 0 && s.evre === 'yol', yo_cik: yol, yo_sapan: yol, in_basla: s => s.evre === 'inis', kr_basla: s => !!s.oylama?.kirilma, kr_at_yemek: s => !!s.atilacak, kr_at_ahir: s => !!s.atilacak, kr_at_kargo: s => !!s.atilacak, ge_sec: s => !!s.oylama?.gelisim, ge_kur: s => !!s.insa, du_ayril: s => !!s.ayril, kar_usume: s => s.sic < 8, buz_yine: s => s.temiz < .8,
  ol_yangin: s => s.yangin.length > 0, ol_mutfak: s => s.yangin.length > 0, ol_duman: (s, x, O) => s.yangin.length > 0 || bozukMu(O, 'oks_makine'), ol_pil: s => s.pil < 40, ol_karart: (s, x, O) => !calisir(O, 'oksijen'), enk_delik: s => s.delik.length > 0, m2_yolcu: kalkik, m2_yolcu3: kalkik, m4_yolcu: kalkik, ol_kilitci: kalkik, ol_iki: kalkik, o_uyandirdi: s => s.yolcu.some(y => y.hal === 'panik'), o_sus: kalkik, uy_gir: s => s.evre === 'uyku',
};
/** Kart sözü: kartın bozduğu şey düzelince düşer. */
const kart = {}; let kurulu = null;
function kartKur(O) { kurulu = O.V.olay; for (const K of Object.values(O.V.olay)) { const a = K.olay.filter(e => e[0] === 'ariza').map(e => e[1]); if (a.length && !KOSUL[K.mesaj]) kart[K.mesaj] = a; } }
export function gecerli(O, k, x = {}, i = 0) {
  if (typeof k !== 'string') return true; if (kurulu !== O.V.olay) kartKur(O); const s = O.s; if (s.bitti) return true;
  if (k.startsWith('dg_')) return s.evre === 'durak'; if (k.startsWith('gb_')) return yol(s); if (k.startsWith('bb_')) return yol(s);
  const f = KOSUL[k]; if (f) return !!f(s, x, O, i); return kart[k] ? kart[k].some(a => bozukMu(O, a)) : true;
}

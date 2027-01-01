// ZİNCİR: belaların nedeni görünsün. Birbirini doğuran olaylar tek satırda toplanır: "Bruno uyandı → ahırı açtı → inek çıktı → kablo yedi → motor durdu". Durum s.zincir = {L: [[metin, alan]...], t, no}.
const SON = 75; // sn: bu aradan uzun boşluk yeni zincir başlatır
/** Olay → halka. Dönen: [metin, alan, ağırlık] (0: yalnız açık zincire eklenir, 1: kendisi başlatabilir). */
const HALKA = {
  yolcu_kalkti: e => ['zi_kalkti', { no: e.no }, 1], ahir_kapi: e => (e.acik && e.kim === 'yolcu' ? ['zi_ahir', {}, 1] : e.acik && e.kim === 'sen' ? ['zi_ahir_sen', {}, 1] : null), inek_kacti: () => ['zi_inek', {}, 1], hayvan: e => (e.ne === 'maymun_basti' ? ['zi_maymun', { k: e.k }, 1] : e.ne === 'kedi_kisa' ? ['zi_kedi', {}, 1] : null),
  ariza: e => (e.kaynak === 'inek' ? ['zi_kablo', { k: e.k }, 1] : e.kaynak === 'carpma' ? ['zi_carpma', { k: e.k }, 1] : e.kaynak === 'yolcu' ? ['zi_yolcu_bozdu', { k: e.k }, 0] : null), motor_dur: () => ['zi_motor', {}, 0], yercekimi_gitti: (e, s) => (s.evre === 'yol' ? ['zi_ucus', {}, 0] : null), yaramaz: e => (e.ne === 'hava_kilidi' ? ['zi_kilit', {}, 1] : e.ne === 'pano' ? ['zi_salter', { k: e.k }, 1] : e.ne === 'fidan' ? ['zi_fidan', {}, 1] : null), hayvan_disari: e => ['zi_disari', { k: 'hy_' + e.tur }, 1], yangin: () => ['zi_yangin', {}, 0], fidan_yara: e => (e.neden === 'fidan_yedi' && e.kim === 'inek' ? ['zi_agac', {}, 1] : null), oldu: e => ['zi_oldu', { i: e.i }, 0],
};
/** Ortalığı hareketlendiren olaylar: sakinlik sayacı bunlarla sıfırlanır. */
const CANLI = new Set(['ariza', 'delik', 'yolcu_kalkti', 'hayvan', 'inek_kacti', 'yangin', 'ucus_carpti', 'kart', 'bela', 'goktasi_uyari', 'firtina_basladi', 'kirilma', 'evre', 'oldu']);
export function zincirEkle(O, e) {
  if (O.tahmin) return; if (CANLI.has(e.tip)) O.s.canliT = O.s.t; if (!HALKA[e.tip]) return; const s = O.s; if (!['yorunge', 'yol', 'durak', 'inis'].includes(s.evre)) return; const h = HALKA[e.tip](e, s); if (!h) return; const Z = s.zincir, acik = Z && s.t - Z.t < SON; if (!acik && !h[2]) return; const H = [h[0], h[1]]; if (acik && Z.L.some(x => x[0] === H[0])) { if (h[2] && Z.L.length > 1) s.zincir = { L: [H], t: s.t, no: (Z.no ?? 0) + 1 }; return; }
  s.zincir = { L: acik ? [...Z.L, H].slice(-5) : [H], t: s.t, no: acik ? Z.no : (Z?.no ?? 0) + 1 }; if (s.zincir.L.length > (s.enZincir?.length ?? 1)) s.enZincir = s.zincir.L;
}

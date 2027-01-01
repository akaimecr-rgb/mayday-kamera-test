// Uçuşun bütün sayıları. Uzunluk metre, süre saniye. `HIZ` = gaz .7'deki seyir hızı (hiz = 1).
export const A = {
  HIZ: 85, R: 7, sinir: [52, 30], dumen: { p: [0, 1.2, -26.0], dur: [0, 0, -25.36] },
  yat: { en: .5, w: 2.75, z: .52 }, it: 30, surt: .66, dikey: .8, gazHiz: .55, motorTau: 3, motorsuz: .05,
  bant: [60, 90], bantUyari: 14, carpAra: 1.3, yakin: 5, yakinOdul: .3, yakinTop: .65, kestirme: .006, kalkanDol: 40,
  ara: [11, 17], araTek: [20, 29], onden: 15, ondenTek: 19, kubbe: 5,
  inis: { fren: 27, cek: .03, itki: .17, en: 2.1, az: .24, son: .34, izin: 9 },
};
/** Durak/tehlike adı → desenler (ağırlık = tekrar). Desen adı doğrudan da verilebilir. */
export const TEHLIKE = {
  mezarlik: ['enkaz', 'enkaz', 'uydu', 'duvar'], kuyruklu: ['sis', 'sis', 'yagmur', 'gecit'], istasyon: ['uydu', 'enkaz', 'kargo'], tohum: ['uydu', 'uydu', 'yagmur'], karadelik: ['kuyu', 'kuyu', 'yagmur', 'enkaz'],
  gunes: ['gunes', 'gunes', 'yagmur', 'gecit'], kargo: ['kargo', 'kargo', 'enkaz'], benzin: ['kargo', 'yagmur', 'uydu'], halkalar: ['duvar', 'gecit', 'yagmur', 'duvar'],
};
export const DESEN = ['yagmur', 'enkaz', 'gecit', 'uydu', 'duvar', 'gunes', 'kuyu', 'sis', 'kargo'];

// Gemi içi harita: kutular, istasyonlar, kapılar. Veri harita.json + (varsa) carpisma.json.
import { Izgara } from './geo.js';

export class Harita {
  /** @param carpisma model ajanının kutuları: [{c|merkez, h|yari, oda, ad}] ya da {kutular:[...]} (modeller/carpisma.json); yoksa mobilyasız boş gemi */
  constructor(veri, carpisma, ist) {
    this.v = ist ? { ...veri, ist } : veri; this.odalar = veri.odalar;
    this.kutular = [...this.duvarlar(), ...cevir(carpisma)];
    this.kapsuller = veri.kapsulListe;
    const b = veri.ahirBolme, m = (b.kapi0 + b.kapi1) / 2;
    this.ahirKapi = { c: [b.x0, .55, m], h: [.08, .55, (b.kapi1 - b.kapi0) / 2], ad: 'ahir_kapi', kapali: true };
    this.kutular.push(this.ahirKapi);
    if (ist) { // kalkış salonu + tünel; kalkış koltukları geminin geçidinde
      for (const k of ist.koltuk) this.kutular.push({ c: [k.p[0], .7, k.p[2] + .06], h: [.33, .7, .4], ad: 'koltuk_kalkis' });
      this.istKapi = { c: ist.kapi.c, h: ist.kapi.h, ad: 'kapi_salon', kapali: true }; this.istKutular = ist.kutular.map(k => ({ c: k.c, h: k.h, ad: k.ad })); this.istIz = new Izgara(ist.sinir, this.istKutular, .36); this.istKutular.push(this.istKapi);
    }
    // bölme kapıları (kendiliğinden açılır): her oda sınırında bir tane
    this.kapilar = this.odalar.slice(1).map((o, i) => ({ id: `${this.odalar[i].id}_${o.id}`, z: o.a }));
    const sinir = [-veri.genislik, veri.genislik, this.odalar[0].a, this.odalar.at(-1).b], sabit = this.kutular.filter(k => k !== this.ahirKapi);
    this.izInsan = new Izgara(sinir, sabit, veri.izYaricap ?? .36); this.izInek = new Izgara(sinir, sabit, .5);
    this.sinir = sinir;
  }
  duvarlar() {
    const v = this.v, w = v.genislik, d = v.duvar / 2, L = [];
    for (const o of this.odalar.slice(1)) {
      const yan = (w - v.kapiYari) / 2, x = (w + v.kapiYari) / 2;
      L.push({ c: [-x, v.tavan / 2, o.a], h: [yan, v.tavan / 2, d], ad: 'duvar' }, { c: [x, v.tavan / 2, o.a], h: [yan, v.tavan / 2, d], ad: 'duvar' });
      L.push({ c: [0, (v.kapiBoy + v.tavan) / 2, o.a], h: [v.kapiYari, (v.tavan - v.kapiBoy) / 2, d], ad: 'duvar' });
    }
    return L;
  }
  oda(z) { for (const o of this.odalar) if (z < o.b) return o.id; return this.odalar.at(-1).id; }
  odaOrta(id) { const o = this.odalar.find(o => o.id === id); return [0, 0, (o.a + o.b) / 2]; }
  bolmede(p, pay = 0) { const b = this.v.ahirBolme; return p[0] > b.x0 - pay && p[2] > b.z0 - pay && p[2] < b.z1 + pay; }
  panelDur(k, uzak = 1.0) { const p = this.v.paneller[k]; return [p[0] - Math.sign(p[0]) * uzak, 0, p[2]]; }
  panoKol(i) { return this.v.pano.kollar[i]; }
  panoDur(i) { return this.v.pano.durlar[i]; }
}
function cevir(c) {
  if (!c) return [];
  const L = Array.isArray(c) ? c : c.kutular ?? c.boxes ?? [];
  return L.map(k => ({ c: k.c ?? k.merkez, h: k.h ?? k.yari ?? k.yari_olcu ?? k.yariOlcu, ad: k.ad ?? '', oda: k.oda }))
    .filter(k => k.c && k.h && !/(^|_)(zemin|tavan|duvar|kapi|bolme|kilit)(_|$)/i.test(k.ad));
}

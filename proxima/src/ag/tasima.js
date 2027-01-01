// TAŞIMA arayüzü. Oyunun geri kalanı yalnız bunu bilir; Steam, Unity ya da kendi sunucumuz aynı işlevleri verince gerisi değişmez.
//
//   await t.kur()            oda açar, 5 harfli kodu döndürür (bu bilgisayar "ev sahibi")
//   await t.katil(kod)       odaya bağlanır; hata: Error, .kod = 'ag_yok' | 'ag_bulusma' | 'ag_nat' | 'ag_destek' | 'ag_kod'
//   t.yolla(kim, veri, guvenilir)   kim: gelince'de verilen kimlik, misafirden ev sahibine 'ev'. veri: string (JSON) ya da Uint8Array.
//                            guvenilir=true: sıralı, kayıpsız. false: sırasız, yeniden yollanmaz (konum, girdi)
//   t.gelince = kim => {}    t.alinca = (kim, veri) => {}    t.ayrilinca = kim => {}
//   t.at(kim)                bir bağlantıyı kapatır          t.kapat()  hepsini kapatır
//
export const HARF = 'ABCDEFGHJKMNPRTUVWXY'; // I L O S Q Z yok: yazıda ve sesli söylerken karışmasın
export const kodUret = (r = Math.random) => Array.from({ length: 5 }, () => HARF[Math.floor(r() * HARF.length)]).join('');
export const kodTemiz = s => String(s ?? '').toUpperCase().replace(/^.*ODA-/, '').replace(/[^A-Z]/g, '').slice(0, 5);
export const kodGecerli = s => s.length === 5 && [...s].every(h => HARF.includes(h));
export class TasimaHatasi extends Error { constructor(kod, ayrinti) { super(kod + (ayrinti ? ': ' + ayrinti : '')); this.kod = kod; } }

/** Test için bellek içi ağ: gecikme, oynama ve kayıp benzetir. Zamanı dışarıdan ilerletilir (`ilerlet(sn)`). */
export class BellekAg {
  constructor(a = {}) { this.gecikme = a.gecikme ?? 0; this.oynama = a.oynama ?? 0; this.kayip = a.kayip ?? 0; this.r = a.r ?? Math.random; this.t = 0; this.yolda = []; this.oda = new Map(); this.say = 0; this.bayt = new Map(); this.kayan = 0; this.tekrar = 0; }
  ilerlet(sn) { this.t += sn; const L = this.yolda.filter(x => x.t <= this.t + 1e-9).sort((a, b) => a.t - b.t || a.n - b.n); if (!L.length) return; this.yolda = this.yolda.filter(x => x.t > this.t + 1e-9); for (const x of L) x.f(); }
  koy(kim, kime, veri, guvenilir, f) {
    const b = typeof veri === 'string' ? veri.length : veri.length, k = kim + '>' + kime; this.bayt.set(k, (this.bayt.get(k) ?? 0) + b + 60); let t = this.t + this.gecikme + this.r() * this.oynama; // 60: SCTP/DTLS/UDP/IP başlıkları
    if (guvenilir) { while (this.r() < this.kayip) { t += this.gecikme * 2 + .05; this.tekrar++; } const s = this.sira ??= new Map(); t = Math.max(t, s.get(k) ?? 0); s.set(k, t); } else if (this.r() < this.kayip) { this.kayan++; return; }
    this.yolda.push({ t, n: ++this.say, f });
  }
  tasima() { return new BellekTasima(this); }
}
class BellekTasima {
  constructor(ag) { this.ag = ag; this.kim = 'k' + (++ag.say); this.uc = new Map(); this.gelince = this.alinca = this.ayrilinca = () => {}; }
  async kur() { const kod = kodUret(this.ag.r); this.ag.oda.set(kod, this); this.kod = kod; return kod; }
  async katil(kod) { const e = this.ag.oda.get(kod); if (!e) throw new TasimaHatasi('ag_yok'); this.uc.set('ev', [e, this.kim]); e.uc.set(this.kim, [this, 'ev']); e.gelince(this.kim); }
  yolla(kim, veri, guvenilir) { const u = this.uc.get(kim); if (!u) return; const v = typeof veri === 'string' ? veri : veri.slice(); this.ag.koy(this.kim, u[0].kim, v, guvenilir, () => { if (u[0].uc.has(u[1])) u[0].alinca(u[1], v); }); }
  at(kim) { const u = this.uc.get(kim); if (!u) return; this.uc.delete(kim); this.ag.koy(this.kim, u[0].kim, '', true, () => { if (u[0].uc.delete(u[1])) u[0].ayrilinca(u[1]); }); }
  kapat() { for (const k of [...this.uc.keys()]) this.at(k); if (this.kod) this.ag.oda.delete(this.kod); }
}

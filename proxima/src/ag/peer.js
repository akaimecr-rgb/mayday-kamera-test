// WebRTC taşıması. PeerJS yalnız tanıştırır; veri bilgisayardan bilgisayara gider. Arayüz: tasima.js
// PeerJS seçildi: "oda kodu = ev sahibinin adresi" bizim yetkili ev düzenimize birebir uyar, tek küçük dosyadır, buluşma sunucusunu istersek kendimiz çalıştırabiliriz (npm `peer`).
// Trystero sunucusuz (torrent/nostr) çalışır ama herkesi herkese bağlar, ev sahibini bilmez ve genel aktarıcıların keyfine kalır.
import { AG, buzlar } from './ayar.js';
import { kodGecerli, kodTemiz, kodUret, TasimaHatasi } from './tasima.js';
const HIZLI = 100, kendi = () => crypto.getRandomValues(new Uint32Array(3)).join('-');
let yuk = null; const peerYukle = () => (yuk ??= window.Peer ? Promise.resolve() : new Promise((ok, red) => { const s = document.createElement('script'); s.src = new URL('../../vendor/peerjs.min.js', import.meta.url).href; s.onload = ok; s.onerror = () => { yuk = null; red(new TasimaHatasi('ag_bulusma', 'betik')); }; document.head.append(s); }));
export class PeerTasima {
  constructor() { this.b = new Map(); this.gelince = this.alinca = this.ayrilinca = () => {}; this.kapali = false; }
  async ac(kimlik) {
    if (!window.RTCPeerConnection) throw new TasimaHatasi('ag_destek'); await peerYukle();
    return new Promise((ok, red) => {
      const p = this.peer = new window.Peer(kimlik, { ...(AG.bulusma ?? {}), debug: 0, config: { iceServers: buzlar() } }), z = setTimeout(() => { red(new TasimaHatasi('ag_bulusma', 'süre')); p.destroy(); }, 12000);
      p.on('open', () => { clearTimeout(z); ok(p); }); p.on('error', e => { if (e.type === 'peer-unavailable') { this.yokIse?.(); return; } if (p.open || this.acildi) return; clearTimeout(z); red(Object.assign(new TasimaHatasi(e.type === 'browser-incompatible' ? 'ag_destek' : 'ag_bulusma', e.type), { tur: e.type })); p.destroy(); });
    });
  }
  async kur() {
    for (let n = 0; ; n++) { const kod = kodUret(); try { await this.ac(AG.onEk + kod); this.kod = kod; break; } catch (e) { if (e.tur !== 'unavailable-id' || n > 5) throw e; } }
    this.acildi = true; const p = this.peer; p.on('connection', c => this.bagla(c, c.connectionId));
    // buluşma sunucusu koparsa oyun sürer; yalnız yeni gelenler için arada yeniden bağlan
    this.tazele = setInterval(() => { if (!this.kapali && p.disconnected && !p.destroyed) try { p.reconnect(); } catch { /* sonra yine */ } }, 5000); return this.kod;
  }
  async katil(kod) {
    kod = kodTemiz(kod); if (!kodGecerli(kod)) throw new TasimaHatasi('ag_kod'); await this.ac(AG.onEk + 'y' + kendi()); this.acildi = true;
    await new Promise((ok, red) => {
      const son = (f, x) => { clearTimeout(z); clearInterval(w); this.yokIse = null; f(x); }, c = this.peer.connect(AG.onEk + kod, { reliable: true, serialization: 'raw' }), z = setTimeout(() => son(red, new TasimaHatasi('ag_nat', 'süre')), 20000), w = setInterval(() => { if (c.peerConnection?.iceConnectionState === 'failed') son(red, new TasimaHatasi('ag_nat', 'ice')); }, 300);
      this.yokIse = () => son(red, new TasimaHatasi('ag_yok')); this.bagla(c, 'ev', () => son(ok)); c.on('error', e => son(red, new TasimaHatasi('ag_nat', e.type)));
    }).catch(e => { this.kapat(); throw e; }); this.kod = kod; this.peer.disconnect(); // artık buluşma sunucusuna gerek yok
  }
  bagla(c, kim, acilinca) {
    c.on('open', () => {
      if (this.b.has(kim) || this.kapali) return; const pc = c.peerConnection, u = { c, pc, h: null }; this.b.set(kim, u); const h = pc.createDataChannel('hizli', { negotiated: true, id: HIZLI, ordered: false, maxRetransmits: 0 }); h.binaryType = 'arraybuffer'; h.onopen = () => { u.h = h; }; h.onmessage = e => this.gel(kim, e.data);
      pc.addEventListener('connectionstatechange', () => { if (['failed', 'closed'].includes(pc.connectionState)) this.git(kim); }); acilinca?.(); this.gelince(kim);
    });
    c.on('data', d => this.gel(kim, d)); c.on('close', () => this.git(kim)); c.on('error', () => {});
  }
  gel(kim, d) { if (this.b.has(kim)) this.alinca(kim, typeof d === 'string' ? d : new Uint8Array(d)); }
  git(kim) { const u = this.b.get(kim); if (!u) return; this.b.delete(kim); try { u.c.close(); } catch { /* kapalı */ } if (!this.kapali) this.ayrilinca(kim); }
  yolla(kim, veri, guvenilir) {
    const u = this.b.get(kim); if (!u) return; const ham = typeof veri === 'string' ? veri : veri.byteLength === veri.buffer.byteLength ? veri.buffer : veri.slice().buffer;
    try { if (!guvenilir && u.h?.readyState === 'open') { if (u.h.bufferedAmount < 65536) u.h.send(ham); } else u.c.send(ham); } catch { /* bağlantı kapanıyor */ }
  }
  /** Bağlantının türü ve gecikmesi (ayıklama). */
  async durum(kim) { const u = this.b.get(kim), o = {}; if (!u) return o; const s = await u.pc.getStats(); s.forEach(r => { if (r.type === 'candidate-pair' && r.nominated) { o.gecikme = r.currentRoundTripTime; o.giden = r.bytesSent; o.gelen = r.bytesReceived; } }); o.hizli = u.h?.readyState; return o; }
  at(kim) { this.git(kim); }
  kapat() { if (this.kapali) return; this.kapali = true; clearInterval(this.tazele); const p = this.peer; setTimeout(() => { for (const k of [...this.b.keys()]) this.git(k); p?.destroy(); }, 300); } // son sözler ("ayrılıyorum") yola çıksın
}

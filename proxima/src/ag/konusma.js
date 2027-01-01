// Konuşma: eşler arası ses (herkes herkese), konuma göre kısılma, duvar ardı boğukluk, dışarıdaysa telsiz. Hiçbir ses kaydedilmez, sunucudan geçmez.
import { buzlar } from './ayar.js';
import { duyma } from './duyma.js';
const BAGIR = .24, BAGIR_SURE = .14;
export class Konusma {
  /** @param A {ses, ay, sinyal(i, veri)} ay: {mik:'acik'|'bas'|'kapali', konusma 0..1, bagirma} */
  constructor(A) { this.A = A; this.ben = 0; this.p = new Map(); this.iz = null; this.sus = new Set(); this.bas = false; this.kapat_ = false; this.bagT = 0; this.duzey = 0; }
  /** Mikrofon izni ister. Verilmezse oyun sessizce sürer. */
  async mikrofon() {
    if (this.iz) return true; try { this.akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch { this.yok = true; return false; }
    if (this.kapat_) { for (const t of this.akis.getTracks()) t.stop(); return false; } this.yok = false; this.iz = this.akis.getAudioTracks()[0]; this.iz.enabled = false; this.iz.onended = () => { this.iz = null; }; for (const x of this.p.values()) x.v?.sender.replaceTrack(this.iz).catch(() => {}); this.kurBen(); return true;
  }
  kurBen() { const c = this.A.ses.c; if (!c || !this.akis || this.an) return; this.kay = c.createMediaStreamSource(this.akis); this.an = c.createAnalyser(); this.an.fftSize = 512; this.kay.connect(this.an); }
  // ---- bağlantı: küçük numara teklif eder; sinyal oda üzerinden gider ----
  esler(L) { for (const i of L) if (i !== this.ben && !this.p.has(i)) this.esYap(i); for (const i of [...this.p.keys()]) if (!L.includes(i)) this.birak(i); }
  esYap(i) {
    if (!window.RTCPeerConnection) return null; const pc = new RTCPeerConnection({ iceServers: buzlar() }), x = { pc, bek: [], duz: 0, guc: 0 }; this.p.set(i, x); pc.onicecandidate = e => { if (e.candidate) this.A.sinyal(i, { b: e.candidate.toJSON() }); }; pc.ontrack = e => { x.akis = new MediaStream([e.track]); this.sesKur(x); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && this.p.get(i) === x && this.ben < i) { this.birak(i); setTimeout(() => { if (!this.p.has(i) && !this.kapat_) this.esYap(i); }, 2000); } }; if (this.ben < i) { x.v = pc.addTransceiver('audio', { direction: 'sendrecv' }); if (this.iz) x.v.sender.replaceTrack(this.iz).catch(() => {}); this.teklif(i, x); } return x;
  }
  async teklif(i, x) { try { await x.pc.setLocalDescription(await x.pc.createOffer()); this.A.sinyal(i, { s: { type: x.pc.localDescription.type, sdp: x.pc.localDescription.sdp } }); } catch { /* konuşmasız sürer */ } }
  async sinyalAl(i, v) {
    if (!v || this.kapat_) return; let x = this.p.get(i); try {
      if (v.s?.type === 'offer') { if (x) this.birak(i); x = this.esYap(i); await x.pc.setRemoteDescription(v.s); x.v = x.pc.getTransceivers()[0]; if (x.v) { x.v.direction = 'sendrecv'; if (this.iz) await x.v.sender.replaceTrack(this.iz); } await x.pc.setLocalDescription(await x.pc.createAnswer()); this.A.sinyal(i, { s: { type: 'answer', sdp: x.pc.localDescription.sdp } }); }
      else if (v.s?.type === 'answer' && x) await x.pc.setRemoteDescription(v.s); else if (v.b) { if (!x) return; if (!x.pc.remoteDescription) { x.bek.push(v.b); return; } await x.pc.addIceCandidate(v.b); }
      if (v.s) for (const b of x.bek.splice(0)) await x.pc.addIceCandidate(b); } catch (e) { console.info('[proxima] konuşma sinyali', e.message); }
  }
  birak(i) { const x = this.p.get(i); if (!x) return; this.p.delete(i); x.pc.onconnectionstatechange = null; x.pc.close(); if (x.el) x.el.srcObject = null; for (const n of x.dugum ?? []) try { n.disconnect(); n.stop?.(); } catch { /* */ } }
  sesKur(x) {
    const c = this.A.ses.c; if (!c || !x.akis || x.g) return; x.el = new Audio(); x.el.muted = true; x.el.srcObject = x.akis; x.el.play?.().catch(() => {}); // Chrome uzak akışı ancak bir öğeye bağlıyken işler
    const k = c.createMediaStreamSource(x.akis), an = x.an = c.createAnalyser(); an.fftSize = 512; const F = (t, f, q) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; if (q) n.Q.value = q; return n; }, G = v => { const g = c.createGain(); g.gain.value = v; return g; };
    x.bog = F('lowpass', 18000); x.g = G(0); x.pan = c.createStereoPanner(); k.connect(an); k.connect(x.bog).connect(x.g).connect(x.pan).connect(this.A.ses.ana);
    const egri = new Float32Array(257); for (let i = 0; i < 257; i++) egri[i] = Math.tanh((i / 128 - 1) * 4) * .55; const ws = c.createWaveShaper(); ws.curve = egri; x.tg = G(0); x.cz = G(0); const cs = c.createBufferSource(); cs.buffer = this.cizirti(c); cs.loop = true; const bp = F('bandpass', 2400, .7); k.connect(F('highpass', 520)).connect(F('lowpass', 2600)).connect(ws).connect(x.tg).connect(this.A.ses.ana); cs.connect(bp).connect(x.cz).connect(this.A.ses.ana); cs.start(); x.dugum = [k, cs, bp, ws, x.g, x.tg, x.cz, x.pan];
  }
  cizirti(c) { if (this.cb) return this.cb; const b = this.cb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .004 ? 1 : .35); return b; }
  olc(an) { const d = (this.tmp ??= new Float32Array(512)); an.getFloatTimeDomainData(d); let t = 0; for (const v of d) t += v * v; return Math.sqrt(t / d.length); }
  /** Karede bir. O yoksa (lobi) herkes eşit duyulur. true dönerse oyuncu bağırdı. */
  kare(O, dt) {
    const ses = this.A.ses, c = ses.c, ay = this.A.ay; if (!c) return false; this.kurBen(); const acik = this.iz && (ay.mik === 'acik' || ay.mik === 'bas' && this.bas); if (this.iz && this.iz.enabled !== !!acik) this.iz.enabled = !!acik; const ham = acik && this.an ? this.olc(this.an) : 0; this.duzey += (ham - this.duzey) * Math.min(1, dt * 14);
    const t = c.currentTime, ben = O?.s.oy[this.ben]; for (const [i, x] of this.p) { this.sesKur(x); if (!x.g) continue; const o = O?.s.oy[i], d = O ? duyma(O, ben, o) : { guc: .9, bogukluk: 0, telsiz: false }, v = this.sus.has(i) ? 0 : ay.konusma; x.duz += (this.olc(x.an) - x.duz) * Math.min(1, dt * 14); x.guc = d.guc * (this.sus.has(i) ? 0 : 1); x.telsiz = d.telsiz;
      const e = 1.35 * v; x.g.gain.setTargetAtTime(d.telsiz ? 0 : d.guc * e, t, .06); x.bog.frequency.setTargetAtTime(18000 * (420 / 18000) ** Math.min(1, d.bogukluk), t, .08); x.tg.gain.setTargetAtTime(d.telsiz ? d.guc * e : 0, t, .04); x.cz.gain.setTargetAtTime(d.telsiz && x.duz > .008 ? .05 * v : 0, t, .05); x.pan.pan.setTargetAtTime(d.telsiz || !o ? 0 : ses.kazanc([o.p[0], o.p[1] + 1.1, o.p[2]], 99)[1] * .8, t, .06); }
    if (!ay.bagirma || !O || ham < BAGIR) { this.bagT = 0; return false; } this.bagT += dt; return this.bagT > BAGIR_SURE;
  }
  konusuyor(i) { if (i === this.ben) return this.duzey > .012 ? this.duzey : 0; const x = this.p.get(i); return x && x.duz > .012 && x.guc > .02 ? x.duz : 0; }
  sustur(i) { if (this.sus.has(i)) this.sus.delete(i); else this.sus.add(i); return this.sus.has(i); }
  kapat() { this.kapat_ = true; for (const i of [...this.p.keys()]) this.birak(i); for (const t of this.akis?.getTracks() ?? []) t.stop(); this.kay?.disconnect(); this.iz = null; }
}

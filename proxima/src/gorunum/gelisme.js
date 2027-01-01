// Geminin gözle görünen değişimi: fidan (5 evre), sera yatakları, takılan yenilikler, atılan bölüm, köprüdeki yıldız haritası. Yalnız okur.
import * as T from 'three';
import { dilAd } from '../metin.js';
import { gelYer } from '../cekirdek/gelisim.js';
import { depoYeri, fidanYeri, yatakYeri } from '../cekirdek/sera.js';
import { ekranCiz, EW, EH } from './tablet.js';
import { Yama } from './doku.js';
const D = T.MathUtils.damp, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = (c, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: .7, ...x });
const kutu = (k, m, w, h, d, x, y, z) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; k.add(q); return q; };
/** Fidan: bütün evreler bir grupta, yalnız şimdiki görünür. */
export function fidanYap(S) {
  const g = new T.Group(), G = S.G.fidan; g.userData.evre = [0, 1, 2, 3, 4].map(i => { let n = null; G?.scene.traverse(q => { if (q.name === 'Fidan_' + i) n ??= q; }); let k; if (n) { k = n.clone(true); k.position.set(0, 0, 0); } else { k = new T.Group(); const s = new T.Mesh(new T.CylinderGeometry(.11, .085, .17, 16), M(0xb4532a)); s.position.y = .085; k.add(s); for (let j = 0; j < 2 + i * 2; j++) { const y = new T.Mesh(new T.SphereGeometry(.05 + i * .012, 8, 6), M(0x5f9a45)); y.scale.set(1, .35, 1.6); y.position.set(Math.cos(j * 2.4) * .07, .25 + j * .05, Math.sin(j * 2.4) * .07); k.add(y); } } k.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); g.add(k); return k; }); return g;
}
export function fidanEvre(g, F) { if (!g.userData.evre) return; const e = F?.evre ?? 0; g.userData.evre.forEach((k, i) => { k.visible = i === e; }); g.rotation.z = F && F.can < 40 ? .22 : 0; }

export class Gelisme {
  constructor(S) {
    this.S = S; this.t = 0; const g = S.G.gelisim; this.d = {}; g?.scene.traverse(n => { if (/^Gel_/.test(n.name)) this.d[n.name] ??= n; }); this.ic = {}; this.dis = {}; this.yat = [];
    // fidan askısı: raf, kuşak, büyütme lambası
    const A = this.aski = new T.Group(), mt = M(0x3c4a4a, { metalness: .5, roughness: .5 }), tu = M(0xc85a26, { metalness: .3 }); kutu(A, mt, .5, .05, .46, 0, -.03, 0); kutu(A, mt, .07, .9, .07, -.3, .4, 0); kutu(A, tu, .5, .035, .035, 0, .1, .2); kutu(A, tu, .5, .035, .035, 0, .1, -.2); const lm = this.lamba = M(0x332a18, { emissive: 0xffc27a, emissiveIntensity: 2 }); kutu(A, mt, .34, .05, .26, -.1, .96, 0); kutu(A, lm, .28, .02, .2, -.1, .93, 0).castShadow = false; S.ic.add(A);
    this.fidan = fidanYap(S); S.ic.add(this.fidan); this.kurK = new T.Group(); this.kurM = new T.MeshBasicMaterial({ color: 0xffb054, wireframe: true, transparent: true, opacity: .5 }); this.kurK.add(new T.Mesh(new T.BoxGeometry(.9, .9, .9, 2, 2, 2), this.kurM)); S.ic.add(this.kurK); this.harita();
  }
  /** Köprüdeki büyük yıldız haritası: tabletin ROTA sayfası, duvarda. */
  harita() { const c = document.createElement('canvas'); c.width = EW; c.height = EH; this.hx = c.getContext('2d'); const t = this.hT = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const g = this.har = new T.Group(); kutu(g, M(0x2a3436, { metalness: .5 }), 1.72, 1.24, .06, 0, 0, -.045); const p = new T.Mesh(new T.PlaneGeometry(1.6, 1.12), new T.MeshBasicMaterial({ map: t, color: new T.Color(.86, .86, .86) })); g.add(p); g.position.set(-3.55, 1.95, -28.0); g.rotation.set(0, .78, 0); this.S.ic.add(g); this.hSon = -9; }
  haritaCiz(O, bilgi) { const s = O.s; if (!this.har.visible || Math.abs(s.t - this.hSon) < .4 && s.t >= this.hSon) return; this.hSon = s.t; ekranCiz(this.hx, O, { i: -1, tablet: { pil: 100, kir: false } }, 0, { ad: bilgi?.ad, renk: bilgi?.renk, ben: null, duvar: true }); this.hT.needsUpdate = true; void dilAd; }
  /** Bir yeniliğin parçaları: modelden, yoksa etiketli sade kutu. */
  parca(O, id, dis) {
    const L = dis ? this.dis : this.ic; if (L[id] !== undefined) return L[id]; const ad = 'Gel_' + id + (dis ? '_dis' : ''), n = this.d[ad], J = O.V.gelModel?.[id]?.[dis ? 'dis' : 'ic']; let g = null; if (n) { g = n.clone(true); void J; /* düğüm yerinde gelir */ g.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); }
    else if (!dis && !this.S.G.gelisim) { const y = gelYer(O, id); g = new T.Group(); kutu(g, M(0xc85a26), .5, .6, .4, 0, 0, 0); g.position.set(...y.p); } if (g) { (dis ? this.S.dis : this.S.ic).add(g); } return (L[id] = g);
  }
  guncelle(O, dt, a) {
    const S = this.S, s = O.s, F = s.fidan; if (!F) return; this.t += dt; const Y = fidanYeri(O), ask = F.hal === 'askida' || F.hal === 'oldu', sera = !!s.gel?.sera; this.aski.visible = !sera && S.odaVar(-22.7); this.aski.position.set(...fidanYeri(O).p); this.lamba.emissiveIntensity = s.isikVar ? 2 : .05;
    this.fidan.visible = F.hal === 'askida' && S.odaVar(Y.p[2]); if (this.fidan.visible) { this.fidan.position.set(...Y.p); const b = F.b !== undefined ? 1 + .25 * (F.b * 5 % 1) * .4 : 1; this.fidan.scale.setScalar(1.15 * b); fidanEvre(this.fidan, F); this.fidan.rotation.y = .4 + Math.sin(this.t * .6) * .03; } void ask;
    // sera yatakları
    (s.sera ?? []).forEach((q, i) => { let y = this.yat[i]; if (!y) { y = this.yat[i] = { g: new T.Group(), L: [], b: [] }; const ye = M(0x6fae4a, { side: T.DoubleSide }), kz = M(0xd9532f), bc = M(0x1c120a); for (let j = 0; j < 14; j++) { const b = new T.Mesh(new T.SphereGeometry(.07, 7, 5), ye); b.scale.set(1, .3, 1.7); const a = j * 2.4, u = .06 * Math.sqrt(j) * 1.3; b.position.set(Math.cos(a) * u, .1 + (j % 5) * .045, Math.sin(a) * u * 1.5); b.rotation.set(.5, a, 0); y.g.add(b); y.L.push(b); } for (let j = 0; j < 4; j++) { const b = new T.Mesh(new T.SphereGeometry(.055, 10, 8), kz); b.position.set(Math.cos(j * 1.7) * .15, .2 + j * .03, Math.sin(j * 1.7) * .2); y.g.add(b); y.b.push(b); } y.bc = []; for (let j = 0; j < 9; j++) { const b = new T.Mesh(new T.SphereGeometry(.018, 5, 4), bc); y.g.add(b); y.bc.push(b); } S.ic.add(y.g); } const p = yatakYeri(O, i); y.g.visible = sera && S.odaVar(p[2]); if (!y.g.visible) return; y.g.position.set(...p); y.L.forEach((b, j) => { b.visible = !!q.ek && j < 2 + q.b * 12; }); const k = .45 + q.b * .75; y.g.scale.set(k, k * (q.su <= 0 ? .6 : 1), k); y.b.forEach(b => { b.visible = !!q.ek && q.b >= 1; }); y.bc.forEach((b, j) => { b.visible = q.bocek > j / 9; if (b.visible) b.position.set(Math.cos(this.t * 2 + j * 4) * .2, .2 + .08 * Math.sin(this.t * 5 + j), Math.sin(this.t * 1.7 + j * 3) * .24); }); });
    for (let i = (s.sera ?? []).length; i < this.yat.length; i++) if (this.yat[i]) this.yat[i].g.visible = false;
    // yenilikler: kurulurken yükselir, kurulunca yerinde
    const L = Object.keys(O.V.gelisim.liste), B = s.insa; for (const id of L) { const var_ = !!s.gel?.[id], kur = B?.id === id; if (!var_ && !kur && !this.ic[id] && !this.dis[id]) continue; const g = this.parca(O, id, false), q = this.parca(O, id, true), h = var_ ? 1 : kur ? .15 + .8 * B.t : 0; if (g) { g.userData.h = D(g.userData.h ?? h, h, 9, dt); g.visible = g.userData.h > .02 && (!kur || B.t > 0 || var_) && S.odaVar(g.position.z); g.scale.setScalar(Math.max(.02, g.userData.h));  } if (q) q.visible = var_; }
    this.kurK.visible = !!B; if (B) { const y = gelYer(O, B.id); this.kurK.position.set(...y.p); const e = .8 + .08 * Math.sin(this.t * 4); this.kurK.scale.setScalar(e); this.kurK.rotation.y = this.t * .5; this.kurM.opacity = .25 + .3 * (1 - B.t); }
    { const v = this.dis.halka && (this.vol ??= this.dis.halka.getObjectByName('Gel_halka_volan')) || this.ic.halka && (this.vol ??= this.ic.halka.getObjectByName('Gel_halka_volan')); if (v) v.rotation.z += dt * .6 * s.g; }
    this.bolum(O, dt); this.har.visible = S.odaVar(-28); this.haritaCiz(O, a);
  }
  /** Atılan bölüm: oda gizlenir, koridor tüp olur, panel tüpün duvarına taşınır. */
  bolum(O, dt) {
    const S = this.S, id = O.s.atilan; if (S.gemi.atik !== (id ?? null)) { S.gemi.atik = id ?? null; if (this.tup) { for (const [n, p, k] of this.tup.tasi) { p.add(n); n.position.copy(k); } S.ic.remove(this.tup.g); this.tup = null; } if (id && id !== 'kargo') this.tupYap(O, id); if (id) this.uc = { t: 0, id }; }
    if (this.uc) { this.uc.t += dt; const at_ = S.G.gelisim?.scene.getObjectByName('Atik_' + this.uc.id); if (at_ && this.ucA !== this.uc.id) { this.ucA = this.uc.id; if (this.ucM) this.ucM.parent?.remove(this.ucM); this.ucM = at_.clone(true); this.ucM.visible = true; } const m = (this.ucM ??= (() => { const g = new T.Group(); kutu(g, M(0x8a8f8c, { metalness: .4 }), 7, 5, 9, 0, 0, 0); kutu(g, M(0xc85a26), 7.1, 1, 9.1, 0, .6, 0); return g; })()), t = this.uc.t, dis = S.sahnesi(O.s.oy[S.benI]) === S.dis; if (m.parent !== (dis ? S.dis : S.ic)) (dis ? S.dis : S.ic).add(m); m.visible = t < 40; m.position.set(-9 - t * 2.2, -3 - t * .5, 6 + t * 5); m.rotation.set(t * .1, t * .16, t * .07); if (t > 40) this.uc = null; } else if (this.ucM) this.ucM.visible = false;
  }
  tupYap(O, id) {
    const S = this.S, o = O.h.odalar.find(o => o.id === id), L = o.b - o.a, z = (o.a + o.b) / 2, g = new T.Group(), tx = Yama.kapi(), dv = M(0x59676a, { metalness: .45, roughness: .6, side: T.DoubleSide }), uy = new T.MeshStandardMaterial({ map: tx, roughness: .6 }), ze = M(0x2f3a3c, { metalness: .5 }); kutu(g, ze, 2.9, .12, L, 0, -.06, z); kutu(g, dv, 2.9, .12, L, 0, 2.62, z); const sh = new T.Shape([[-L / 2, -.06], [L / 2, -.06], [L / 2, 2.62], [-L / 2, 2.62]].map(q => new T.Vector2(...q))), N = Math.floor(L / 2), pz = i => -L / 2 + 1 + i * 2; for (let i = 0; i < N; i++) { const h = new T.Path(); h.absarc(pz(i), 1.45, .3, 0, Math.PI * 2); sh.holes.push(h); } const dg = new T.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: false, curveSegments: 20 }); for (const x of [-1, 1]) { const d = new T.Mesh(dg, dv); d.rotation.y = Math.PI / 2; d.position.set(x * 1.43 - .045, 0, z); d.castShadow = d.receiveShadow = true; g.add(d); for (let i = 0; i < N; i++) { const r = new T.Mesh(new T.TorusGeometry(.32, .045, 8, 24), M(0xc9b48a, { metalness: .6, roughness: .5 })); r.position.set(x * 1.37, 1.45, z - pz(i)); r.rotation.y = Math.PI / 2; g.add(r); } } for (let i = 0; i <= L / 2; i++) { kutu(g, ze, 2.9, .1, .12, 0, 2.52, o.a + i * 2); for (const x of [-1, 1]) kutu(g, ze, .08, 2.6, .12, x * 1.37, 1.3, o.a + i * 2); } const sr = M(0x201810, { emissive: 0xffb070, emissiveIntensity: 2.2 }); for (const x of [-1, 1]) kutu(g, sr, .05, .05, L - .6, x * 1.2, 2.5, z).castShadow = false; for (const zz of [o.a + .16, o.b - .16]) kutu(g, uy, 2.7, .32, .05, 0, 2.3, zz); S.ic.add(g);
    const tasi = []; for (const k of Object.keys(O.V.harita.paneller)) { const p = O.V.harita.paneller[k], n = S.gemi.d['Panel_' + k]; if (!n || p[2] < o.a || p[2] > o.b) continue; tasi.push([n, n.parent, n.position.clone()]); g.add(n); n.position.set(Math.sign(p[0]) * 1.38, p[1], p[2]); } this.tup = { g, tasi };
  }
  /** Mutfak atılınca yemek sandığı geçitte. */
  depo(O) { return depoYeri(O); }
}
void V;

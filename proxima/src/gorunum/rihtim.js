// Rıhtımdaki yük: hayvanlar, uyuyan kapsülleri, kasalar; üstlerinde getirisi ve belası yazan etiket. Yalnız `s.ist.yuk` okur.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dilAd, m } from '../metin.js';
import { ADLAR } from '../metin-akis.js';
import { doluYer, yukPuan } from '../cekirdek/yuk.js';
import { Kisi } from './kisi.js';
import { hayvanGlb } from './hayvan/index.js';
import { fidanYap } from './gelisme.js';
import { birlestir } from './hafif.js';
const D = T.MathUtils.damp, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = (c, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: .7, ...x });
const KOYU = 0x2f3a3c, GOVDE = 0x8b9087;
/** Renkli kutular tek çizimde: [renk, en, boy, derinlik, x, y, z]. */
const yigin = (P, mt) => { const c = new T.Color(), L = P.map(([r, w, h, d, x, y, z]) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); c.set(r); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g; }), q = new T.Mesh(mergeGeometries(L), mt); q.castShadow = q.receiveShadow = true; return q; };
const RENK = { yakit: 0xc4322a, yiyecek: 0x6f9a3a, tohum: 0x2f8f86, parca: 0xc88a2a }, KLIP = { inek: 'idle', tavuk: 'peck', maymun: 'idle', kedi: 'sit', kopek: 'sit' }, BOY = { agac: .9, inek: 2.05, tavuk: .95, maymun: 1.35, kedi: .85, kopek: 1.15, yolcu: 1.5 }, SIMGE = { yakit: ['yakit_bidonu', 1.7], parca: ['parca_kutusu', 1.25], tohum: ['tohum_kapsulu', 1.2], yiyecek: ['konserve', 2.2] };
export class Rihtim {
  constructor(S, sahne) { this.S = S; this.s = sahne; this.L = new Map(); this.mt = { renkli: M(0xffffff, { vertexColors: true, roughness: .6, metalness: .12 }) }; this.v = V(); }
  yap(O, y) {
    const S = this.S, g = new T.Group(), h = { g, k: null, kay: V() }, t = y.tur, mt = this.mt;
    if (t === 'agac') { const f = fidanYap(S); f.scale.setScalar(1.15); f.userData.evre.forEach((e, i) => { e.visible = i === 0; }); g.add(f); }
    else if (t === 'yolcu') { const P = [[KOYU, .78, .14, 2.05, 0, .16, 0], [GOVDE, .82, .26, 2.1, 0, .36, 0], [GOVDE, .82, .34, .5, 0, .62, -.8], [GOVDE, .82, .2, .16, 0, .56, .98], [0xc85a26, .84, .07, 2.12, 0, .33, 0], [0x8ff08a, .1, .05, .02, .22, .66, -.54]]; for (const x of [-.3, .3]) for (const z of [-.8, .8]) P.push([KOYU, .07, .2, .2, x, .1, z]); g.add(yigin(P, mt.renkli)); if (S.G.yolcu) { const k = h.k = new Kisi('yolcu', S.G.yolcu, g, { kopya: true }); S.pijama(k, y.no); k.kok.scale.multiplyScalar(.96); k.oynat('lie_sleep', { bas: y.no * .7 }); k.kok.position.set(0, .5, .05); for (const q of k.mesh) q.castShadow = false; } }
    else if (RENK[t]) { g.add(yigin([[0x8a6238, .7, .5, .55, 0, .27, 0], [0x5a3d22, .07, .54, .59, -.33, .27, 0], [0x5a3d22, .07, .54, .59, .33, .27, 0], [RENK[t], .72, .1, .57, 0, .3, 0]], mt.renkli)); const [ad, b] = SIMGE[t], n = S.esyaT[ad]; if (n) for (let i = 0; i < (t === 'yiyecek' ? 3 : 1); i++) { const q = n.clone(true); q.scale.setScalar(b); q.position.set(t === 'yiyecek' ? (i - 1) * .2 : 0, .52 + (S.boylar[ad]?.[1] ?? .1) * b * (t === 'tohum' ? 0 : .95), 0); q.rotation.y = .5 + i; g.add(q); } birlestir(g); }
    else { const M_ = t === 'inek' ? S.G.inek : hayvanGlb(t); if (M_) { const k = h.k = new Kisi(t, M_, g, { kopya: true }); k.oynat(KLIP[t], { yedek: ['idle'], bas: y.p[0] % 1 }); if (k.d.KabloDemeti) k.d.KabloDemeti.visible = false; } }
    g.position.set(...y.p); g.rotation.y = y.yaw; this.s.add(g); if (t !== 'agac') { h.et = this.etiket(O, y); this.s.add(h.et); } return h;
  }
  etiket(O, y) { const c = document.createElement('canvas'); c.width = 512; c.height = 232; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false, color: 0xdddddd })); s.scale.set(1.32, .6, 1); s.userData = { c, t, y: { ...y }, d: '' }; s.renderOrder = 6; this.ciz(O, s); return s; }
  /** Etiket: adı, kaç yer, getirisi (yeşil), belası (kırmızı). */
  ciz(O, s) {
    const { c, t, y } = s.userData; s.userData.d = dilAd(); const x = c.getContext('2d'), w = 512, h = 232, T_ = O.V.yuk.tur[y.tur], pu = yukPuan(O, y); x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(8,30,38,.9)'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 22); x.fill(); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#f4e7cf'; x.font = '800 44px Arial'; x.fillText(y.no ? ADLAR[y.no - 1] : m('yk_' + y.tur), 26, 42, w - 190); x.textAlign = 'right'; x.fillStyle = '#ffb054'; x.font = '800 34px Arial'; x.fillText(m('yk_yer', { n: T_.yer }), w - 24, 42, 150); x.textAlign = 'left';
    x.font = '700 32px Arial'; if (y.huy) { x.fillStyle = '#d9cdb6'; x.fillText(m('h_' + y.huy), 26, 92, w - 52); } x.fillStyle = '#8fe08a'; x.fillText('+ ' + m('yg_' + y.tur) + (pu ? ', ' + m('yk_puan', { n: pu }) : ''), 26, y.huy ? 140 : 110, w - 52); x.fillStyle = '#ff8a70'; x.fillText('− ' + m(y.huy ? 'yb_' + y.huy : RENK[y.tur] ? 'yb_mal' : 'yb_' + y.tur), 26, y.huy ? 190 : 172, w - 52); t.needsUpdate = true;
  }
  guncelle(O, o, dt, kam) {
    const Y = O.s.ist?.yuk ?? []; for (const [id, h] of this.L) if (!Y.some(y => y.id === id)) { this.s.remove(h.g); if (h.et) { this.s.remove(h.et); h.et.material.map.dispose(); h.et.material.dispose(); } this.L.delete(id); } const kp = kam.position, ben = this.S.benI ?? 0;
    this.ipA = false; for (const y of Y) {
      let h = this.L.get(y.id); if (!h) { if (!O.V.yuk || ['tavuk', 'maymun', 'kedi', 'kopek'].includes(y.tur) && !hayvanGlb(y.tur)) continue; h = this.yap(O, y); this.L.set(y.id, h); } const g = h.g, agir = O.V.yuk.tur[y.tur].kg === 2, u = Math.hypot(y.p[0] - kp.x, y.p[2] - kp.z);
      if (y.kim != null) { const b = y.kim === ben && this.S.fpYaw != null, w = b ? this.S.fpYaw : null; if (b) { const e = y.tur === 'inek' ? -1.75 : agir ? 1.7 : y.tur === 'agac' ? .5 : .72; this.v.set(kp.x - Math.sin(w) * e, agir ? 0 : kp.y - (y.tur === 'agac' ? .5 : y.tur === 'tavuk' || y.tur === 'kedi' ? .62 : .82), kp.z - Math.cos(w) * e); g.position.lerp(this.v, Math.min(1, dt * 22)); g.rotation.y = w + (y.tur === 'inek' ? Math.PI : agir ? 0 : Math.PI + .3); } else { const q = this.S.oyD?.(y.kim)?.b, k = q?.kok.position; if (k && !agir) this.v.set(k.x + Math.sin(q.kok.rotation.y) * .48, k.y + .5, k.z + Math.cos(q.kok.rotation.y) * .48); else this.v.set(...y.p); g.position.lerp(this.v, Math.min(1, dt * 18)); g.rotation.y = (y.yaw ?? 0) + (y.tur === 'inek' ? 0 : Math.PI); } }
      else { const l = y.v ? 26 : 12; g.position.set(D(g.position.x, y.p[0], l, dt), D(g.position.y, y.p[1], l, dt), D(g.position.z, y.p[2], l, dt)); if (y.v && !agir && y.p[1] > .1) g.rotation.y += dt * 5; } const on = u < 12; g.visible = on || y.tur === 'inek' || y.tur === 'yolcu'; if (h.k && y.tur === 'yolcu') h.k.kok.visible = u < 13; if (h.k) h.k.hafif(u < 3 ? 0 : u < 5.5 ? 1 : 2); if (h.k && g.visible && (u < 9 || (this.n = (this.n ?? 0) + 1) % 4 === 0)) { const yur = y.tur === 'inek' && y.kim != null; h.k.oynat(yur ? 'walk' : y.tur === 'yolcu' ? 'lie_sleep' : y.kim != null && y.tur !== 'inek' ? 'held' : KLIP[y.tur], { yedek: ['idle'], gecis: .2 }); h.k.guncelle(u < 9 ? dt : dt * 4); }
      if (y.tur === 'inek' && y.kim != null && h.k) { const q = this.S.oyD?.(y.kim)?.b; if (q) { h.k.dunya('Bas', this.v); q.dunya('El_R', this.v2 ??= V()); if (!this.ip) { this.ip = new T.Line(new T.BufferGeometry().setFromPoints(Array.from({ length: 12 }, () => V())), new T.LineBasicMaterial({ color: 0xd8b07a })); this.ip.frustumCulled = false; this.s.add(this.ip); } const P = this.ip.geometry.attributes.position; for (let i = 0; i < 12; i++) { const e = i / 11; P.setXYZ(i, this.v.x + (this.v2.x - this.v.x) * e, this.v.y + (this.v2.y - this.v.y) * e - Math.sin(e * Math.PI) * .25, this.v.z + (this.v2.z - this.v.z) * e); } P.needsUpdate = true; this.ipA = true; } }
      if (h.et) { const E = h.et; if (E.userData.d !== dilAd()) this.ciz(O, E); const ac = y.kim == null && u < 5.5 && o.yer === 'ist', yk = Math.max(0, Math.min(1, (5.5 - u) / 1.2)); E.visible = ac; if (ac) { E.position.set(g.position.x, g.position.y + (BOY[y.tur] ?? 1.05) + .3, g.position.z); E.material.opacity = yk; const b = .62 + .1 * Math.min(u, 5); E.scale.set(1.32 * b, .6 * b, 1); } }
    }
    if (this.ip) this.ip.visible = this.ipA;
  }
}
/** Salondaki tabela: on iki yer, dolanlar renkli; kim bindi. */
export function yerTabela(O, L) {
  const S = O.s.yukL ?? [], T_ = O.V.yuk.tur, top = O.V.yuk.sinir, dolu = doluYer(O), an = dilAd() + S.map(y => y.id).join(); if (L.d === an) return; L.d = an; const { x, w, h, t } = L; x.fillStyle = '#08222b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8772e'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#ffb054'; x.font = '800 54px Arial'; x.fillText(m('yu_sayac', { n: dolu, top }), 34, 60, w - 68); let i = 0; const R = { yolcu: '#9fd6d2', yakit: '#e8574a', yiyecek: '#9ac25a', tohum: '#4fb8ac', parca: '#e0a526' };
  const C = S.flatMap(y => Array(T_[y.tur].yer).fill(R[y.tur] ?? '#f0a06a')); for (; i < top; i++) { const a = 36 + i % 6 * 75, b = 104 + Math.floor(i / 6) * 75; x.fillStyle = C[i] ?? '#123842'; x.beginPath(); x.roundRect(a, b, 64, 64, 10); x.fill(); } x.font = '700 29px Arial'; S.slice(-10).forEach((y, i) => { x.fillStyle = R[y.tur] ?? '#f0a06a'; x.fillText((y.no ? ADLAR[y.no - 1] + (y.huy ? ', ' + m('h_' + y.huy) : '') : m('yk_' + y.tur)), 36, 284 + i * 34, w - 72); }); t.needsUpdate = true;
}

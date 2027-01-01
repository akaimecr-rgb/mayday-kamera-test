// Birinci şahıs kolları: mürettebat/yolcu modelinin kol üçgenleri + iki kemikli kol çözümü (IK) + parmak kavraması.
// Bütün yerler "görüş uzayı"ndadır: kamera (0,0,0), -Z ileri, +X sağ, metre.
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), M4 = () => new T.Matrix4();
export const KO = .8; // kolların küçültmesi: eldiven eşyayı yutmasın, kol kadraja girsin
const KOL = /^(UstKol|DirsekAra|OnKol|OnKolBur|Bilek|El|Basparmak\d|Isaret\d|Orta\d|Yuzuk\d|Serce\d)_[RL]$/, BAS = /^(Bas|KaskKemik)$/;
const AYRIK = new WeakMap();
/** Kemik ağırlığına göre üçgenleri ayırır: kol, baş, gerisi. Köşe verisi paylaşılır. */
export function ayir(m) {
  let y = AYRIK.get(m.geometry); if (y) return y; const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, tur = m.skeleton.bones.map(b => (KOL.test(b.name) ? 1 : BAS.test(b.name) ? 2 : 0)), N = si.count, k = new Uint8Array(N);
  for (let i = 0; i < N; i++) { let e = -1, a = 0; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > e) { e = w; a = si.getComponent(i, j); } } k[i] = tur[a]; }
  const L = [[], [], []], I = g.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2), q = k[a] === 1 || k[b] === 1 || k[c] === 1 ? 1 : k[a] === 2 || k[b] === 2 || k[c] === 2 ? 2 : 0; L[q].push(a, b, c); }
  const yap = ix => { if (!ix.length) return null; const q = new T.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(ix); q.boundingBox = g.boundingBox; q.boundingSphere = g.boundingSphere ?? new T.Sphere(V(), 3); return q; }; y = { kol: yap(L[1]), govde: yap(L[0]) }; AYRIK.set(g, y); return y;
}
/** Dik üçlü: F parmak yönü, N avuç yönü. */
const taban = (F, N) => { const f = V().copy(F).normalize(), n = V().copy(N).addScaledVector(f, -f.dot(N)).normalize(); return M4().makeBasis(f, n, V().crossVectors(f, n)); };
const cer = (M, q = Q()) => q.setFromRotationMatrix(M), PAR = ['Isaret', 'Orta', 'Yuzuk', 'Serce'];
const cev = v => V(-v.x, v.y, -v.z), kq = (q, o) => o.set(-q.x, q.y, -q.z, q.w); // model (+Z'ye bakar) ↔ görüş: Y çevresinde yarım tur
export class Kollar {
  constructor(sahne, kaynak) {
    const k = this.kok = clone(sahne); k.rotation.set(0, Math.PI, 0); k.scale.setScalar(KO); k.position.set(0, 0, 0); this.d = {}; this.mesh = []; const at = []; k.traverse(n => { if (n.name) this.d[n.name] ??= n; if (n.isMesh) at.push(n); });
    for (const m of at) { const g = m.isSkinnedMesh && ayir(m).kol; if (!g) { m.parent.remove(m); continue; } m.skeleton.pose(); m.geometry = g; m.morphTargetInfluences = undefined; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.visible = true; m.renderOrder = 0; if (!/^(Tulum|Pijama)$/.test(m.material.name)) { m.material = m.material.clone(); m.material.color.multiplyScalar(kaynak === 'yolcu' ? .72 : 1.05); } this.mesh.push(m); } this.kaynak = kaynak;
    const d = this.d, topla = n => { const p = V(); for (; n && n !== k; n = n.parent) p.add(n.position); return p; }; this.y = {};
    for (const s of ['R', 'L']) {
      const u = d['UstKol_' + s], o = d['OnKol_' + s], b = d['Bilek_' + s], du = o.position.clone(), df = b.position.clone(), is = d['Isaret1_' + s].position, se = d['Serce1_' + s].position, F = V().add(is).add(se).multiplyScalar(.5).normalize(), Tt = V().subVectors(is, se), N = V().crossVectors(Tt, F).normalize(); if (s === 'L') N.negate();
      const z = V(0, 0, 1), h1 = V().crossVectors(du, z).normalize(), h2 = V().crossVectors(df, z).normalize(), g0 = d['El_' + s].position.clone(), bt = d['Basparmak2_' + s].position.clone().normalize();
      const x = this.y[s] = { u, o, b, bur: d['OnKolBur_' + s], ara: d['DirsekAra_' + s], el: d['El_' + s], ust: topla(u.parent), l1: du.length(), l2: df.length(), o0: o.position.clone(), b0: b.position.clone(), bur0: d['OnKolBur_' + s].position.clone(), ara0: d['DirsekAra_' + s].position.clone(), Tu: M4().makeBasis(cev(du).normalize(), cev(h1), V().crossVectors(cev(du).normalize(), cev(h1))).transpose(), Tf: M4().makeBasis(cev(df).normalize(), cev(h2), V().crossVectors(cev(df).normalize(), cev(h2))).transpose(), Th: taban(cev(F), cev(N)).transpose(), G: cev(g0), f0: cev(df).normalize(), kiv: V().crossVectors(F, N).normalize(), bas1: V().crossVectors(bt, N).normalize(), bas2: F.clone().multiplyScalar(s === 'R' ? -1 : 1), par: PAR.map(p => [d[p + '1_' + s], d[p + '2_' + s]]), bp: [d['Basparmak1_' + s], d['Basparmak2_' + s]], omuz: V(s === 'R' ? .2 : -.2, -.3, .06), p: V(), q: Q(), g: [.3, .3, .3, .3, .2, .2, 0], dp: V(s === 'R' ? .2 : -.2, -.6, -.1), dunya: V() };
      if (d['OmuzAra_' + s]) x.oa = d['OmuzAra_' + s];
    }
  }
  /** Avuç yönelimi: F parmak yönü, N avucun baktığı yön. */
  yon(s, F, N, q = Q()) { return cer(taban(F, N).multiply(this.y[s].Th), q); }
  /** Eli koyar. p: kavrama ortası, q: yon() sonucu, g: [işaret1, işaret2, öteki1, öteki2, baş1, baş2, başYan] (radyan), dirsek: dirseğin çekildiği yön. */
  koy(s, p, q, g, dirsek) {
    const y = this.y[s], w = V().copy(y.G).applyQuaternion(q).negate().addScaledVector(p, 1 / KO), S = V().copy(y.omuz).multiplyScalar(1 / KO), d = V().subVectors(w, S), D = Math.max(.05, d.length()), kat = Math.max(1, Math.min(2.2, D / ((y.l1 + y.l2) * .985))), a = y.l1 * kat, b = y.l2 * kat; d.normalize(); const P = V().copy(dirsek ?? V(s === 'R' ? .55 : -.55, -1, .25)); P.addScaledVector(d, -P.dot(d)).normalize();
    const DD = Math.min(D, (a + b) * .999), ca = Math.max(-1, Math.min(1, (a * a + DD * DD - b * b) / (2 * a * DD))), E = V().copy(S).addScaledVector(d, ca * a).addScaledVector(P, Math.sqrt(1 - ca * ca) * a), h = V().crossVectors(P, d).normalize(), dU = V().subVectors(E, S).normalize(), dF = V().subVectors(w, E).normalize();
    const qU = cer(M4().makeBasis(dU, h, V().crossVectors(dU, h)).multiply(y.Tu)), qF = cer(M4().makeBasis(dF, h, V().crossVectors(dF, h)).multiply(y.Tf)), ters = qF.clone().invert(), bag = ters.clone().multiply(q), yon = new T.Vector3(bag.x, bag.y, bag.z).dot(y.f0), tw = new T.Quaternion(y.f0.x * yon, y.f0.y * yon, y.f0.z * yon, bag.w); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); tw.normalize();
    y.u.position.set(-S.x, S.y, -S.z).sub(y.ust); kq(qU, y.u.quaternion); const qo = qU.clone().invert().multiply(qF); kq(qo, y.o.quaternion); y.o.position.copy(y.o0).multiplyScalar(kat); if (y.ara) { y.ara.position.copy(y.ara0).multiplyScalar(kat); y.ara.quaternion.identity().slerp(y.o.quaternion, .5); }
    if (y.oa) { y.oa.position.copy(y.u.position); y.oa.quaternion.copy(y.u.quaternion); } y.bur.position.copy(y.bur0).multiplyScalar(kat); kq(Q().slerp(tw, .55), y.bur.quaternion); y.b.position.copy(y.b0).multiplyScalar(kat); kq(bag, y.b.quaternion);
    y.par.forEach(([n1, n2], i) => { const k = i ? 2 : 0, e = i > 1 ? 1 + (i - 1) * .06 : 1; n1.quaternion.setFromAxisAngle(y.kiv, g[k] * e); n2.quaternion.setFromAxisAngle(y.kiv, g[k + 1] * e); }); y.bp[0].quaternion.setFromAxisAngle(y.bas1, g[4]).premultiply(Q().setFromAxisAngle(y.bas2, g[6] ?? 0)); y.bp[1].quaternion.setFromAxisAngle(y.bas1, g[5]);
  }
}

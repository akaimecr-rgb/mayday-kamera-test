// Gemi içi: modeli bağlar (kapaklar, şalterler, kollar, kapsüller, lambalar), odaların ışığını yönetir.
import * as T from 'three';
import { Yama } from './doku.js';
import { birlestir, gorunenOdalar, seyrelt } from './hafif.js';
const OYNAR = /^(Panel_.*_(kapak|kablo|kopuk)|Salter_|Kol_motor|Kol_01|Kapsul_\d+_kapak|Kapi_|HalkaMotor_|Oksijen_pervane|Pil_gosterge)/;
const kis = T.MathUtils.clamp, D = T.MathUtils.damp;
export const SICAK = new T.Color('#FFB054'), ALARM = new T.Color('#FF2A1A'), SOGUK = new T.Color('#8fd0ff');
export class Gemi {
  constructor(g, H, sahne) {
    this.H = H; this.kok = new T.Group(); sahne.add(this.kok); this.d = {}; this.oda = {}; this.lamba = []; this.alarm = []; this.zorla = {}; this.t = 0; this.uzakL = {}; this.ufak = {};
    for (const o of H.odalar) this.oda[o.id] = { id: o.id, a: o.a, b: o.b, guc: 1, alarm: 0, mal: {} };
    if (g) { this.kok.add(g.scene); this.bagla(g.scene); } else this.gecici();
    this.kapilar(sahne); this.taban = {}; for (const k in this.d) { const n = this.d[k]; this.taban[k] = { p: n.position.clone(), q: n.quaternion.clone() }; }
    this.eur = new T.Euler(); this.qq = new T.Quaternion();
  }
  bagla(s) {
    const mz = new T.Vector3();
    s.traverse(n => {
      const ad = n.name; if (ad && !n.isMesh) this.d[ad] = n; else if (ad && !this.d[ad]) this.d[ad] = n;
      if (n.isMesh) {
        const m = n.material; n.castShadow = !/Cam|Lamba|Isik/.test(m.name); n.receiveShadow = true; n.getWorldPosition(mz); const od = this.odaBul(n);
        if (/^Lamba|Isik$|Ekran|Gosterge|Dugme/.test(m.name) && od) { const k = m.name; (od.mal[k] ??= Object.assign(m.clone(), { taban: m.emissiveIntensity || 1 })); n.material = od.mal[k]; }
        if (/Cam/.test(m.name)) { m.depthWrite = false; }
      }
      if (/^Lamba_/.test(ad) && !n.isMesh) { const p = n.getWorldPosition(new T.Vector3()), al = /alarm/.test(ad), od = this.odaBul(n); (al ? this.alarm : this.lamba).push({ n, p, oda: od, tavan: p.y > 3 }); }
    });
  }
  odaBul(n) { while (n) { const m = /^Oda_([a-z]+)$/.exec(n.name); if (m) return this.oda[m[1]]; n = n.parent; } return null; }
  gecici() { // model yokken: kutulardan basit gemi
    const M = c => new T.MeshStandardMaterial({ color: c, roughness: .8, side: T.BackSide });
    for (const o of this.H.odalar) { const b = new T.Mesh(new T.BoxGeometry(10, 3.6, o.b - o.a - .02), M(0x33454c)); b.position.set(0, 1.8, (o.a + o.b) / 2); b.receiveShadow = true; this.kok.add(b); for (const z of [.25, .75]) this.lamba.push({ p: new T.Vector3(0, 3.4, o.a + (o.b - o.a) * z), oda: this.oda[o.id], tavan: true }); this.alarm.push({ p: new T.Vector3(4.5, 2.6, (o.a + o.b) / 2), oda: this.oda[o.id] }); }
    for (const k of this.H.kutular) { const m = new T.Mesh(new T.BoxGeometry(...k.h.map(x => x * 2)), new T.MeshStandardMaterial({ color: 0x4A5054, roughness: .8 })); m.position.set(...k.c); this.kok.add(m); }
  }
  /** Bölme kapıları (modelde yok): iki yana kayan ağır kanat, sarı-siyah kenar. */
  kapilar() {
    const mat = new T.MeshStandardMaterial({ map: Yama.kapi(), roughness: .62, metalness: .45 }), kn = new T.MeshStandardMaterial({ color: 0x23282B, roughness: .6, metalness: .5 }); this.kap = {};
    for (const k of this.H.kapilar) { const g = new T.Group(); g.position.set(0, 0, k.z); const L = [-1, 1].map(y => { const a = new T.Group(), s = new T.Shape(); s.moveTo(-.5, .02); s.lineTo(.5, .02); s.lineTo(.5, 2.38); s.lineTo(-.5, 2.38); s.closePath(); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .07, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), [mat, kn]); m.position.z = -.035; m.castShadow = m.receiveShadow = true; uvYay(m.geometry, y); a.add(m); a.position.x = y * .5; g.add(a); return a; }); this.kok.add(g); this.kap[k.id] = { g, L, a: 1 }; }
  }
  /** Durağan parçaları oda oda, malzeme başına birleştirir (giriş alanı eklendikten sonra çağrılır). atla: dokunulmayacak düğümler. */
  hafiflet(atla) { for (const ad in this.oda) { const o = this.d['Oda_' + ad]; if (o) { birlestir(o, n => OYNAR.test(n.name) || atla?.(n)); const L = this.uzakL[ad] = []; o.traverse(n => { if (n.isMesh && !n.isInstancedMesh && n.geometry.index?.count > 1500) { const e = n.getWorldScale(new T.Vector3()).x; L.push([n, n.geometry, seyrelt(n.geometry, .12 / e)]); } }); const uf = this.ufak[ad] = [], kt = new T.Sphere(); o.traverse(n => { if (!n.isMesh || n.isInstancedMesh || /^birlesik/.test(n.name)) return; if (!n.geometry.boundingSphere) n.geometry.computeBoundingSphere(); kt.copy(n.geometry.boundingSphere).applyMatrix4(n.matrixWorld); if (kt.radius < .4) uf.push(n); }); } } this.kapakTopla(); }
  /** On iki kapsül kapağı aynı biçim: üç toplu çizim. */
  kapakTopla() { const K = this.kapL = []; let n0 = 0; const M = []; for (let i = 1; i < 13; i++) { const k = this.d[`Kapsul_${String(i).padStart(2, '0')}_kapak`], L = []; k?.traverse(n => { if (n.isMesh) L.push(n); }); M.push(L); } n0 = M[0].length; if (!n0 || M.some(L => L.length !== n0 || L.some((n, j) => n.material.name !== M[0][j].material.name))) return; const o = this.d.Oda_kriyo; for (let j = 0; j < n0; j++) { const a = M[0][j], I = new T.InstancedMesh(a.geometry, a.material, 12); I.castShadow = a.castShadow; I.receiveShadow = true; I.frustumCulled = false; o.add(I); K.push([I, M.map(L => L[j])]); for (const L of M) L[j].visible = false; } }
  kapakYaz() { const o = this.d.Oda_kriyo; if (!this.kapL?.length || !o.visible) return; const T0 = new T.Matrix4().copy(o.matrixWorld).invert(), M = new T.Matrix4(); for (const [I, L] of this.kapL) { L.forEach((n, i) => { n.updateWorldMatrix(true, false); I.setMatrixAt(i, M.multiplyMatrices(T0, n.matrixWorld)); }); I.instanceMatrix.needsUpdate = true; } }
  /** Kameradan görünmeyen odaları kapatır. hepsi: video. */
  gizle(O, kam, hepsi) { const S = hepsi ? null : gorunenOdalar(this.H.odalar, this.H.kapilar, k => O.s.kapi[k.id] ?? 1, kam, this.H.v.tavan); this.gorunen = S; for (const ad in this.oda) { const o = this.d['Oda_' + ad]; if (!o) continue; o.visible = (!S || S.has(ad)) && this.atik !== ad; const f = this.oda[ad], u = Math.max(f.a - kam.position.z, kam.position.z - f.b), az = !hepsi && u > 6; if (o.visible && f.az !== az) { f.az = az; for (const [n, tam, sade] of this.uzakL[ad] ?? []) n.geometry = az ? sade : tam; } const cu = !hepsi && u > 11; if (f.cu !== cu) { f.cu = cu; for (const n of this.ufak[ad] ?? []) n.layers.set(cu ? 5 : 0); } } this.kapakYaz(); }
  don(ad, eksen, aci, dt, hiz = 6) { const n = this.d[ad]; if (!n) return; n.userData.a = dt ? D(n.userData.a ?? aci, aci, hiz, dt) : aci; this.eur.set(0, 0, 0); this.eur[eksen] = n.userData.a; n.quaternion.copy(this.taban[ad].q).multiply(this.qq.setFromEuler(this.eur)); }
  kay(ad, eksen, ne, dt, hiz = 5) { const n = this.d[ad]; if (!n) return; n.userData.k = dt ? D(n.userData.k ?? ne, ne, hiz, dt) : ne; n.position.copy(this.taban[ad].p); n.position[eksen] += n.userData.k; }
  gor(ad, x) { const n = this.d[ad]; if (n) n.visible = x; }
  guncelle(O, dt) {
    const s = O.s; this.t += dt; const t = this.t, acil = s.kilit || s.asiri > 0 || s.goktasi, dt2 = Math.min(dt, .1);
    for (const k of Object.keys(O.h.v.paneller)) { const x = s.sis[k], kp = s.kapak[k] || x.bozuk; this.don(`Panel_${k}_kapak`, 'y', kp ? -1.9 : 0, dt2, 5); this.gor(`Panel_${k}_kablo`, x.bozuk !== 'kablo'); this.gor(`Panel_${k}_kopuk`, x.bozuk === 'kablo'); }
    for (const k of O.h.v.pano.sira) if (k !== 'motor') this.don('Salter_' + k, 'x', s.sis[k].acik ? 0 : 2.4, dt2, 12); this.don('Kol_motor', 'x', s.sis.motor.acik ? .5 : -.5, dt2, 10);
    this.don('Kol_01', 'x', s.motor.yan ? -.5 : .3, dt2, 9); this.gor('Kol_01', s.mak.motor_kol.bozuk !== 'sokuldu');
    for (const y of s.yolcu) { const n = String(y.no).padStart(2, '0'); this.don(`Kapsul_${n}_kapak`, 'z', y.hal === 'uyur' && !y.gitti ? 0 : 1.25, dt2, 2.6); }
    this.don('Kapi_ahir', 'y', s.kapi.ahir ? -1.7 : 0, dt2, 6); const kc = s.kilit?.hal === 'kacak', hk = s.hk ?? { ic: 0, dis: 0 }; this.kay('Kapi_ic', 'y', hk.ic * 2.06, dt2, 14); this.kay('Kapi_dis', 'y', kc ? .25 : hk.dis * 2.06, dt2, 14);
    const don = s.g, d1 = this.d.HalkaMotor_disli, d2 = this.d.HalkaMotor_pinyon, pv = this.d.Oksijen_pervane; if (d1) d1.rotateZ(dt * .5 * don); if (d2) d2.rotateZ(-dt * .5 * 3.25 * don); if (pv && s.sis.oksijen.acik && !s.sis.oksijen.bozuk && !s.mak.oks_makine.bozuk) pv.rotateZ(dt * 5);
    for (const a of ['Pil_gosterge', 'Pil_gosterge_2', 'Pil_gosterge_3', 'Pil_gosterge_4']) if (this.d[a]) this.d[a].scale.y = Math.max(.02, s.pil / 100);
    for (const k of O.h.kapilar) { const K = this.kap[k.id], a = s.kapi[k.id] ?? 1; K.a = a; const e = 1 - (1 - a) * (1 - a); K.L[0].position.x = -.5 - e * 1.02; K.L[1].position.x = .5 + e * 1.02; K.g.visible = a < .995; }
    // oda ışığı
    const yan = new Set(s.yangin.map(f => f.oda)); for (const f of Object.values(this.oda)) {
      const z = this.zorla[f.id], ar = yan.has(f.id) || Object.entries(O.h.v.paneller).some(([k, p]) => s.sis[k].bozuk && O.h.oda(p[2]) === f.id) || ['halka', 'oks_makine', 'sogutucu', 'reaktor', 'motor_kol'].some(k => s.mak[k].bozuk && O.h.oda(O.yer(k)[2]) === f.id) || ((s.kilit || s.hk?.zor || s.hk?.is) && f.id === 'gecit') || (s.goktasi && f.id === 'kopru') || (s.asiri > 0 && f.id === 'enerji');
      const h = z ? (z === 'kapali' ? 0 : 1) : s.isikVar ? 1 : 0, al = z ? +(z === 'alarm') : +!!ar; let g = h; if (!z && s.isikVar && s.asiri > 0) g *= .55 + .45 * Math.sign(Math.sin(t * 23 + f.a)); if (s.pil < 12 && h) g *= .7 + .3 * Math.sin(t * 9 + f.a);
      f.guc = D(f.guc, g, h ? 14 : 5, dt2); f.alarm = D(f.alarm, al, 5, dt2); const vur = .35 + .65 * Math.pow(.5 + .5 * Math.sin(t * 5.2), 1.5); f.vur = f.alarm * vur;
      for (const [k, m] of Object.entries(f.mal)) { if (/LambaAlarm/.test(k)) m.emissiveIntensity = m.taban * (.05 + f.vur * 1.5); else if (/Lamba/.test(k)) m.emissiveIntensity = m.taban * (.03 + f.guc * .97); else if (/Reaktor/.test(k)) m.emissiveIntensity = m.taban * (s.mak.reaktor.bozuk ? .08 : 1 + .15 * Math.sin(t * 2.2)); else if (/Bobin/.test(k)) m.emissiveIntensity = m.taban * (s.sis.kalkan.acik && !s.sis.kalkan.bozuk && s.bobin ? 2.4 + .4 * Math.sin(t * 7) : .15); else if (/Kriyo/.test(k)) m.emissiveIntensity = m.taban * (s.sis.kriyo.acik && !s.sis.kriyo.bozuk ? 1 : .25); else m.emissiveIntensity = m.taban * (.25 + .75 * f.guc); }
    } void acil; void kis;
  }
}
function uvYay(g, y) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, y < 0 ? p.getX(i) + .5 : .5 - p.getX(i), p.getY(i) / 2.4); }

// Canlandırılan karakter: klip geçişi, yüz morfları, göz bakışı, eldeki eşya. Eksik klip/morf sessizce atlanır.
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { gecici } from './yukle.js';
import { seyrelt } from './hafif.js';
import { ayir } from './kollar.js';
const GOLGE_M = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); /* yalnız gölge düşüren gövde */
const TAM = new WeakMap(); /* seyrek geometri → aslı */
const AZ = new WeakMap(); /* geometri → [tam, orta, uzak] (kopyalar paylaşır) */
const D = T.MathUtils.damp, v = new T.Vector3(), q = new T.Quaternion();
/** Yakın yüzde ışık patlamasın: parlak değerler yumuşakça bastırılır. Kask camı ince ve sütsüz. */
const BIR = { value: 1 }; /* uzaktaki herkes için ortak: tam görünür */
const YUM = function (s) { s.uniforms.yk = this?.userData?.yk ?? BIR; /* kameraya yakın kişi nokta nokta silinir (sıralama derdi yok) */ s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float yk;\nvoid main() {\n\tif(yk<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=yk)discard;').replace('#include <opaque_fragment>', 'float kL=dot(outgoingLight,vec3(.299,.587,.114));if(kL>.42)outgoingLight*=(.42+(kL-.42)/(1.+(kL-.42)*2.4))/kL;\n#include <opaque_fragment>'); };
function yumusat(m) { if (m.name === 'Kask') { m.opacity = .035; m.envMapIntensity = .2; m.roughness = .18; } else if (m.name === 'KaskParlama') { m.opacity = .3; m.transparent = true; } else if (m.isMeshStandardMaterial) m.onBeforeCompile = YUM; }
/** Çizilen bütün kişiler ve hayvanlar: kameraya değen saydamlaşsın diye `yakinSil` gezer. */
const HEPSI = new Set(), KP = new T.Vector3(), GV = [['Bas', .3], ['Gogus', .3], ['Kalca', .27], ['Govde', .27], ['Karin', .42], ['Bacak_R', .2], ['Bacak_L', .2], ['Baldir_R', .12], ['Baldir_L', .12]], BOY = { inek: 1, tavuk: .35, kedi: .4, maymun: .5, kopek: .55 }, EK = { inek: { Bas: .3, Gogus: .5, Govde: .5, Karin: .55 } };
/**
 * Kameranın içine giren, dibine gelen gövdeyi siler (~0,8 m'den başlar). dumen: dümenci; camın önünde duran arkadaş da silinir.
 * Uzaklık kemiklerden ölçülür: yatan, oturan, süzülen aynı hesapla çalışır.
 */
export function yakinSil(kam, sahneler, sah, ben, dumen, dt) {
  const kp = kam.position; for (const k of HEPSI) {
    let n = k.kok, gor = n.visible; while (n.parent) { n = n.parent; gor &&= n.visible; } if (!sahneler.includes(n)) { HEPSI.delete(k); continue; } if (n !== sah || !gor || k === ben || k.muaf) { if (k.yk) k.solar(1); k.slr = 1; continue; }
    KP.setFromMatrixPosition(k.kok.matrixWorld); let h = 1; if (KP.distanceToSquared(kp) < 16) { let u = 9, on = 0; for (const [ad, r] of GV) { const b = k.d[ad]; if (!b) continue; KP.setFromMatrixPosition(b.matrixWorld); u = Math.min(u, KP.distanceTo(kp) - (EK[k.tur]?.[ad] ?? r * (BOY[k.tur] ?? 1))); if (dumen && ad === 'Bas') { KP.applyMatrix4(kam.matrixWorldInverse); if (KP.z < .1 && KP.z > -3.2 && Math.abs(KP.x) < .35 - KP.z * .95) on = 1; } } h = T.MathUtils.smoothstep(u, .1, k.uzakta ?? .46); if (on) h = Math.min(h, .1); }
    k.slr = dt ? D(k.slr ?? h, h, h < (k.slr ?? 1) ? 16 : 7, dt) : h; k.solar(k.slr); for (const m of k.mesh) if (/^Kask$|KaskParlama|Cam/.test(m.material.name)) m.layers.mask = k.slr < .6 ? 0 : m.userData.ly ?? 1;
  }
}
export class Kisi {
  constructor(tur, g, sahne, a = {}) {
    this.tur = tur; this.kok = new T.Group(); this.kok.name = 'Kisi_' + tur; this.ic = g ? (a.kopya ? clone(g.scene) : g.scene) : gecici(tur); this.kok.add(this.ic); sahne.add(this.kok); this.gecici = !g; this.yon = 0; this.morf = {}; this.morfH = {}; this.elle = {}; this.kirpT = 2; this.mesh = [];
    this.mix = new T.AnimationMixer(this.ic); this.klip = {}; for (const c of g?.animations ?? []) this.klip[c.name] = c; this.act = null; this.ad = null; this.d = {};
    this.ic.traverse(n => { if (n.name) this.d[n.name] ??= n; if (n.isMesh) { this.mesh.push(n); yumusat(n.material); n.castShadow = !/^Kask$|Cam/.test(n.material.name); n.receiveShadow = true; n.frustumCulled = false; if (n.morphTargetDictionary) for (const k in n.morphTargetDictionary) (this.morf[k] ??= []).push([n, n.morphTargetDictionary[k]]); if (/^Kask$/.test(n.material.name)) { n.material.depthWrite = false; n.renderOrder = 5; } } });
    if (a.renk) this.renk(a.renk); HEPSI.add(this);
  }
  renk(c, malz = 'Tulum') { for (const m of this.mesh) if (m.material.name === malz) { m.material = m.material.clone(); m.material.color.set(c); yumusat(m.material); } }
  oynat(ad, a = {}) {
    if (!this.klip[ad]) { ad = (a.yedek ?? []).find(k => this.klip[k]) ?? (this.klip.idle ? 'idle' : Object.keys(this.klip)[0]); if (!ad) return null; }
    if (this.ad === ad && !a.bastan) { if (this.act) this.act.timeScale = a.hiz ?? 1; return this.act; }
    const once = this.act, n = this.mix.clipAction(this.klip[ad]); n.reset(); n.enabled = true; n.setLoop(a.bir ? T.LoopOnce : T.LoopRepeat); n.clampWhenFinished = true; n.timeScale = a.hiz ?? 1; n.setEffectiveWeight(1); if (a.bas) n.time = a.bas; n.play(); const g = a.gecis ?? .22; if (once && once !== n) { if (g > 0) n.crossFadeFrom(once, g, false); else once.stop(); } this.act = n; this.ad = ad; return n;
  }
  sure(ad) { return this.klip[ad]?.duration ?? 0; }
  yuz(k, x) { this.elle[k] = x; } yuzHedef(o) { this.morfH = o; }
  /** Gözler dünya noktasına bakar (null: serbest). */
  bak(p) { this.goz = p; }
  guncelle(dt) {
    const geri = this.mC; if (geri) for (const [m, i, c] of geri) m.morphTargetInfluences[i] = c; // karıştırıcı yalnız değişeni yazar: önce klip değerine dön
    this.mix.update(dt); this.mC = []; const H = { ...this.morfH }; if (this.goz && (this.morf.bak_sol || this.morf.bak_sag)) { v.copy(this.goz); this.kok.worldToLocal(v); const b = this.basY ?? 1.05, a = Math.atan2(v.x, Math.max(.05, v.z)), e = Math.atan2(v.y - b, Math.hypot(v.x, v.z)); H.bak_sol = T.MathUtils.clamp(a / .8, 0, 1); H.bak_sag = T.MathUtils.clamp(-a / .8, 0, 1); H.bak_ust = T.MathUtils.clamp(e / .6, 0, 1); H.bak_alt = T.MathUtils.clamp(-e / .6, 0, 1); }
    this.kirpT -= dt; let kr = 0; if (this.kirpT < .16) { kr = 1 - Math.abs(this.kirpT - .08) / .08; if (this.kirpT <= 0) this.kirpT = 1.8 + (this.kirpS = ((this.kirpS ?? this.kok.id) * 9301 + 49297) % 233280) / 233280 * 3.5; }
    // klipler yüz izi taşır: elle/ruh hâli değeri klibin üstüne ağırlıkla karışır, bırakılınca klibe döner
    for (const k in this.morf) { const st = (this.mS ??= {})[k] ??= { a: 0, h: 0 }, ist = this.elle[k] ?? H[k]; if (ist != null) st.h = dt ? D(st.h, ist, 12, dt) : ist; st.a = dt ? D(st.a, ist != null ? 1 : 0, 9, dt) : +(ist != null); for (const [m, i] of this.morf[k]) { const c = m.morphTargetInfluences[i]; this.mC.push([m, i, c]); let r = c * (1 - st.a) + st.h * st.a; if (k === 'kirp' && this.goz) r = Math.max(r, kr); m.morphTargetInfluences[i] = r; } }
  }
  /** Oturma: bacakları kalçadan öne, dizden aşağı büker (klip üstüne). */
  otur() { const d = this.d, c = this.otQ ??= [new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -1.45), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.35)]; for (const y of ['R', 'L']) { d['Bacak_' + y]?.quaternion.premultiply(c[0]); d['Baldir_' + y]?.quaternion.multiply(c[1]); } }
  yerlestir(p, yon) { this.kok.position.set(p[0], p[1], p[2]); if (yon != null) this.kok.rotation.y = yon; }
  dunya(ad, out = new T.Vector3()) { const f = this.fpEl?.[ad]; if (f) return out.copy(f); const n = this.d[ad]; if (!n) { this.kok.getWorldPosition(out); out.y += ad === 'Bas' ? 1 : .7; return out; } return n.getWorldPosition(out); }
  /** 0 tam, 1 orta, 2 uzak, 3 cam arkasında uyuyan: aynı iskelet, daha az üçgen. */
  hafif(n) { if (this.az === n || this.gecici) return; this.az = n; for (const m of this.mesh) { const g = TAM.get(m.geometry) ?? m.geometry; let L = AZ.get(g); if (!L) { g.computeBoundingBox(); const b = g.boundingBox, h = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), b0 = this.boyH ??= Math.max(...this.mesh.map(q => { q.geometry.computeBoundingBox(); const k = q.geometry.boundingBox; return Math.max(k.max.x - k.min.x, k.max.y - k.min.y, k.max.z - k.min.z); })); void h; L = [g, null, null, null, b0]; AZ.set(g, L); } m.geometry = L[n] ??= g.index && g.index.count > 900 ? seyrelt(g, L[4] * [0, .009, .02, .056][n]) : g; if (m.geometry !== g) TAM.set(m.geometry, g); } }
  /** Birinci şahıs: aşağı bakınca gövde ve bacaklar görünür; baş ve kollar çizilmez ama gölgede durur. */
  fpKip(ac, golge) {
    if (!ac && !this.fpL || this.gecici) return; if (!this.fpL) { this.fpL = []; for (const m of this.mesh) { if (!m.isSkinnedMesh) continue; const yap = (g, mal) => { const q = new T.SkinnedMesh(g, mal); q.bind(m.skeleton, m.bindMatrix); q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); q.frustumCulled = false; m.parent.add(q); return q; }, a = ayir(m), g = a.govde && yap(a.govde, m.material), h = m.castShadow && yap(m.geometry, GOLGE_M); if (g) { g.receiveShadow = true; g.castShadow = false; } if (h) { h.castShadow = true; h.receiveShadow = false; } this.fpL.push([m, g, h, m.layers.mask]); } }
    for (const [m, g, h, l] of this.fpL) { m.layers.mask = ac ? 0 : l; if (g) { g.visible = ac && m.visible; g.material = m.material; } if (h) h.visible = ac && golge && m.visible; } this.fpAc = ac;
  }
  /** Kameraya yakınlık saydamlığı, 0..1. Malzemeler ortak olduğundan yakındaki kişiye kendi kopyası verilir; gölgelendirici aynıdır. */
  solar(k) {
    if (k > .99) { if (this.yk) { for (const m of this.mesh) if (m.userData.asil) { m.material = m.userData.asil; m.userData.asil = null; } this.yk = null; } return; }
    const y = this.ykU ??= { value: 1 }; this.yk = y; y.value = k; const L = this.ykM ??= new Map();
    for (const m of this.mesh) { const a = m.userData.asil ?? m.material; if (m.userData.asil && m.material !== L.get(a)) { m.userData.asil = null; continue; } if (m.userData.asil) { if (m.material.transparent) m.material.opacity = a.opacity * k; continue; } let c = L.get(a); if (!c) { c = a.clone(); if (a.onBeforeCompile === YUM) c.onBeforeCompile = YUM; c.userData = { ...a.userData, yk: y }; L.set(a, c); } m.userData.asil = a; m.material = c; }
  }
  gorunur(x) { this.ic.visible = x; } void() { return q; }
}

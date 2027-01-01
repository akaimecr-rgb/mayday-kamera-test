// UÇUŞ görüntüsü: ucusGorunumKur(S), ucusCiz(O, dt, kamera), ucusSes(O, ses, dt), ucusKapat(). Yalnız çizer; kuralı src/cekirdek/ucus verir.
// S: `Sahne` ({ic, dis, R, k, fp, kam, uzay, uzay2, ortamG, benI}) ya da düz THREE.Scene (deneme). Bütün uçuş ≤ 30 çizim.
import * as T from 'three';
import { UCUS_AYAR as A, DUMEN, inisAtes, parcalar, ucusBak, ucusUyari } from '../../cekirdek/ucus/index.js';
import { Gok, gurTex } from './gok.js';
import { Akis } from './akis.js';
import { Engel } from './engel.js';
import { Kopru } from './kopru.js';
import { InisG } from './inis.js';
import { OL } from '../birinci.js';
const D = T.MathUtils.damp, C = T.MathUtils.clamp, ss = T.MathUtils.smoothstep, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), E = new T.Euler(), BURUN = { ic: V(0, 1.35, -26.5), dis: V(0, 4, -84) };
const BUZ = new T.Color(0x6a94a8), EM = new T.Matrix4(), EK = new T.Quaternion(), XX = V(1, 0, 0); // uçuş ekseni camın ortasına gelsin diye burun hafif yukarı bakar
/** Tek bozuk piksel (NaN) bloom'da bütün ekranı karartır: her gölgelendiricinin çıkışı süzülür. */
const SUZ = m => { if (!m?.isShaderMaterial || m.suzuldu) return; m.suzuldu = true; m.fragmentShader = m.fragmentShader.replace(/gl_FragColor=([^;]+);/g, (x, e) => `{vec4 _s=${e};gl_FragColor=vec4(_s.r>=0.?min(_s.r,30.):0.,_s.g>=0.?min(_s.g,30.):0.,_s.b>=0.?min(_s.b,30.):0.,_s.a>=0.?min(_s.a,1.):0.);}`); };
let U = null;
export function ucusGorunumKur(S) { const gur = gurTex(), sahne = S.ic ?? S, yer = new T.Group(); yer.name = 'UcusYer'; const gok = new Gok(S.R, gur), akis = new Akis(gok, gur), engel = new Engel(gok, akis, gur), inis = new InisG(gok, gur), kopru = S.ic ? new Kopru(S) : null; yer.add(akis.g, engel.g, inis.yer); sahne.add(gok.g, yer); if (kopru) sahne.add(kopru.g); for (const g of [gok.g, yer, kopru?.g]) g?.traverse(q => SUZ(q.material)); SUZ(gok.bake); U = { S, gok, akis, engel, inis, kopru, yer, b: null, sars: 0, sm: null, tit: 0, yas: 0, eskiler: null }; gok.g.visible = yer.visible = false; if (kopru) kopru.g.visible = false; return U; }
/** Eski gökyüzünü gizler/geri açar. */
function eski(S, gizle) { if (S.uzay?.g) S.uzay.g.visible = !gizle; if (S.uzay2?.g) S.uzay2.g.visible = !gizle; for (const y of [S.ortamG?.ic, S.ortamG?.dis]) if (y?.g) y.g.visible = !gizle; }
export function ucusKapat() { if (!U?.acik) return; U.acik = false; U.gok.g.visible = U.yer.visible = false; if (U.kopru) U.kopru.g.visible = false; eski(U.S, false); U.S.k?.updateProjectionMatrix?.(); }
/** Çizilen durum: ağ 20 Hz gelse de akıcı. Dümendeki misafirde yerel tahmin. */
function yumusat(O, dt) { const q = ucusBak(O), u = O.s.ucus; let b = U.b; if (!b || U.toh !== u.tohum + u.tur || Math.abs(b.z - q.z) > 400) { b = U.b = { x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, yatis: q.yatis, yunus: q.yunus, by: q.by, hiz: u.hiz, gz: 0, gx: 0, gy: 0 }; U.toh = u.tohum + u.tur; U.cn = u.carpN; U.yn = u.yakN; return b; } const ag = !!O.tahmin && q === u; b.z += u.hiz * A.HIZ * dt * (ag || !dt ? 1 : 0); const k = ag ? 7 : 40; for (const a of ['x', 'y', 'vx', 'vy', 'yatis', 'yunus', 'by']) b[a] = D(b[a], q[a], k, dt); b.z = D(b.z, q.z, ag ? 5 : 40, dt); b.hiz = D(b.hiz, u.hiz, 6, dt); return b; }
export function ucusCiz(O, dt, k) {
  const u = O?.s.ucus; if (!U) return; if (!u) { ucusKapat(); return; } const { S, gok, akis, engel, yer, kopru } = U, o = O.s.oy?.[S.benI ?? 0], ist = o?.yer === 'ist'; if (ist) { ucusKapat(); return; } U.acik = true; eski(S, true); const dis = o?.yer === 'dis', hedef = S.ic ? (dis ? S.dis : S.ic) : S; if (gok.g.parent !== hedef) hedef.add(gok.g, yer); gok.g.visible = yer.visible = true;
  const ad = u.tur === 'inis' ? 'inis' : u.durak ?? 'mezarlik', t = gok.tema(ad, u.tohum % 997); if (U.ad !== gok.ad) { U.ad = gok.ad; akis.tema(t, ad === 'yagmur' ? 'mezarlik' : ad); } const b = yumusat(O, dt), uy = u.dumen != null || !dis ? ucusUyari(O, { ...b }) : null, L = parcalar(O), sure = gok.o.t.value;
  // yönelim: gemi yatınca dünya ters yana döner
  E.set(-b.yunus * .42, b.yatis * .34, b.yatis * .95, 'ZXY'); gok.g.quaternion.setFromEuler(E); EK.setFromAxisAngle(XX, .15 + (u.tur === 'inis' ? .05 * ss(1 - u.h, .05, .45) : 0)); gok.g.quaternion.premultiply(EK); yer.quaternion.copy(gok.g.quaternion); yer.position.copy(dis ? BURUN.dis : BURUN.ic);
  // sis
  const sl = u.engel.find(p => p.tur === 'sis'), sh = sl ? Math.min(ss(b.z, sl.z - 200, sl.z + 60), 1 - ss(b.z, sl.z + A.HIZ * 12, sl.z + A.HIZ * 14)) : 0; U.sis = D(U.sis ?? 0, sh, 1.5, dt); gok.o.sisR.value.set(t.a).multiplyScalar(.5).lerp(BUZ, Math.min(1, U.sis * 3)); akis.ku.gorus.value = u.tur === 'inis' ? 2200 : 1500 - 1150 * U.sis; akis.ku.sD.value.copy(gok.sD).applyQuaternion(gok.g.quaternion);
  // kamera: hız, motor, çarpma
  const sal = S.kam?.sallanti === false ? .3 : 1, ic = !dis && !S.serbest, mot = O.s.motor ? (O.s.motor.yan ? 1 : 0) : 1; if (u.carpN !== U.cn) { if (U.cn !== undefined && u.carpN > U.cn) { U.sars = Math.min(1.3, U.sars + .35 + u.carpG * .9); U.vur = { x: (u.carpY === 'sag' ? -1 : u.carpY === 'sol' ? 1 : 0) * u.carpG, y: u.carpY === 'alt' ? 1 : .35, t: 0 }; akis.kivilcim([u.carpY === 'sag' ? 4.5 : u.carpY === 'sol' ? -4.5 : 0, .8, -5]); } U.cn = u.carpN; } if (u.yakN !== U.yn) { if (U.yn !== undefined && u.yakN > U.yn) U.yakT = 0; U.yn = u.yakN; } U.yakT = (U.yakT ?? 9) + dt; U.sars = Math.max(0, U.sars - dt * (U.sars > .6 ? 1.5 : .85)); U.tit = D(U.tit, mot * (.2 + .5 * C(b.hiz - .5, 0, 1.2)) + (u.isi ?? 0) * 1.6, 3, dt); U.yas = D(U.yas, C((u.ivme?.[2] ?? 0) * .05, -.25, .2), 4, dt); U.yan = D(U.yan ?? 0, C((u.ivme?.[0] ?? 0) * .02, -.14, .14), 5, dt); k.updateProjectionMatrix();
  if (ic && k.isPerspectiveCamera) {
    const s2 = U.sars * U.sars * sal, q = sure * 31, kop = ss(-(k.position.z), 16, 23), baz = .0011 * U.tit * sal * (.5 + .5 * kop); if (o && u.dumen === o.i) k.position.y += .34; k.position.x += U.yan * sal * .5; k.position.z += Math.max(0, U.yas) * .28 * sal; k.position.y += Math.sin(q * 2.9) * baz * 1.5 + Math.sin(q * 1.7) * s2 * .022;
    k.rotateZ((-b.yatis * .22 * (.4 + .6 * kop) + U.yan * .25) * sal + Math.sin(q * 1.13 + 1) * s2 * .05 + Math.sin(q * 3.1) * baz * .6); k.rotateX(U.yas * .05 * sal + Math.sin(q * 1.37) * s2 * .04 + Math.sin(q * 2.3) * baz); k.rotateY(Math.sin(q * .97 + 2) * s2 * .03); const fe = 1 + (.085 * ss(b.hiz, .5, 1.6) + .05 * Math.exp(-U.yakT * 2.2)) * sal * kop; k.projectionMatrix.elements[0] /= fe; k.projectionMatrix.elements[5] /= fe; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
  }
  k.updateMatrixWorld(); if (ic && S.fp?.g?.visible && S.fp.r) { S.fp.g.matrix.copy(k.matrixWorld).multiply(EM.makeScale(OL * S.fp.r, OL * S.fp.r, OL)); S.fp.g.matrixWorldNeedsUpdate = true; } gok.g.position.copy(k.position); const px = 2 / (k.projectionMatrix.elements[5] * Math.max(300, S.R?.domElement?.height ?? 720)), yol = u.tur === 'inis' ? 0 : 1 - u.kalan / u.uzak;
  gok.guncelle(dt, k, C(yol, 0, 1), C(1 - (O.s.ly ?? 4.24) / 4.24, 0, 1), px, U.sis * .9, u.tur === 'inis' ? Math.max(.001, u.h) : 0); U.inis.guncelle(u, b); const at = u.tur === 'inis' ? 1 - ss(1 - u.h, .25, .6) * .8 : 1;
  akis.guncelle(dt, b.z, b.x, b.y, b.hiz * (1 + .7 * Math.exp(-U.yakT * 1.6)), b.vx, b.vy, at * (1 - U.sis * .5) * (.35 + .65 * ss(b.hiz, .05, .7)) * (1 + 1.5 * Math.exp(-U.yakT * 3))); akis.sus.visible = u.tur !== 'inis'; const al = u.tur === 'inis' ? C(inisAtes(u.h) * (.28 + .8 * u.isi) * (u.indi ? 0 : 1), 0, 1.1) : 0; U.al = D(U.al ?? 0, al + U.sars * .0, 3, dt); akis.al.visible = U.al > .02; akis.al.material.uniforms.g.value = U.al;
  engel.guncelle(O, b, uy, yer.quaternion.clone().invert().multiply(k.quaternion), sure);
  if (kopru) { kopru.g.visible = !dis; const ben = o && u.dumen === o.i; if (!dis) kopru.guncelle(O, b, uy, o, dt, ben); if (ben && ic && S.kam?.aktif?.(o)) { const g = kopru.gir ?? o.gir ?? {}; kopru.eller(o, dt, g.dikey || g.kos); } else kopru.ele = 0; }
  U.uy = uy;
}
/** Sürekli ve tek sesler. ses: `Ses` ({surdur, cal}). Dışarıdayken boğuk. */
export function ucusSes(O, ses, dt) {
  const u = O?.s.ucus; if (!ses?.c || !U) return; const o = O.s.oy?.[U.S.benI ?? 0], ic = u && o?.yer === 'ic' ? 1 : 0, h = u?.hiz ?? 0, mot = u && (O.s.motor ? O.s.motor.yan : true) && u.tur !== 'inis' ? 1 : 0, L = (a, d, p, r) => ses.surdur(a, ic * d, p ?? null, r); if (!u && !U.sesV) return; U.sesV = !!u;
  L('motor_atesleme_dongu', mot * (.22 + .5 * C(h, 0, 1.6)) + (u?.frende ? 1 : 0), null, .62 + .42 * C(h, 0, 1.7)); L('kalkis_gurultu', u?.tur === 'inis' && !u.indi ? .25 + .9 * inisAtes(u.h) + .35 * (1 - u.h) : 0, null, .8 + .35 * C(u?.v ?? 1, .3, 2)); L('gunes_firtinasi_dongu', u ? (U.uy?.k === 'plazma' || U.uy?.k === 'kuyu' ? C(1.2 - U.uy.sn / 5, 0, .9) : 0) : 0); if (!u) return;
  const C2 = (U.s ??= { c: u.carpN, y: u.yakN, b: u.bant, uy: 0, k: u.kop ?? 0, d: u.dumen }); const cal = (a, x) => ic && ses.cal(a, x);
  if (u.carpN !== C2.c) { if (u.carpN > C2.c) { const yn = [u.carpY === 'sag' ? 4 : u.carpY === 'sol' ? -4 : 0, 1.4, o ? o.p[2] - 2 : -28]; cal('ucus_carpma', { duzey: 1, p: yn }); cal('kapiya_carpma', { duzey: .5 + u.carpG * .8, hiz: .55, p: yn }); cal('dusme', { duzey: .6 + u.carpG, hiz: .6, p: yn }); if (u.carpG > .45) cal('esyalar_dusuyor', { duzey: .6 }); } C2.c = u.carpN; }
  if (u.yakN !== C2.y) { if (u.yakN > C2.y) { const p = [u.yakY * 4, 1.4, o ? o.p[2] : -26]; cal('ucus_vin', { p }); cal('firlatma', { duzey: 1.5, hiz: .5, p }); } C2.y = u.yakN; }
  if (u.bant < A.bantUyari && u.dumen == null && u.tur !== 'inis') { C2.bt = (C2.bt ?? 0) - dt; if (C2.b >= A.bantUyari || u.bant > 0 && C2.bt <= 0) { cal('bant_aciliyor', { p: DUMEN.p, uzak: 60, duzey: 1.1 }); C2.bt = 4.5; } if (C2.b > 0 && u.bant <= 0) { cal('bant_aciliyor', { p: DUMEN.p, uzak: 90, duzey: 1.6, hiz: 1.3 }); cal('istasyon_sireni', { duzey: 1 }); } } C2.b = u.bant; if (u.dumen !== C2.d) { C2.d = u.dumen; if (u.dumen != null) cal('vana_cevir', { p: DUMEN.p, duzey: .7 }); }
  const s = U.uy?.sn ?? 99; C2.uy -= dt; if (s < 7 && u.dumen === o?.i && C2.uy <= 0) { C2.uy = s < 2 ? .22 : s < 4 ? .45 : .9; cal('geri_sayim_bip', { duzey: .35, hiz: s < 4 ? 1.25 : 1 }); }
}

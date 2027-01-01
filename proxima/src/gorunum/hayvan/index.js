// Hayvanların görüntüsü: s.hayvan ve s.yumurta'yı okur, kural içermez. Seyrek gelen yer bilgisini yumuşatır; klip hızını gerçek hıza uydurur.
import * as T from 'three';
import { Kisi } from '../kisi.js';
import { glb, json } from '../yukle.js';
import { hayvanSesi } from './ses.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = T.MathUtils.damp, C = T.MathUtils.clamp, a1 = V(), a2 = V(), Y = V(0, 1, 0);
const TUR = ['tavuk', 'maymun', 'kedi', 'kopek'], GOZ = { tavuk: .33, maymun: .66, kedi: .4, kopek: .62 }, TASI = [.62, .52], SIRT = { inek: 1.3, kopek: .5 }, BIRKEZ = new Set(['steal', 'press_button', 'push_item', 'hiss', 'bark', 'lay_egg']);
let G = null;

/** sahne: Sahne (sahne.ic, sahne.esyaYap, sahne.etki, sahne.inek) ya da düz bir THREE sahnesi. yukle(ad) → gltf; verilmezse kendi yükler. */
export async function hayvanGorunumKur(sahne, yukle) {
  const al = typeof yukle === 'function' ? yukle : glb, [ol, vr, ...m] = await Promise.all([json('modeller/hayvanlar.json', {}), json('src/veri/hayvan.json'), ...TUR.map(t => al(t))]);
  if (G) hayvanSil(); G = { S: sahne, ic: sahne.ic ?? sahne, ol, vr, m: Object.fromEntries(TUR.map((t, i) => [t, m[i]])), L: new Map(), yum: new Map(), bos: {} };
  for (const t of TUR) m[TUR.indexOf(t)]?.scene.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true; }); menfezler(); return G;
}
export function hayvanSil() { if (!G) return; for (const h of G.L.values()) sil(h); for (const y of G.yum.values()) G.ic.remove(y); G.L.clear(); G.yum.clear(); if (G.menfez) G.ic.remove(G.menfez); }
const sil = h => { G.ic.remove(h.k.kok); if (h.es) G.ic.remove(h.es); if (h.un) G.ic.remove(h.un); };
function yap(n) { const k = new Kisi(n.tur, G.m[n.tur], G.ic, { kopya: true }); k.basY = GOZ[n.tur]; k.kok.position.set(...n.p); k.kok.rotation.y = n.yon; return { k, kNo: -1, hiz: 0, es: null, esId: null, onc: V(...n.p), un: null }; }

/** Türün modeli (gezegen sahnesi kopyalar). */
export const hayvanGlb = t => G?.m[t] ?? null;
/** durum: Oyun nesnesi ya da s. kamera: THREE kamera (uzaktakini çizmemek için). */
export function hayvanCiz(durum, dt, kamera) {
  if (!G) return; const s = durum.s ?? durum, L = s.hayvan ?? []; for (const [id, h] of G.L) if (!L.some(n => n.id === id && n.tur === h.k.tur)) { sil(h); G.L.delete(id); }
  if (G.menfez) G.menfez.visible = L.some(n => n.tur === 'tavuk'); const kz = kamera?.getWorldPosition(a2).z;
  // önce kendi ayağıyla gidenler, sonra taşınan ve binenler (taşıyanın yeri hazır olsun)
  for (const tur of [0, 1]) for (const n of L) { const bagli = typeof n.tas === 'string' || !!n.bin; if (+bagli !== tur) continue; let h = G.L.get(n.id); if (!h) { h = yap(n); G.L.set(n.id, h); } ciz(s, n, h, dt); h.k.kok.visible = kz == null || Math.abs(h.k.kok.position.z - kz) < 26; if (h.es) h.es.visible = h.k.kok.visible; }
  yumurtalar(s); }

function ciz(s, n, h, dt) {
  const k = h.k, K = k.kok, o = typeof n.tas === 'number' ? s.oy[n.tas - 1] : null, bilgi = G.ol[n.tur]?.klipler ?? {}; let y = n.yon, sert = false; k.muaf = !!o && o.i === G.S.benI; /* kucağındaki silinmez */
  if (o) { const f = G.S.oyG?.[o.i]?.b?.kok, p = f?.visible ? f.position : a1.set(...o.p); y = o.govde; const F = G.S.fp; if (F?.acik && o.i === G.S.benI && F.kucakP) { y = (G.S.fpYaw ?? 0) + Math.PI + (n.tur === 'tavuk' ? .35 : 2.5); K.position.set(...F.kucakP); } else K.position.set(p.x + Math.sin(y) * TASI[1], p.y + TASI[0], p.z + Math.cos(y) * TASI[1]); sert = true; }
  else if (typeof n.tas === 'string') { const b = G.L.get(n.tas.slice(1)); if (b) { elNoktasi(b, a1, b.k.ad); if (b.k.tur === 'kopek') a1.y -= .1; K.position.copy(a1); y = b.k.kok.rotation.y; sert = true; } }
  else if (n.bin) { const b = n.bin === 'inek' ? G.S.inek?.kok : G.L.get(n.bin)?.k.kok; if (b) { y = b.rotation.y; const i = n.bin === 'inek', sur = i ? 0 : Math.abs(Math.sin(s.t * 9)) * .06; h.binT = Math.min(1, (h.binT ?? 0) + dt * 3); a1.set(b.position.x - Math.sin(y) * .08, b.position.y + (i ? SIRT.inek : SIRT.kopek) + sur + Math.sin(h.binT * Math.PI) * .4, b.position.z - Math.cos(y) * .08); K.position.lerp(a1, h.binT < 1 ? .3 : 1); sert = true; } }
  else { h.binT = 0; const u = Math.hypot(K.position.x - n.p[0], K.position.y - n.p[1], K.position.z - n.p[2]), l = n.hal === 'uc' ? 3.5 : 9; if (u > 4) K.position.set(...n.p); else { K.position.x = D(K.position.x, n.p[0], l, dt); K.position.y = D(K.position.y, n.p[1], n.hal === 'uc' ? 3.5 : 14, dt); K.position.z = D(K.position.z, n.p[2], l, dt); } }
  const d = Math.atan2(Math.sin(y - K.rotation.y), Math.cos(y - K.rotation.y)); K.rotation.y += sert ? d : d * (1 - Math.exp(-dt * 10)); if (dt > 0) h.hiz = D(h.hiz, Math.min(6, Math.hypot(K.position.x - h.onc.x, K.position.z - h.onc.z) / dt), 10, dt); h.onc.copy(K.position);
  // klip: numara değişince baştan
  const b = bilgi[n.klip], hz = b?.hiz ? C(h.hiz / b.hiz, .5, n.klip === 'sneak' ? 5 : 3.8) : 1, bir = b ? b.dongu === false : BIRKEZ.has(n.klip); if (h.kNo !== n.kNo) { h.kNo = n.kNo; k.oynat(n.klip, { bastan: true, bir, hiz: hz, gecis: ['steal', 'held', 'squeeze', 'hiss'].includes(n.klip) ? .1 : .2, bas: bir || !b ? 0 : (n.id.charCodeAt(5) || 0) * .37 % (b.sure || 1) }); h.t = 0; } else if (k.act) k.act.timeScale = hz; h.t += dt;
  k.ic.position.y = n.klip === 'press_button' ? n.h * T.MathUtils.smoothstep(h.t, .85, 1.3) * (1 - T.MathUtils.smoothstep(h.t, 1.5, 1.95)) : 0; k.ic.rotation.z = D(k.ic.rotation.z, n.hal === 'uc' && n.tur !== 'tavuk' ? .5 * Math.sin(s.t * .4 + K.id) : 0, 2, dt);
  const q = n.bk != null ? s.oy[n.bk] : null; if (q && q.yer === 'ic' && n.klip !== 'sleep') k.bak((h.goz ??= V()).set(q.p[0], q.p[1] + 1.1, q.p[2])); else k.bak(null);
  k.yuzHedef(n.tur === 'maymun' && (n.el || ['sin', 'uyar', 'gozet'].includes(n.hal)) ? { siritma: .8 } : n.tur === 'kedi' && n.sic > 50 ? { kirp: .6 } : {}); k.guncelle(dt);
  if (n.hal === 'uyar' !== !!h.un?.visible) { h.un ??= unlem(); h.un.visible = n.hal === 'uyar'; } if (h.un?.visible) h.un.position.set(K.position.x, K.position.y + 1.02 + Math.abs(Math.sin(h.t * 9)) * .06, K.position.z);
  if (n.sic > 50 && G.S.etki && (h.buhar = (h.buhar ?? 0) - dt) < 0) { h.buhar = n.sic > 80 ? .12 : .35; G.S.etki.duman([K.position.x + Math.sin(s.t * 7) * .3, K.position.y, K.position.z + Math.cos(s.t * 5) * .3], 1, n.sic > 80 ? [.3, .29, .28] : [.6, .6, .58], .16); }
  esya(n, h);
}
/** Çalınan/taşınan şeyin durduğu nokta (klip başına hayvanlar.json `nesne`, yoksa el/ağız kemiği) */
function elNoktasi(h, out, ad) {
  const k = h.k, K = k.kok, yerel = p => out.set(p[0], p[1] + k.ic.position.y, p[2]).applyAxisAngle(Y, K.rotation.y).add(K.position), B = G.ol[k.tur]?.klipler?.[ad]; K.updateMatrixWorld(true);
  if (k.tur === 'kopek') return k.dunya('Agiz', out); if (ad === 'steal' && B) { const a = T.MathUtils.smoothstep(h.t, B.kapma, B.kapma + .5); return yerel(B.nesne.map((x, i) => x + (B.gogus[i] - x) * a)); } if (B?.nesne) return yerel(B.nesne); if (k.tur === 'kedi' && B?.esya) { const e = B.itme; let z = 0; for (let i = 1; i < e.length; i++) if (h.t >= e[i - 1][0]) z = e[i - 1][1] + (e[i][1] - e[i - 1][1]) * C((h.t - e[i - 1][0]) / (e[i][0] - e[i - 1][0]), 0, 1); return yerel([B.esya[0], B.esya[1] + .03, B.esya[2] + z]); }
  if (ad === 'hang') return yerel([-.13 + Math.sin(h.t * 3) * .05, -.8, .1 + Math.cos(h.t * 3) * .03]); // asılıyken ayağında sallar, görünsün
  return k.dunya('El_R', out).add(a2.set(0, 0, .07).applyAxisAngle(Y, K.rotation.y));
}
function esya(n, h) {
  const t = n.el && n.el.tur !== 'tavuk' ? n.el : null; if (h.esId !== (t?.id ?? null)) { if (h.es) G.ic.remove(h.es); h.es = null; h.esId = t?.id ?? null; if (t) { h.es = G.S.esyaYap ? G.S.esyaYap(t.tur) : kutu(); if (!h.es.parent) G.ic.add(h.es); } } if (!h.es) return;
  elNoktasi(h, h.es.position, h.k.ad); h.es.rotation.set(0, h.k.kok.rotation.y + (h.k.tur === 'kopek' ? Math.PI / 2 : 0), 0); const kh = h.es.getObjectByName('kahve'); if (kh) kh.visible = !!t.dolu;
}
const kutu = () => new T.Mesh(new T.BoxGeometry(.14, .08, .14), new T.MeshStandardMaterial({ color: 0xd9a441 }));
function unlem() { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const x = c.getContext('2d'); x.font = '900 92px system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 12; x.lineJoin = 'round'; x.strokeStyle = '#1b2430'; x.fillStyle = '#f2b632'; x.strokeText('!', 32, 82); x.fillText('!', 32, 82); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: m, depthTest: false, fog: false })); s.scale.set(.22, .33, 1); s.renderOrder = 9; G.ic.add(s); return s; }
function yumurtalar(s) {
  const L = s.yumurta ?? []; for (const [id, m] of G.yum) if (!L.some(y => y.id === id && y.k === m.userData.k)) { G.ic.remove(m); G.yum.delete(id); }
  G.bos.kabuk ??= new T.MeshStandardMaterial({ color: 0xf1e3cb, roughness: .55 }); G.bos.ak ??= new T.MeshStandardMaterial({ color: 0xf4f0e2, roughness: .12, transparent: true, opacity: .75 }); G.bos.sari ??= new T.MeshStandardMaterial({ color: 0xf0a418, roughness: .2 }); G.bos.g ??= new T.SphereGeometry(1, 18, 14);
  for (const y of L) { let m = G.yum.get(y.id); if (!m) { m = new T.Group(); m.userData.k = y.k; const ek = (mt, x, yy, z, a, b, c, r = 0) => { const q = new T.Mesh(G.bos.g, mt); q.position.set(x, yy, z); q.scale.set(a, b, c); q.rotation.z = r; q.castShadow = q.receiveShadow = true; m.add(q); }; if (y.k) { ek(G.bos.ak, 0, .004, 0, .21, .008, .17); ek(G.bos.sari, .02, .014, .01, .062, .02, .062); ek(G.bos.kabuk, .15, .02, .06, .036, .022, .03, .6); ek(G.bos.kabuk, -.12, .02, -.08, .03, .018, .034, -.5); } else ek(G.bos.kabuk, 0, .04, 0, .042, .042, .056); G.ic.add(m); G.yum.set(y.id, m); } m.position.set(...y.p); }
}
/** Duvar dibindeki havalandırma ağızları (gemi modelinde yok): tavuk nereye sıkışır, önceden görülsün. */
function menfezler() {
  const g = G.menfez = new T.Group(), met = new T.MeshStandardMaterial({ color: 0x5f7478, roughness: .55, metalness: .5 }), kar = new T.MeshBasicMaterial({ color: 0x020507 }), kut = new T.BoxGeometry(1, 1, 1); for (const v of G.vr.menfez) { const m = new T.Group(); m.position.set(...v.p); m.rotation.y = v.yon; m.scale.set(.8, .8, 1); const ek = (mt, x, y, z, a, b, c, r = 0) => { const q = new T.Mesh(kut, mt); q.position.set(x, y, z); q.scale.set(a, b, c); q.rotation.x = r; q.receiveShadow = true; m.add(q); }; ek(kar, 0, 0, -.004, .4, .4, .01); for (const i of [-1, 1]) { ek(met, i * .23, 0, .02, .06, .52, .05); ek(met, 0, i * .23, .02, .4, .06, .05); } for (const x of [-.16, .16]) ek(met, x, 0, .012, .03, .4, .02); for (const y of [-.165, .165]) ek(met, 0, y, .014, .4, .03, .03, .5); g.add(m); } G.ic.add(g);
}
/** Oyun olayı: parçacık ve ses. S: Ses nesnesi (yoksa yalnız parçacık). */
export function hayvanOlay(e, S) {
  if (e.tip !== 'hayvan') return; const E = G?.S.etki, p = e.p ?? [0, 0, 0], tuy = (n, r = [.95, .93, .88]) => E?.sac([p[0], p[1] + .25, p[2]], r, n, .045, 1.5); if (S) hayvanSesi(e, S); if (!E) return;
  switch (e.ne) { case 'tavuk_dagildi': tuy(16); break; case 'tavuk_cikti': case 'atildi': tuy(e.tur === 'tavuk' ? 22 : 0); break; case 'tavuk_sikisti': case 'ozel_rehine': case 'ozel_hediye': case 'ozel_hediye_verdi': tuy(10); break; case 'tavuk_tuyledi': tuy(40); E.kivilcim([-4, 1.4, 43], 14, .7); break; case 'kedi_tirmaladi': tuy(10, [.85, .55, .25]); break; case 'kondu': if (e.tur !== 'tavuk') E.duman([p[0], .08, p[2]], 4, [.45, .42, .36], .22); break; case 'yumurta_kaydi': E.sac([p[0], .1, p[2]], [.95, .7, .15], 10, .03, 1); break; case 'maymun_yedi': E.sac([p[0], p[1] + .5, p[2]], [.8, .2, .12], 8, .03, .8); break; case 'maymun_vuruldu': E.sac([p[0], p[1] + .5, p[2]], [.95, .8, .3], 10, .03, 1.2); break; }
}

// Model yükleyici: eksik dosyada, düğümde ya da klipte patlamaz; geçici basit şekle düşer.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const L = new GLTFLoader(), KOK = new URL('../../', import.meta.url).href;
export const yol = p => KOK + p;
export async function glb(ad, ilerleme) { try { const g = await L.loadAsync(yol('modeller/' + ad + '.glb'), e => ilerleme?.(ad, e.loaded, e.total)); g.scene.updateMatrixWorld(true); return g; } catch (e) { console.info('[proxima] model yok, geçici şekil:', ad); return null; } }
export async function json(p, yedek = null) { try { const r = await fetch(yol(p)); return r.ok ? await r.json() : yedek; } catch { return yedek; } }
const M = (c, e) => new T.MeshStandardMaterial({ color: c, roughness: .85, emissive: e ?? 0, emissiveIntensity: e ? 2 : 0 });
const ek = (g, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
/** Model gelene kadar kullanılan sade şekiller. */
export function gecici(ad) {
  const g = new T.Group(); g.userData.gecici = true;
  if (ad === 'murettebat') { ek(g, new T.CapsuleGeometry(.33, .3, 6, 16), M(0xD9561E), 0, .55, 0); ek(g, new T.SphereGeometry(.24, 16, 12), M(0xe8b08a), 0, 1.06, 0); }
  else if (ad === 'yolcu') { ek(g, new T.CapsuleGeometry(.3, .8, 6, 16), M(0x9db7dd), 0, .8, 0); ek(g, new T.SphereGeometry(.24, 16, 12), M(0xe8b08a), 0, 1.5, 0); ek(g, new T.TorusGeometry(.235, .05, 6, 20), M(0x1b2430), 0, 1.55, 0).rotation.x = Math.PI / 2; ek(g, new T.SphereGeometry(.27, 10, 8), M(0x7a4a2a), 0, 1.68, -.05); }
  else if (ad === 'inek') { ek(g, new T.CapsuleGeometry(.42, .8, 6, 16), M(0xe9e2d3), 0, .95, -.1).rotation.x = Math.PI / 2; ek(g, new T.BoxGeometry(.4, .42, .6), M(0x2b2622), 0, 1.35, .75); for (const x of [-.22, .22]) for (const z of [-.5, .4]) ek(g, new T.CylinderGeometry(.1, .12, .7, 10), M(0xe9e2d3), x, .35, z); }
  else ek(g, new T.BoxGeometry(.2, .2, .2), M({ saman: 0xD9A441, bant: 0x8f979c, anahtar: 0x9aa4aa, sigorta: 0xc98a3a, sondurucu: 0xb3261a, kupa: 0xf0ece2 }[ad] ?? 0x4A5054), 0, 0, 0);
  return g;
}

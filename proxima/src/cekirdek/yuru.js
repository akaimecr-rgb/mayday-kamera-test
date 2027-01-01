// NPC yürüyüşü: ızgara yolu izler. n = {p, yaw, yol, yolH}
import { uz2, aciYakla } from './geo.js';
/** true dönerse vardı. yaw: model yönü (ileri = sin,cos). */
export function yuru(O, n, hedef, hiz, dt, iz, dur = .25) {
  const u = uz2(n.p, hedef); if (u <= dur) { n.hiz = 0; n.yol = null; return true; }
  n.yolT = (n.yolT ?? 0) - dt;
  if ((!n.yol && n.yolT <= 0) || (n.yol && n.yolT <= 0 && uz2(n.yolH, hedef) > .5) || (n.yolH && !n.yolBitti && uz2(n.yolH, hedef) > 3 && n.yolT < .4)) { n.yol = iz.yol(n.p, hedef); n.yolH = [...hedef]; n.yolT = .7; }
  if (!n.yol) { n.hiz = 0; return false; }
  if (!n.yol.length) { n.yol = null; n.yolT = .5; n.hiz = 0; return uz2(n.p, hedef) <= Math.max(dur, .5); }
  const q = n.yol[0], dx = q[0] - n.p[0], dz = q[2] - n.p[2], m = Math.hypot(dx, dz), ad = hiz * dt;
  if (m <= ad + .02) { n.p[0] = q[0]; n.p[2] = q[2]; n.yol.shift(); } else {
    const y = Math.atan2(dx, dz), f = Math.cos(y - n.yaw); n.yaw = aciYakla(n.yaw, y, 1 - Math.exp(-dt * 6)); const k = f < 0 ? .25 : .35 + .65 * f; n.p[0] += dx / m * ad * k; n.p[2] += dz / m * ad * k;
  }
  n.hiz = hiz; return false;
}
export const don = (n, h, dt, k = 6) => { n.yaw = aciYakla(n.yaw, Math.atan2(h[0] - n.p[0], h[2] - n.p[2]), 1 - Math.exp(-dt * k)); };

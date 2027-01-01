// Birinci şahıs (varsayılan) + omuz üstü üçüncü şahıs (V). Duvara girmez; yüzerken de ufuk sabittir, sallantının üst sınırı vardır (mide bulandırma).
import * as T from 'three';
import { isin } from '../cekirdek/geo.js';
import { GOZ } from '../cekirdek/oyuncu.js';
const D = T.MathUtils.damp, C = T.MathUtils.clamp;
export class Kamera {
  constructor(k) { this.k = k; this.fps = true; this.fovF = 80; this.sallanti = true; this.faz = 0; this.hzS = 0; this.dus = 0; this.dusV = 0; this.alc = 0; this.rol = 0; this.tep = 0; this.tepV = 0; this.vy = 0; this.uz = 2.5; this.om = .5; this.p = new T.Vector3(); this.piv = new T.Vector3(); this.sal = 0; this.fovH = 62; this.yon = new T.Vector3(); this.ilk = true; }
  /** Kamera şu an gözün içinde mi. */
  aktif(o) { return o.koltuk != null || o.kapsul != null || this.fps && !o.bin; } /* ineğe binince ikisini birden gösteren arka kamera */
  /** Küçük baş tepkisi (vurma, çarpma): radyan. */
  vur(x) { this.tepV += Math.max(-.05, Math.min(.05, x)) * 22; }
  /** 16:9'daki yatay açı → dikey açı (geniş ekranda yanlar açılır, ortası büyümez). */
  dikeyFov() { return 2 * Math.atan(Math.tan(this.fovF * Math.PI / 360) * 9 / 16) * 180 / Math.PI; }
  goz(O, o, p, yaw, pitch, dt, sarsma) {
    const s = O.s, S = this.sallanti ? 1 : 0, uc = o.yer === 'dis' || o.yer === 'ic' && s.g < O.d.yercekimi.esik && o.koltuk == null, olu = o.olu > 0, yikik = olu || o.sersem > .35 && /^(dustu|kaydi|savruldu|sarsildi|itildi)$/.test(o.sersemTur ?? '') && !uc, t = s.t;
    if (o.sersem > 0 && !(this.ses > 0) && !yikik) this.vur(o.sersemTur === 'carpti' ? -.05 : .04); this.ses = o.sersem;
    // iniş: düşüş hızına göre kısa çömelme; tavan 11 cm
    if (dt) { if (!uc && this.vy < -1.6 && o.v[1] > -.3 && o.yerde) this.dusV -= Math.min(1.5, -this.vy * .24); this.vy = o.v[1]; const n = Math.max(1, Math.ceil(dt / .02)), h = Math.min(dt, .1) / n; for (let i = 0; i < n; i++) { this.dusV += (-this.dus * 190 - this.dusV * 19) * h; this.dus = C(this.dus + this.dusV * h, -.11, .03); this.tepV += (-this.tep * 160 - this.tepV * 17) * h; this.tep = C(this.tep + this.tepV * h, -.07, .07); } }
    const hz = uc || o.koltuk != null ? 0 : o.hiz; this.faz += dt * (hz / (o.kosuyor ? .62 : .42)) * Math.PI * .5; this.hzS = D(this.hzS, Math.min(1, hz / 2.6) * (o.kosuyor ? 1.45 : 1), 7, dt);
    const boy = o.kapsul != null ? .5 : o.koltuk != null ? 1.06 + (o.beden === 'yolcu' ? .25 : 0) : GOZ[o.beden] ?? 1.2, al = yikik ? boy - (olu ? .3 : .55) : 0; this.alc = D(this.alc, al, yikik ? 9 : 5, dt); this.rol = D(this.rol, yikik ? (olu ? .5 : .16 * S) * (o.i % 2 ? -1 : 1) : 0, yikik ? 7 : 4, dt);
    const py = p[1] + boy + (o.bin ? .5 : 0); if (this.ilk) { this.piv.set(p[0], py, p[2]); this.ilk = false; this.alc = al; } this.piv.x = p[0]; this.piv.z = p[2]; this.piv.y = D(this.piv.y, py, uc ? 14 : 22, dt); if (Math.abs(this.piv.y - py) > 1.2) this.piv.y = py;
    const sx = Math.cos(yaw), sz = -Math.sin(yaw), on = o.koltuk != null || o.kapsul != null ? 0 : .1, yn = Math.cos(this.faz) * .008 * this.hzS * S, dk = -Math.abs(Math.sin(this.faz)) * .016 * this.hzS * S + (uc ? Math.sin(t * .9) * .008 * S : 0); this.sal = D(this.sal, sarsma, 8, dt); const sr = Math.min(1, this.sal) * .016 * (uc ? 0 : 1);
    this.cz = D(this.cz ?? 0, o.cek ? (s.inek.asil ? .13 : -.03) : 0, 8, dt); this.ky = D(this.ky ?? 0, o.kilavuz ? .3 : 0, 5, dt); const tt = o.cek && s.inek.asil ? S * .006 : 0, il = on + this.cz - this.ky - (this.bn = D(this.bn ?? 0, o.bin ? .75 : 0, 5, dt));
    this.p.set(this.piv.x - Math.sin(yaw) * il + sx * (yn + Math.sin(t * 37) * sr), this.piv.y - this.alc + dk + this.dus + Math.sin(t * 43 + 1) * sr + Math.sin(t * 51) * tt, this.piv.z - Math.cos(yaw) * il + sz * yn);
    const T_ = O.h.v.tavan; if (o.yer === 'ic' && this.p.y > T_ - .12) this.p.y = T_ - .12; this.k.position.copy(this.p); const K = s.kalkis, eg = K ? Math.min(1, K.t / 5) * Math.max(0, 1 - Math.max(0, K.t - 36) / 10) : 0;
    this.k.rotation.set(C(pitch + (S ? this.tep : this.tep * .3) - this.cz * .35 + eg * (.1 + Math.sin(t * 31) * .004 * sarsma), -1.5, 1.5), yaw, this.rol + eg * (Math.sin(t * .9) * .04 + Math.sin(t * 27) * .005 * sarsma), 'YXZ');
    this.fovAyar(this.dikeyFov() + (o.kosuyor && S ? 2.5 : 0), dt); this.uz = 0; return 0;
  }
  fovAyar(fov, dt) { if (Math.abs(this.k.fov - fov) > .03) { this.k.fov = Math.abs(this.k.fov - fov) > 12 || !dt ? fov : D(this.k.fov, fov, 6, dt); this.k.updateProjectionMatrix(); } }
  guncelle(O, o, p, yaw, pitch, dt, sarsma, tablet = 0) {
    if (this.aktif(o)) return this.goz(O, o, p, yaw, pitch, dt, sarsma); if (tablet > .001 && !this.tabF) { const f = this.fps; this.tabF = true; this.guncelle(O, o, p, yaw, pitch, dt, sarsma); const a = this.k.position.clone(), uz = this.uz, om = this.om; this.fps = true; this.guncelle(O, o, p, yaw, pitch, 0, sarsma); this.fps = f; this.uz = uz; this.om = om; this.tabF = false; const e = Math.min(1, tablet * 1.12), k = e * e * (3 - 2 * e); this.k.position.lerpVectors(a, this.k.position, k); return this.uz; }
    const fps = this.fps && !o.bin, dis = o.yer === 'dis', ist = o.yer === 'ist', uc = dis || !ist && O.s.g < O.d.yercekimi.esik, c = Math.cos(pitch), f = this.yon.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c), sx = Math.cos(yaw), sz = -Math.sin(yaw);
    const boy = o.beden === 'yolcu' ? .34 : 0, by = o.olu > 0 ? .55 : (fps ? 1.12 : 1.16) + boy, py = p[1] + (o.cek ? .95 : by); if (this.ilk) { this.piv.set(p[0], py, p[2]); this.ilk = false; } this.piv.x = p[0]; this.piv.z = p[2]; this.piv.y = D(this.piv.y, py, 14, dt); if (Math.abs(this.piv.y - py) > 1.2) this.piv.y = py;
    let u = 0; if (fps) this.p.copy(this.piv).addScaledVector(f, .12);
    else {
      const hedef = o.bin ? 3.4 : dis ? 4.2 : o.kilavuz ? 2.9 : o.cek ? 2.7 : 2.45, K = dis ? O.h.v.dis.kutular : ist ? O.h.istKutular : o.kapsul != null ? (this.bosK ??= O.h.kutular.filter(k => k.ad === 'duvar')) : O.h.kutular, omH = dis ? .3 : o.cek ? .15 : .46; let om = isin([this.piv.x, this.piv.y, this.piv.z], [sx, 0, sz], K, omH + .15, .12) - .15; if (!dis && !ist && this.piv.x < 4.7) om = Math.min(om, C((4.75 - Math.sign(sx) * this.piv.x) / Math.max(.05, Math.abs(sx)), .05, 9)); this.om = D(this.om, C(om, .02, omH), 10, dt);
      const a = [this.piv.x + sx * this.om, this.piv.y + .12, this.piv.z + sz * this.om], d = [-f.x, -f.y + .06, -f.z]; u = isin(a, d, K, hedef, .16); if (dis && this.engel) u = Math.min(u, this.engel(a, d, hedef)); if (!dis) { const I = O.h.v.ist; let S = ist ? [I.sinir[0], I.sinir[1], this.piv.x < I.tunelX ? -3.3 : I.sinir[2], this.piv.x < I.tunelX ? -.7 : I.sinir[3]] : O.h.sinir; const kod = !ist && this.piv.x > 4.7, t = ist ? (this.piv.x < I.tunelX ? I.tavanTunel : 4.4) : kod ? 2.75 : O.h.v.tavan; if (kod) S = [O.s.hk.ic > .7 && Math.abs(this.piv.z + 2) < .7 ? 2.2 : 5.05, 8.2, -4.2, .15]; for (const [i, lo, hi] of [[0, S[0] + .22, S[1] - .22], [1, .16, t - .22], [2, S[2] + .4, S[3] - .3]]) { if (d[i] > 1e-6) u = Math.min(u, (hi - a[i]) / d[i]); else if (d[i] < -1e-6) u = Math.min(u, (lo - a[i]) / d[i]); } } u = Math.max(.35, u);
      this.uz = u < this.uz ? D(this.uz, u, 30, dt) : D(this.uz, u, 5, dt); this.p.set(a[0] + d[0] * this.uz, a[1] + d[1] * this.uz, a[2] + d[2] * this.uz); if (!dis) this.p.y = C(this.p.y, .14, ist ? 4.3 : (this.p.x > 5 ? 2.75 : O.h.v.tavan) - .15);
    }
    // halat çekme: ikisini yandan gören, en açık tarafa kurulan kamera
    if (o.cek) { const n = O.s.inek, mx = (p[0] + n.p[0]) / 2, mz = (p[2] + n.p[2]) / 2, t = Math.atan2(p[0] - n.p[0], p[2] - n.p[2]); if (this.cekA == null) { let en = -1; for (const a of [1.5, -1.5, 1.15, -1.15, .8, -.8, 1.9, -1.9]) { const d = [Math.sin(t + a), 0, Math.cos(t + a)]; let u = isin([mx, 1.35, mz], d, O.h.kutular, 3.5, .15); for (const [i, lo, hi] of [[0, -4.7, 4.7], [2, O.h.sinir[2] + .4, O.h.sinir[3] - .4]]) if (Math.abs(d[i]) > 1e-6) u = Math.min(u, ((d[i] > 0 ? hi : lo) - (i ? mz : mx)) / d[i]); u -= Math.abs(Math.abs(a) - 1.5) * .25; if (u > en) { en = u; this.cekA = t + a; this.cekU = Math.max(1.2, u); } } this.cekK = 0; this.cekP = this.p.clone(); this.cekQ = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')); }
      this.cekK = Math.min(1, this.cekK + dt * 2.2); const e = this.cekK * this.cekK * (3 - 2 * this.cekK), h = new T.Vector3(mx + Math.sin(this.cekA) * this.cekU, 1.4, mz + Math.cos(this.cekA) * this.cekU); this.k.position.copy(this.cekP).lerp(h, e); const M = new T.Matrix4().lookAt(h, new T.Vector3(mx, .85, mz), new T.Vector3(0, 1, 0)); this.k.quaternion.copy(this.cekQ).slerp(new T.Quaternion().setFromRotationMatrix(M), e); this.uz = 2; return this.uz; } this.cekA = null;
    this.sal = D(this.sal, sarsma, 8, dt); const t = O.s.t, s = uc ? 0 : this.sal * .035; this.k.position.set(this.p.x + Math.sin(t * 37) * s, this.p.y + Math.sin(t * 43 + 1) * s, this.p.z); const K = O.s.kalkis, eg = K ? Math.min(1, K.t / 5) * Math.max(0, 1 - Math.max(0, K.t - 36) / 10) : 0; this.k.rotation.set(pitch + eg * (.1 + Math.sin(t * 31) * .004 * sarsma), yaw, eg * (Math.sin(t * .9) * .05 + Math.sin(t * 27) * .006 * sarsma), 'YXZ');
    this.fovAyar(this.fovH + (o.kosuyor ? 4 : 0) + (fps ? 8 : 0), dt); return this.uz;
  }
}

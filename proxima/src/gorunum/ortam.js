// Yolun görüntüsü: atmosfer (kızıl → mavi → siyah), bölgelerin ışığı, sisi ve pencereden görünenler. Kural içermez.
import * as T from 'three';
import { Rasgele } from '../cekirdek/rasgele.js';
const D = T.MathUtils.damp, L = (a, b, k) => a + (b - a) * k, C = x => Math.max(0, Math.min(1, x));
/** sis: renk, yog; hemi: renk, kat; tint: son renk çarpanı; perde: [r,g,b,opaklık] pencere dışını boyar; gunes: büyüklük; lamba: sıcak ışık katı */
const B = {
  yok: { sis: 0x123c49, yog: .034, hemi: 0x3f7f92, kat: 1, tint: [1, 1, 1], perde: [0, 0, 0, 0], gunes: 1, lamba: 1 },
  enkaz: { sis: 0x3a2c20, yog: .034, hemi: 0x8a7458, kat: 1, tint: [1.05, .99, .91], perde: [.09, .06, .035, .45], gunes: .8, lamba: 1 },
  firtina: { sis: 0x4a2410, yog: .036, hemi: 0xb06a34, kat: 1.2, tint: [1.13, .97, .82], perde: [.35, .12, .03, .35], gunes: 3.4, lamba: .95 },
  buz: { sis: 0x3c6478, yog: .05, hemi: 0x9fd0e8, kat: 1.45, tint: [.86, 1, 1.14], perde: [.16, .27, .34, .62], gunes: 1.2, lamba: .72 },
  karanlik: { sis: 0x020507, yog: .075, hemi: 0x18303c, kat: .34, tint: [.86, .93, 1.04], perde: [0, 0, 0, .93], gunes: 0, lamba: .78 },
  istasyon: { sis: 0x14302a, yog: .042, hemi: 0x4a8a74, kat: .85, tint: [.93, 1.05, .95], perde: [.01, .035, .03, .4], gunes: .6, lamba: .9 },
  manyetik: { sis: 0x2a1848, yog: .042, hemi: 0x7a55c0, kat: 1.05, tint: [1.02, .9, 1.16], perde: [.05, .02, .12, .5], gunes: .7, lamba: .9 },
  varis: { sis: 0x3a1a18, yog: .034, hemi: 0xa05a48, kat: 1.05, tint: [1.08, .96, .92], perde: [.12, .03, .02, .3], gunes: .6, lamba: 1 },
};
const kup = 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', GUR = 'float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}';
class Yer { // bir sahnedeki (iç ya da dış) kopya
  constructor(sahne, dis) {
    this.g = new T.Group(); sahne.add(this.g); this.dis = dis; const r = new Rasgele(77);
    this.perdeM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, uniforms: { c: { value: new T.Vector4() }, gok: { value: 0 }, t: { value: 0 }, sm: { value: 0 }, ck: { value: 0 } }, vertexShader: kup, fragmentShader: `varying vec3 v;uniform vec4 c;uniform float gok,t,sm,ck;${GUR}
      void main(){vec3 r=c.rgb;float a=c.a;float b=n(v*vec3(3.,3.,2.)+vec3(0.,0.,t*.05));r*=.6+.8*b;
      if(sm>0.){float q=n(v*4.+vec3(t*.06,0.,t*.09)),w=pow(1.-abs(q-.5)*2.,9.);r+=mix(vec3(.35,.12,.9),vec3(.1,.8,.6),n(v*2.))*w*sm*(.7+3.*ck);r+=vec3(.5,.4,.9)*ck*ck*.8;a=max(a,sm*(.35+w*.5+ck*.4));}
      if(gok>0.){float y=v.y*.5+.5;float bl=smoothstep(.45,.75,n(v*vec3(5.,9.,2.)+vec3(0.,0.,t*2.2)));vec3 k1=mix(vec3(.62,.13,.025),vec3(.20,.035,.03),y),k2=mix(vec3(.16,.34,.58),vec3(.02,.08,.30),y);float m=smoothstep(1.,2.,gok),e=1.-smoothstep(2.,3.,gok);vec3 s=mix(k1,k2,m)+bl*mix(vec3(.20,.06,.02),vec3(.16),m);r=s*(.25+.75*e);a=e*(1.-.0*bl);}
      gl_FragColor=vec4(r,a);}` }); const pm = new T.Mesh(new T.SphereGeometry(880, 40, 26), this.perdeM); pm.frustumCulled = false; pm.renderOrder = 1; this.g.add(pm);
    // kaya / buz parçaları
    const kg = new T.IcosahedronGeometry(1, 1), p = kg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .28 * Math.sin(p.getX(i) * 7 + p.getY(i) * 5) + .2 * Math.sin(p.getZ(i) * 9); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .8, p.getZ(i) * k); } kg.computeVertexNormals();
    this.N = 260; this.kM = new T.MeshStandardMaterial({ color: 0x9a8068, roughness: .9, flatShading: true, fog: false, emissive: 0x5a4028, emissiveIntensity: 1.3 }); this.k = new T.InstancedMesh(kg, this.kM, this.N); this.k.frustumCulled = false; this.k.visible = false; this.g.add(this.k); this.P = Array.from({ length: this.N }, () => { const a = r.ara(0, 6.28), u = 13 + Math.pow(r.bir(), 1.9) * 110; return { x: Math.cos(a) * u, y: Math.sin(a) * u, z: r.ara(-420, 160), b: r.ara(.35, 1.1) * (u > 30 ? r.ara(1.6, 6.5) : 1.5), h: r.ara(.7, 1.4), d: r.ara(0, 6), w: r.ara(.1, .8) }; });
    // Dünya / Proxima b
    this.gzM = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, p: { value: 0 } }, vertexShader: 'varying vec3 v,n;void main(){v=normalize(position);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v,n;uniform float t,p;${GUR}void main(){float a=n_(v*3.)*.6+n_(v*7.)*.3+n_(v*15.)*.1;vec3 d=mix(vec3(.03,.12,.28),vec3(.16,.24,.09),smoothstep(.5,.56,a));d=mix(d,mix(vec3(.30,.10,.06),vec3(.55,.30,.16),a),p);float b=smoothstep(.5,.72,n_(v*vec3(4.,8.,4.)+vec3(t*.01,0.,0.)));d=mix(d,vec3(.8,.82,.85),b*.7);float l=max(0.,dot(v,normalize(vec3(.6,.55,.6))));float k=pow(1.-max(0.,n.z),3.);gl_FragColor=vec4(d*(.05+l*1.25)+mix(vec3(.2,.5,1.),vec3(1.,.4,.2),p)*k*(.15+l),1.);}`.replaceAll('float n(vec3', 'float n_(vec3') }); this.gez = new T.Mesh(new T.SphereGeometry(150, 48, 32), this.gzM); this.gez.position.set(-190, -120, -470); this.gez.visible = false; this.g.add(this.gez);
    // ölü istasyon: uzaktaki karaltı
    const is = this.is = new T.Group(), im = new T.MeshStandardMaterial({ color: 0x5a666a, roughness: .8, metalness: .3, fog: false, emissive: 0x2c5450, emissiveIntensity: 1.5 }), ek = (g, x, y, z, rx = 0, rz = 0) => { const q = new T.Mesh(g, im); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); is.add(q); return q; }; ek(new T.TorusGeometry(26, 3.2, 10, 40), 0, 0, 0, .4); ek(new T.CylinderGeometry(4, 6, 46, 14), 0, 0, 0, 1.2); ek(new T.CylinderGeometry(1.1, 1.1, 52, 8), 0, 0, 0, .4, 1.57); ek(new T.BoxGeometry(34, .5, 9), 0, 20, -16, .4, .3); ek(new T.BoxGeometry(12, .5, 9), -14, -26, 10, .6, -.7); ek(new T.SphereGeometry(8, 16, 12), 0, -3, 20); const lm = new T.MeshBasicMaterial({ color: new T.Color(6, .5, .25), fog: false }); this.isL = [0, 1, 2].map(i => { const q = new T.Mesh(new T.SphereGeometry(.7, 8, 6), lm); q.position.set(Math.cos(i * 2.1) * 27, Math.sin(i * 2.1) * 24, 4); is.add(q); return q; }); is.position.set(-16, 13, -118); is.visible = false; this.g.add(is); this.q = new T.Object3D();
  }
  guncelle(dt, O, h, kp, kes) {
    const s = O.s, u = this.perdeM.uniforms; this.g.position.set(kp.x * .0, 0, 0); u.t.value = s.t; u.c.value.set(h.p[0], h.p[1], h.p[2], h.p[3]); u.gok.value = h.gok; u.sm.value = h.sm; u.ck.value = kes; const tas = s.bolge === 'enkaz' || s.bolge === 'buz', bz = s.bolge === 'buz'; this.k.visible = tas && !s.uyku?.gecti;
    if (this.k.visible) { const hz = (bz ? 9 : 26) * (s.doruk ? 1.8 : 1), q = this.q; if (this.bz !== bz) { this.bz = bz; this.kM.color.set(bz ? 0xcfeaf6 : 0x9a8068); this.kM.emissive.set(bz ? 0x5a8aa0 : 0x5a4028); this.kM.roughness = bz ? .25 : .95; } this.P.forEach((p, i) => { p.z += hz * p.h * dt; if (p.z > 160) p.z -= 580; p.d += p.w * dt; q.position.set(p.x, p.y, p.z); q.rotation.set(p.d, p.d * .7, i); q.scale.setScalar(p.b * (bz ? .55 : 1)); q.updateMatrix(); this.k.setMatrixAt(i, q.matrix); }); this.k.instanceMatrix.needsUpdate = true; }
    const yr = s.evre === 'yorunge', vr = s.evre === 'varis'; this.gez.visible = yr || vr; if (this.gez.visible) { this.gzM.uniforms.p.value = vr ? 1 : 0; this.gzM.uniforms.t.value = s.t; this.gez.position.set(vr ? 70 : -190, vr ? 25 : -120, -470); const k = vr ? .4 + .9 * C(s.sefer.i / Math.max(1, s.sefer.say)) : 1.25; this.gez.scale.setScalar(k); this.gez.rotation.y += dt * .01; }
    this.is.visible = s.bolge === 'istasyon' && !s.ist; if (this.is.visible) { this.is.rotation.y += dt * .03; const v = Math.sin(s.t * 3) > .3; for (const l of this.isL) l.visible = v; }
  }
}
export class Ortam {
  constructor(S) { this.S = S; this.ic = new Yer(S.ic, false); this.dis = new Yer(S.dis, true); this.h = null; this.kes = 0; this.r = { sis: new T.Color(), hemi: new T.Color() }; this.disF = new T.Color(0x010305); }
  simsek(g = 1) { this.kes = Math.max(this.kes, g); }
  guncelle(O, dt) {
    const S = this.S, s = O.s, ad = s.evre === 'varis' ? 'varis' : s.bolge ?? 'yok', b = B[ad], K = O.sefer.kalkis; let gok = 0; if (s.evre === 'istasyon') gok = .02; else if (s.kalkis) { const t = s.kalkis.t; gok = t < K.mavi ? .02 + .98 * Math.max(0, t - 6) / (K.mavi - 6) : t < K.siyah ? L(1, 2, (t - K.mavi) / (K.siyah - K.mavi)) : L(2, 3, C((t - K.siyah) / (K.sure - K.siyah - 4))); }
    if (!this.h || dt === 0 || this.tur !== s.sefer?.tur && s.uyku == null && this.sert) { this.h = { p: [...b.perde], tint: [...b.tint], sis: new T.Color(b.sis), hemi: new T.Color(b.hemi), kat: b.kat, yog: b.yog, gunes: b.gunes, lamba: b.lamba, sm: 0 }; this.sert = false; } this.tur = s.sefer?.tur; if (s.uyku?.hal === 'gec') this.sert = true;
    const h = this.h, k = 1 - Math.exp(-dt * .7); h.gok = gok; for (let i = 0; i < 4; i++) h.p[i] += (b.perde[i] - h.p[i]) * k; for (let i = 0; i < 3; i++) h.tint[i] += (b.tint[i] - h.tint[i]) * k; h.sis.lerp(this.r.sis.set(b.sis), k); h.hemi.lerp(this.r.hemi.set(b.hemi), k); for (const a of ['kat', 'yog', 'gunes', 'lamba']) h[a] += (b[a] - h[a]) * k; h.sm = D(h.sm, ad === 'manyetik' ? 1 : 0, 1, dt); this.kes = Math.max(0, this.kes - dt * 2.4); const kes = this.kes * (.6 + .4 * Math.sin(s.t * 60));
    S.ic.fog.color.copy(h.sis); S.ic.fog.density = h.yog; const I = S.isik; I.hemi.color.copy(h.hemi); I.hemiK = h.kat * (1 + kes * 2.5) * (gok > 0 && gok < 2.6 ? 1.25 : 1); I.kat = h.lamba; const g = gok ? Math.max(0, gok - 2) : 1; for (const u of [S.uzay, S.uzay2]) { u.gK = h.gunes * g; u.yK = g; }
    const kr = s.evre === 'kalkis' ? C(1.2 - gok) : 0; S.renk.uniforms.tn.value.set(h.tint[0] + kr * .1, h.tint[1] - kr * .03, h.tint[2] - kr * .1); const o = s.oy[S.benI]; this[o?.yer === 'dis' ? 'dis' : 'ic'].guncelle(dt, O, h, S.k.position, Math.max(0, kes)); S.gunesK = ad === 'karanlik' ? .05 : ad === 'firtina' ? 1.5 : 1;
  }
}

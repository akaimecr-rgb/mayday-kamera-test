// Küçük, elle boyanmış hissi veren dokular (tuvalde üretilir): bölme kapısı, parçacık, yıldız parıltısı.
import * as T from 'three';
const tv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
let s = 5; const r = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + s / 2147483647 * (b - a); };
const isin = (c0, c1, us = 1) => tv(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, c0); g.addColorStop(.35 * us, c1); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
export const Yama = {
  kapi: () => tv(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a666a'); g.addColorStop(1, '#3c474b'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2b3438'; x.fillRect(18, 40, w - 60, 180); x.fillRect(18, 262, w - 60, 200); x.fillStyle = '#4d595d'; x.fillRect(26, 48, w - 76, 164); x.fillRect(26, 270, w - 76, 184);
    x.save(); x.beginPath(); x.rect(w - 30, 0, 30, h); x.clip(); x.fillStyle = '#c98f2c'; x.fillRect(w - 30, 0, 30, h); x.fillStyle = '#1d2326'; for (let i = -1; i < 14; i++) { x.beginPath(); x.moveTo(w - 34, i * 44); x.lineTo(w + 4, i * 44 - 26); x.lineTo(w + 4, i * 44 - 4); x.lineTo(w - 34, i * 44 + 22); x.fill(); } x.restore();
    for (let i = 0; i < 260; i++) { x.globalAlpha = r(.05, .22); x.fillStyle = r() > .5 ? '#1c2326' : '#8d9a9c'; x.fillRect(r(0, w), r(0, h), r(1, 26), r(1, 2.5)); } for (let i = 0; i < 26; i++) { x.globalAlpha = r(.05, .16); x.fillStyle = '#7a3f1e'; const a = r(0, w), b = r(0, h); x.fillRect(a, b, r(2, 7), r(20, 90)); } x.globalAlpha = 1;
  }),
  hale: () => isin('rgba(255,255,255,1)', 'rgba(255,255,255,.28)', .6), duman: () => isin('rgba(255,255,255,.5)', 'rgba(255,255,255,.22)', 1.4), nokta: () => isin('rgba(255,255,255,1)', 'rgba(255,255,255,.9)', 1),
};

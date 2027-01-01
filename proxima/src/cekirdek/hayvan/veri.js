// Hayvan sayıları: src/veri/hayvan.json. Tarayıcıda fetch, Node'da dosya.
const U = new URL('../../veri/hayvan.json', import.meta.url);
export const D = U.protocol === 'file:' ? JSON.parse((await import('node:' + 'fs')).readFileSync(U)) : await (await fetch(U)).json();

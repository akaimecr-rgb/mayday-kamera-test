// Ağ ayarı, tek yer.
// - bulusma: null → PeerJS'in ücretsiz genel buluşma sunucusu (yalnız tanıştırır, oyun verisi oradan geçmez). Kendi sunucumuz: {host, port, path, secure}.
// - stun: bilgisayarın dış adresini öğrenir. turn: doğrudan bağlanamayan ağlar için aktarma sunucusu; şimdilik yok.
//   Eklemek için: turn: [{ urls: 'turn:sunucu:3478', username: 'ad', credential: 'parola' }]  (parola sayfada herkese görünür; süreli parola verilmeli)
export const AG = {
  bulusma: null,
  stun: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }],
  turn: [],
  onEk: 'proxima-gemi-1-',
};
export const buzlar = () => [...AG.stun, ...AG.turn];
/** Yerel deneme: localhost'ta `?bulusma=9123` kendi makinendeki `peer` sunucusunu kullanır. Yayında yok sayılır. */
if (typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { const p = +new URLSearchParams(location.search).get('bulusma'); if (p) { AG.bulusma = { host: location.hostname, port: p, path: '/', secure: false }; AG.stun = []; } }

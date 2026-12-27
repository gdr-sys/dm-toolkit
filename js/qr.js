/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   QR.JS — Disegna un codice QR sul dispositivo, senza chiedere niente
   a siti esterni (il link del tavolo non esce dall'app).
   QR.svg(testo) → stringa SVG. Testo fino a 213 caratteri semplici
   (versioni 1-10, correzione media).
   ============================================================ */
const QR = (() => {
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCCHI = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const ALLINEA = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const totali = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return Math.floor(r / 8); };
  const dati = (v) => totali(v) - EC[v] * BLOCCHI[v];
  const per = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((b >>> i) & 1) * a; } return z; };
  const divisore = (g) => { const r = new Array(g).fill(0); r[g - 1] = 1; let x = 1; for (let i = 0; i < g; i++) { for (let j = 0; j < g; j++) { r[j] = per(r[j], x); if (j + 1 < g) r[j] ^= r[j + 1]; } x = per(x, 2); } return r; };
  const resto = (d, div) => { const r = div.map(() => 0); d.forEach((b) => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= per(c, f); }); }); return r; };

  const matrice = (testo) => {
    const byte = [...new TextEncoder().encode(testo)];
    let v = 1;
    while (v <= 10 && 4 + (v < 10 ? 8 : 16) + byte.length * 8 > dati(v) * 8) v++;
    if (v > 10) throw new Error('testo troppo lungo per il QR');
    const bit = [], metti = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push((x >>> i) & 1); };
    metti(4, 4); metti(byte.length, v < 10 ? 8 : 16); byte.forEach((b) => metti(b, 8));
    const cap = dati(v) * 8;
    metti(0, Math.min(4, cap - bit.length)); metti(0, (8 - bit.length % 8) % 8);
    for (let p = 0xec; bit.length < cap; p ^= 0xec ^ 0x11) metti(p, 8);
    const cw = []; for (let i = 0; i < bit.length; i += 8) cw.push(parseInt(bit.slice(i, i + 8).join(''), 2));
    // Blocchi con la loro correzione, poi intrecciati
    const nb = BLOCCHI[v], ne = EC[v], tot = totali(v), corti = nb - tot % nb, lung = Math.floor(tot / nb), div = divisore(ne), bl = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = cw.slice(k, k + lung - ne + (i < corti ? 0 : 1)); k += d.length; const e = resto(d, div); if (i < corti) d.push(null); bl.push([...d, ...e]); }
    const seq = []; for (let i = 0; i < bl[0].length; i++) bl.forEach((b) => { if (b[i] !== null) seq.push(b[i]); });

    const n = v * 4 + 17, m = Array.from({ length: n }, () => new Array(n).fill(0)), fisso = Array.from({ length: n }, () => new Array(n).fill(false));
    const set = (x, y, s) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = s ? 1 : 0; fisso[y][x] = true; } };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } });
    const al = ALLINEA[v], u = al.length - 1;
    al.forEach((cx, i) => al.forEach((cy, j) => { if ((i === 0 && j === 0) || (i === 0 && j === u) || (i === u && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const formato = (mask) => {
      let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);   // correzione M = 00
      const b = ((mask << 10) | r) ^ 0x5412, g = (i) => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i));
      set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i));
      for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i));
      set(8, n - 8, 1);
    };
    formato(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, (b >>> i) & 1); set(c, a, (b >>> i) & 1); } }
    let i = 0;
    for (let d = n - 1; d >= 1; d -= 2) { if (d === 6) d = 5; for (let w = 0; w < n; w++) for (let j = 0; j < 2; j++) { const x = d - j, su = ((d + 1) & 2) === 0, y = su ? n - 1 - w : w; if (!fisso[y][x] && i < seq.length * 8) { m[y][x] = (seq[i >>> 3] >>> (7 - (i & 7))) & 1; i++; } } }
    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => (x * y) % 2 + (x * y) % 3, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2];
    const applica = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fisso[y][x] && MASK[k](x, y) === 0) m[y][x] ^= 1; };
    const pena = () => {
      let p = 0, neri = 0;
      const linea = (g) => { const s = g.join(''); (s.match(/0{5,}|1{5,}/g) || []).forEach((t) => { p += t.length - 2; }); for (let k = 0; k + 11 <= n; k++) { const t = s.substr(k, 11); if (t === '10111010000' || t === '00001011101') p += 40; } };
      for (let y = 0; y < n; y++) { linea(m[y]); linea(m.map((r) => r[y])); }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { neri += m[y][x]; if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3; }
      return p + Math.floor(Math.abs(neri * 20 - n * n * 10) / (n * n)) * 10;
    };
    let meglio = 0, min = Infinity;
    for (let k = 0; k < 8; k++) { applica(k); formato(k); const p = pena(); if (p < min) { min = p; meglio = k; } applica(k); }
    applica(meglio); formato(meglio);
    return m;
  };

  const svg = (testo) => {
    const m = matrice(testo), n = m.length;
    let d = '';
    m.forEach((r, y) => r.forEach((c, x) => { if (c) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }));
    return '<svg viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="Codice QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  };
  return { svg, matrice };
})();

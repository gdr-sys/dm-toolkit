/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   GRUPPO.JS — Quello che il master vuole sapere del gruppo senza
   aprire le schede:
     - quanto è difficile un mostro, da solo, per questo gruppo
       (elenco del Compendio). Due regole diverse: soglie del 2014
       con il moltiplicatore, budget di PE del 2024
     - lingue, scurovisione, resistenze e immunità nel Party
   I dati stanno in camp.party; quelli di chi usa Pocket Hero
   arrivano da soli con la scheda (js/pg-da-scheda.js).
   ============================================================ */

const Gruppo = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const party = () => App.getActiveCampaign()?.party || [];

  // ── Difficoltà ── PE per personaggio, livelli 1-20
  const S2014 = [[25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800], [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
  const S2024 = [[50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100], [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];
  const PE = [10, 200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000];
  const NOMI = { banale: 'Banale', facile: 'Facile', media: 'Media', difficile: 'Difficile', mortale: 'Mortale' };
  const livelli = () => party().map((p) => Math.max(1, Math.min(20, Number(p.livello) || 1)));

  // Il calcolo delle soglie si fa una volta sola per tutto l'elenco
  const metro = () => {
    const l = livelli(); if (!l.length) return null;
    const vecchie = App.getActiveCampaign()?.system === '5e2014', tab = vecchie ? S2014 : S2024;
    const s = tab[0].map((_, i) => l.reduce((n, x) => n + tab[x - 1][i], 0)), per = !vecchie ? 1 : l.length < 3 ? 1.5 : l.length > 5 ? 0.5 : 1;
    return (gs) => {
      if (gs == null || gs === '' || !(gs >= 0)) return '';
      const pe = (({ 0.125: 25, 0.25: 50, 0.5: 100 })[gs] ?? PE[gs] ?? 0) * per; if (!pe) return '';
      // 2014: la soglia è da dove comincia. 2024: il budget è fin dove arriva
      if (vecchie) return pe >= s[3] ? 'mortale' : pe >= s[2] ? 'difficile' : pe >= s[1] ? 'media' : pe >= s[0] ? 'facile' : 'banale';
      return pe > s[2] ? 'mortale' : pe > s[1] ? 'difficile' : pe > s[0] ? 'media' : pe > s[0] / 2 ? 'facile' : 'banale';
    };
  };
  const pillola = (k) => k ? '<span class="comp-diff" data-k="' + k + '" title="Difficoltà di uno solo contro il tuo gruppo">' + NOMI[k] + '</span>' : '';
  // Riga in cima all'elenco: contro chi si misura
  const spiega = () => {
    const l = livelli(), sel = document.getElementById('comp-filter-diff'); if (sel) sel.hidden = !l.length;
    if (!l.length) return '<p class="comp-diff-nota">Metti i personaggi nel Party, in Sessione: accanto a ogni mostro vedrai quanto è difficile per loro.</p>';
    const a = Math.min(...l), b = Math.max(...l);
    return '<p class="comp-diff-nota">Quanto è difficile un mostro, da solo, per il tuo gruppo: ' + (l.length === 1 ? 'un personaggio' : l.length + ' personaggi') + ' di livello ' + (a === b ? a : 'da ' + a + ' a ' + b) + '.</p>';
  };

  // ── Lingue e resistenze ──
  const pezzi = (s) => String(s || '').split(/[,;\n]|\s+e\s+(?=[A-ZÀ-Ý])/).map((x) => x.trim().replace(/\.$/, '')).filter((x) => x && x !== '—');
  const RIGHE = [['lingue', 'Parla'], ['scurovisione', 'Vede al buio'], ['resistenze', 'Resiste a'], ['immunita', 'Immune a'], ['vulnerabilita', 'Debole a']];
  const carta = (pg) => {
    const l = RIGHE.filter(([k]) => String(pg[k] || '').trim());
    return l.length ? '<dl class="pa-righe">' + l.map(([k, n]) => '<div><dt>' + n + '</dt><dd>' + esc(pezzi(pg[k]).join(', ')) + '</dd></div>').join('') + '</dl>' : '';
  };
  // Sotto le carte: chi parla cosa, chi resiste a cosa
  const sguardo = (l) => {
    let el = document.getElementById('party-sguardo'); const lista = document.getElementById('party-list'); if (!lista) return;
    if (!el) { el = document.createElement('div'); el.id = 'party-sguardo'; lista.after(el); }
    const chi = (k) => { const m = new Map(); l.forEach((p) => pezzi(p[k]).forEach((x) => { const c = x.toLowerCase(); if (!m.has(c)) m.set(c, [x.replace(/^./, (y) => y.toUpperCase()), []]); if (!m.get(c)[1].includes(p.nome)) m.get(c)[1].push(p.nome); })); return [...m.values()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'it')); };
    const tutti = (n) => (l.length > 1 && n.length === l.length ? 'tutti' : n.map(esc).join(', '));
    const blocchi = [['lingue', 'Lingue del gruppo'], ['resistenze', 'Resistenze'], ['immunita', 'Immunità']].map(([k, t]) => [t, chi(k)]).filter((x) => x[1].length);
    // Con un solo personaggio direbbe le stesse cose della sua carta
    el.innerHTML = l.length > 1 ? blocchi.map(([t, v]) => '<div class="pa-insieme"><h3>' + t + '</h3><ul>' + v.map(([x, n]) => '<li><b>' + esc(x) + '</b> ' + tutti(n) + '</li>').join('') + '</ul></div>').join('') : '';
  };

  return { metro, pillola, spiega, carta, sguardo, NOMI };
})();

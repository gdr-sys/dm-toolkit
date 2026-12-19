/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   CARTOGRAFO-BATTAGLIA-SCENE-NUOVE.JS — Altre scene delle battle map:
   nave (ponte e arrembaggio), castello (sala del trono, tempio,
   banchetto). Usano gli stessi strumenti di cartografo-battaglia-scene.js
   (CartoBattagliaScene._aiuti) e si aggiungono al suo elenco: il
   motore le trova da sole, come le altre.
   ============================================================ */

(() => {
  if (typeof CartoBattagliaScene === 'undefined') return;
  const A = CartoBattagliaScene._aiuti;
  const { metti, merci, lanterna, _stanze } = A;

  /* ══════════════ NAVE ══════════════ */
  const NOMI_NAVE = ['Sirena Nera', 'Fortuna di Mare', 'Gabbiano d\'Argento', 'Vedova Salata', 'Stella del Sud', 'Regina delle Secche', 'Lama del Vento', 'Balena Zoppa'];
  // Scafo visto dall'alto, orizzontale: poppa dritta, prua a punta. t = 0 poppa, t = 1 prua.
  const _scafo = (k, u0, cw, L, B, destra = true) => {
    const hw = (t) => t < 0 || t > 1 ? 0 : (B / 2) * (t < 0.08 ? 0.82 + t / 0.08 * 0.18 : t < 0.5 ? 1 : 1 - ((t - 0.5) / 0.5) ** 2);
    const tDi = (u) => destra ? (u - u0) / L : (u0 + L - u) / L;
    const uDi = (t) => destra ? u0 + t * L : u0 + L - t * L;
    const dentro = (u, w, m = 0) => Math.abs(w - cw) < hw(tDi(u)) - m;
    const su = [], giu = [];
    for (let i = 0; i <= 64; i++) { const t = i / 64; su.push([uDi(t), cw - hw(t)]); giu.push([uDi(t), cw + hw(t)]); }
    const d = 'M' + su.concat(giu.reverse()).map(([u, w]) => k.n1(k.X(u)) + ' ' + k.n1(k.Y(w))).join('L') + 'Z';
    return { d, dentro, hw, tDi, uDi, cw, L, B, destra };
  };
  // Disegna lo scafo e posa gli oggetti del ponte; "fianchi" dice da che lati ci sono i cannoni
  const _ponte = (k, s, opz = {}) => {
    const { r, S, n1 } = k;
    const { fianchi = [-1, 1], scialuppa = true, latoBarca = null } = opz;
    // Ombra e schiuma attorno allo scafo, poi il ponte e il parapetto
    k.L.terra += `<path d="${s.d}" fill="#000" opacity="0.45" filter="url(#carto-b12)" transform="translate(${n1(S * 0.25)} ${n1(S * 0.35)})"/>` +
      `<path d="${s.d}" fill="none" stroke="#eef6f4" stroke-width="${n1(S * 0.7)}" opacity="0.45" filter="url(#carto-b12)"/>` +
      `<path d="${s.d}" fill="url(#bm-p-terreno-legno)"/>` +
      `<path d="${s.d}" fill="none" stroke="#000" stroke-width="${n1(S * 0.9)}" opacity="0.25" filter="url(#carto-b12)" clip-path="url(#bm-c-${opz.id || 'scafo'})"/>`;
    k.L.defs += `<clipPath id="bm-c-${opz.id || 'scafo'}"><path d="${s.d}"/></clipPath>`;
    k.L.alto += `<path d="${s.d}" fill="none" stroke="#2a1c12" stroke-width="${n1(S * 0.34)}" stroke-linejoin="round"/><path d="${s.d}" fill="none" stroke="#9a6a3a" stroke-width="${n1(S * 0.16)}" stroke-linejoin="round"/>`;
    const u = (t) => s.uDi(t), giro = s.destra ? 0 : 180;
    // Alberi maestri sulla linea di mezzo: le vele stanno sopra a tutto
    const nA = s.L > 17 ? 3 : 2, tA = nA === 3 ? [0.28, 0.52, 0.76] : [0.34, 0.66];
    tA.forEach((t) => { k.L.alto += k.spr('albero-maestro', u(t), s.cw, Math.min(s.B * 1.05, 6.5), 90 + giro); k.occupa(u(t), s.cw, 0.7); });
    k.segna(u(tA[0]), s.cw - 1.2, 'Albero maestro', 'Tre quarti di copertura. Si sale sulle sartie (Atletica CD 10): da lassù si vede tutto il ponte.');
    // Timone e scale del cassero, a poppa
    k.L.sopra += k.spr('timone', u(0.07), s.cw, 1.3, 90 + giro); k.occupa(u(0.07), s.cw, 0.6);
    k.segna(u(0.07), s.cw - 1, 'Timone', 'Se nessuno lo tiene la nave sbanda: chi è in piedi fa Destrezza CD 10 o cade prono.');
    if (s.B > 5) { k.L.sopra += k.spr('scale', u(0.16), s.cw + s.hw(0.16) * 0.55, 1.6, giro + 90); k.occupa(u(0.16), s.cw + s.hw(0.16) * 0.55, 0.8); }
    // Boccaporto e argano sulla linea di mezzo, tra gli alberi
    const tB = (tA[0] + tA[1]) / 2;
    k.L.sotto += k.spr('boccaporto', u(tB), s.cw, Math.min(1.8, s.B * 0.32), 0); k.occupa(u(tB), s.cw, 0.8);
    k.segna(u(tB), s.cw + 1.1, 'Boccaporto', 'Scende nella stiva. Chi ci viene spinto dentro cade per 3 metri (1d6).');
    k.L.sopra += k.spr('argano', u(0.86), s.cw, 1.1, 0); k.occupa(u(0.86), s.cw, 0.55);
    // Cannoni lungo i fianchi, puntati fuori
    let primo = null;
    fianchi.forEach((lato) => {
      for (let t = 0.22; t < 0.74; t += 2.6 / s.L) {
        const uu = u(t), ww = s.cw + lato * (s.hw(t) - 0.95);
        if (!k.libero(uu, ww, 0.6)) continue;
        k.L.sopra += k.spr('cannone', uu, ww, 1.7, lato > 0 ? 90 : -90); k.occupa(uu, ww, 0.6);
        if (!primo) primo = [uu, ww];
        if (r.chance(0.3)) { const pw = ww - lato * 0.95; if (k.libero(uu + 0.7, pw, 0.3)) { k.L.sotto += k.spr('palle-cannone', uu + 0.7, pw, 0.6, 0); k.occupa(uu + 0.7, pw, 0.3); } }
      }
    });
    if (primo) k.segna(primo[0], primo[1] + (primo[1] < s.cw ? 1.2 : -1.2), 'Cannoni', 'Mezza copertura. Caricare e sparare: due persone e un\'azione ciascuna.');
    // Merci a poppa e a prua, una scala di corda fuori bordo
    [[0.2, -1], [0.62, 1]].forEach(([t, lato]) => { const ww = s.cw + lato * (s.hw(t) * 0.45); if (k.libero(u(t), ww, 0.9)) merci(k, u(t), ww, 3); });
    const tS = r.range(0.4, 0.6), latoS = r.chance(0.5) ? 1 : -1;
    k.L.sotto += k.spr('scala-corda', u(tS), s.cw + latoS * (s.hw(tS) + 0.55), 1.6, 90);
    // Lanterne a poppa
    [-1, 1].forEach((lato) => { const ww = s.cw + lato * (s.hw(0.03) - 0.6); if (k.libero(u(0.03), ww, 0.4)) lanterna(k, u(0.03), ww); });
    k.segna(u(0.45), s.cw + (fianchi.includes(1) ? -1 : 1) * (s.hw(0.45) + 0.2), 'Parapetto', 'Mezza copertura. Chi viene spinto oltre cade in mare.');
    // Scialuppa in acqua, legata alla fiancata
    if (scialuppa) {
      const t = r.range(0.3, 0.5), lato = latoBarca || (r.chance(0.5) ? 1 : -1), ww = s.cw + lato * (s.hw(t) + 1.2);
      if (ww > 1 && ww < k.rows - 1) { k.L.sopra += k.spr('barca', u(t), ww, 3, 90 + k.r.range(-6, 6)); k.occupa(u(t), ww, 1.2); }
    }
  };
  const _mareAperto = (k) => {
    k.L.defs += k.pattern('terreno-acqua-profonda', 5) + k.pattern('terreno-acqua-bassa', 4) + k.pattern('terreno-legno', 3, 90); // assi lungo la nave
    k.L.terra += k.tutto('terreno-acqua-profonda');
    // Riflessi chiari qua e la'
    let ond = '';
    for (let i = 0; i < 14; i++) ond += `<ellipse cx="${k.n1(k.X(k.r.range(0, k.cols)))}" cy="${k.n1(k.Y(k.r.range(0, k.rows)))}" rx="${k.n1(k.S * k.r.range(1.5, 3))}" ry="${k.n1(k.S * k.r.range(0.3, 0.6))}"/>`;
    k.L.terra += `<g fill="url(#bm-p-terreno-acqua-bassa)" opacity="0.35" filter="url(#carto-b12)">${ond}</g>`;
  };
  // Ponte di una nave in mare aperto
  const nave = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'Il ponte della ' + r.pick(NOMI_NAVE);
    _mareAperto(k);
    const L = cols * 0.84, B = Math.min(rows * 0.56, L * 0.36), destra = r.chance(0.5);
    const s = _scafo(k, (cols - L) / 2, rows / 2, L, B, destra);
    k.zona('acqua', (u, w) => !s.dentro(u, w));
    k.pianta((u, w) => s.dentro(u, w, 0.3));
    _ponte(k, s);
    k.segna(destra ? cols - 1.5 : 1.5, 1.4, 'Mare aperto', 'Acqua profonda: si nuota, e la nave non si ferma ad aspettare.');
    return nome;
  };
  // Arrembaggio: due navi affiancate, unite da passerelle
  const nave_arrembaggio = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'L\'arrembaggio alla ' + r.pick(NOMI_NAVE);
    _mareAperto(k);
    const B = rows * 0.4, gap = Math.max(1, rows * 0.07), L1 = cols * 0.8, L2 = cols * 0.74;
    const cw1 = rows / 2 - gap / 2 - B / 2, cw2 = rows / 2 + gap / 2 + B / 2;
    const s1 = _scafo(k, cols * 0.02, cw1, L1, B, true), s2 = _scafo(k, cols * 0.24, cw2, L2, B, false);
    k.zona('acqua', (u, w) => !s1.dentro(u, w) && !s2.dentro(u, w));
    k.pianta((u, w) => s1.dentro(u, w, 0.3) || s2.dentro(u, w, 0.3));
    _ponte(k, s1, { id: 'scafo1', fianchi: [-1, 1], scialuppa: false });
    _ponte(k, s2, { id: 'scafo2', fianchi: [-1, 1], scialuppa: r.chance(0.6), latoBarca: 1 });
    // Passerelle e scale di corda tra le fiancate, dove le navi si toccano
    const lo = Math.max(cols * 0.24 + 2, 2), hi = Math.min(cols * 0.02 + L1 * 0.7, cols * 0.24 + L2 - 2);
    const n = Math.max(2, Math.min(3, Math.round((hi - lo) / 5)));
    for (let i = 0; i < n; i++) {
      const u = lo + (hi - lo) * (i + 0.5) / n + r.range(-0.6, 0.6);
      const a = cw1 + s1.hw(s1.tDi(u)) - 0.4, b = cw2 - s2.hw(s2.tDi(u)) + 0.4;
      const m = (a + b) / 2, lung = Math.max(2.4, b - a + 1.6);
      k.L.alto += k.spr(i === 1 ? 'scala-corda' : 'passerella', u, m, lung, 90 + r.range(-8, 8)); k.occupa(u, m, 0.7);
      if (!i) k.segna(u + 1.3, m, 'Passerella', 'Larga un quadretto: chi viene colpito mentre passa fa Destrezza CD 10 o cade in mare.');
    }
    k.segna(lo - 1, rows / 2, 'Tra le navi', 'Le fiancate si urtano: chi cade nel mezzo rischia di restare schiacciato (2d10).');
    // Assi rotte dei primi colpi, sui due ponti
    for (let i = 0; i < 2; i++) metti(k, 'assi-rotte', (u, w) => (s1.dentro(u, w, 1) || s2.dentro(u, w, 1)), 1.6, { strato: 'sotto', raggio: 0.7 });
    return nome;
  };

  /* ══════════════ CASTELLO ══════════════ */
  const NOMI_CASTELLO = ['Rocca', 'Fortezza', 'Castello', 'Maniero'];
  const tappeto = (k, u0, u1, w, rot = 0) => {
    for (let u = u0 + 1.5; u <= u1 - 1.4; u += 3) { k.L.sotto += k.spr('tappeto-rosso', u, w, 3.1, rot); }
  };
  const colonne = (k, u0, u1, ws, passo = 3) => {
    const messe = [];
    for (let u = u0; u <= u1; u += passo) ws.forEach((w) => { k.L.alto += k.spr('colonna', u, w, 1.6, k.r.pick([0, 90, 180, 270])); k.occupa(u, w, 0.75); messe.push([u, w]); });
    return messe;
  };
  const candelabro = (k, u, w) => { k.L.sopra += k.spr('candelabro', u, w, 1.2, 0); k.occupa(u, w, 0.5); k.luce(u, w, 3, '#ffd27a', 0.45); };
  // Sala del trono con anticamera e corpo di guardia
  const castello = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'La sala del trono di ' + r.pick(NOMI_CASTELLO) + ' ' + k.M.nomeLuogo(r, k.o.popolo);
    const c = Math.round(rows / 2), h0 = 5, h1 = cols - 1;
    const stanze = [
      [h0, 1, h1, rows - 1], // sala
      [1, c - 2, h0, c + 2, 1], // anticamera
      [1, 1, h0, c - 2, 2], // corpo di guardia
    ];
    const porteL = [{ tipo: 'porta', seg: [1, c, 1, c + 1] }, { tipo: 'porta', seg: [h0, c, h0, c + 1] }, { tipo: 'porta', seg: [2, c - 2, 3, c - 2] }];
    _stanze(k, stanze, porteL);
    // Tappeto dal portone alla pedana, colonne ai lati
    tappeto(k, h0, h1 - 2.4, c);
    const dW = Math.max(2, Math.round((rows - 2) * 0.28));
    const col = colonne(k, h0 + 2, h1 - 3.5, [c - dW, c + dW]);
    if (col.length) k.segna(col[0][0], col[0][1] - 1.1, 'Colonne', 'Tre quarti di copertura.');
    // Pedana e trono in fondo
    k.L.terra += `<rect x="${k.n1(k.X(h1 - 2.6))}" y="${k.n1(k.Y(c - 2))}" width="${k.n1(2.6 * k.S)}" height="${k.n1(4 * k.S)}" fill="url(#bm-p-terreno-pietra)" stroke="#2a221c" stroke-width="2" opacity="0.95"/><rect x="${k.n1(k.X(h1 - 2.6))}" y="${k.n1(k.Y(c - 2))}" width="${k.n1(2.6 * k.S)}" height="${k.n1(4 * k.S)}" fill="#fff" opacity="0.12"/>`;
    k.L.sopra += k.spr('trono', h1 - 1.2, c, 1.9, 90); k.occupa(h1 - 1.2, c, 0.9);
    k.segna(h1 - 1.3, c - 2.4, 'Trono', 'La pedana è alta mezzo metro: salirci costa movimento extra.');
    candelabro(k, h1 - 2.2, c - 2.6); candelabro(k, h1 - 2.2, c + 2.6);
    k.segna(h1 - 3.4, c + 2.8, 'Candelabri', 'Rovesciarne uno sul tappeto appicca il fuoco (1d6 a chi ci sta sopra).');
    // Armature e stendardi lungo le pareti lunghe
    let primaA = null;
    for (let u = h0 + 3.5, i = 0; u < h1 - 3.5; u += 3, i++) {
      [[1.7, 0], [rows - 1.7, 180]].forEach(([w, rot]) => {
        if (!k.libero(u, w, 0.5)) return;
        const arm = (i + (rot ? 1 : 0)) % 2 === 0;
        k.L.sopra += k.spr(arm ? 'armatura' : 'stendardo', u, w, arm ? 1.25 : 1.5, rot); k.occupa(u, w, 0.5);
        if (arm && !primaA) primaA = [u, w];
      });
    }
    if (primaA) k.segna(primaA[0], primaA[1] + 1.2, 'Armature', 'Sembrano vuote. Una potrebbe non esserlo.');
    // Anticamera: statua e panca
    k.L.sopra += k.spr('statua-cavaliere', 2.2, c - 1, 1.4, 90) + k.spr('panca', 3, c + 1.4, 1.8, 0);
    k.occupa(2.2, c - 1, 0.7); k.occupa(3, c + 1.4, 0.7);
    k.L.sopra += k.spr('braciere', h0 - 0.8, c - 1.3, 0.8, 0); k.luce(h0 - 0.8, c - 1.3, 2.4);
    k.segna(2.4, c + 1, 'Anticamera', 'Le guardie controllano chi entra. Il portone si sbarra da dentro.');
    // Corpo di guardia: rastrelliera, tavolo, brande
    if (c - 2 - 1 >= 3) {
      const gw = (1 + c - 2) / 2;
      k.L.sopra += k.spr('rastrelliera', 2.8, 1.55, 2, 0) + k.spr('tavolo-lungo', 2.9, gw + 0.4, 1.9, 0);
      k.occupa(2.8, 1.55, 0.8); k.occupa(2.9, gw + 0.4, 0.8);
      k.L.sotto += k.spr('sgabello', 1.9, gw + 1.2, 0.6, 0) + k.spr('sgabello', 3.9, gw + 1.2, 0.6, 0);
      k.segna(3, gw - 0.6, 'Corpo di guardia', 'Armi alla rastrelliera e un tavolo da rovesciare: mezza copertura.');
    }
    return nome;
  };
  // Tempio: navata con le panche, altare, sacrestia e cappella
  const castello_tempio = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'Il tempio di ' + r.pick(['San ', 'Santa ', '']) + k.M.nomeLuogo(r, k.o.popolo);
    const c = Math.round(rows / 2), n1 = cols - 5;
    const stanze = [
      [1, 1, n1, rows - 1], // navata
      [n1, 1, cols - 1, c - 1, 1], // sacrestia
      [n1, c + 1, cols - 1, rows - 1, 2], // cappella
    ];
    const porteL = [{ tipo: 'porta', seg: [1, c, 1, c + 1] }, { tipo: 'porta', seg: [n1, 2, n1, 3] }, { tipo: 'porta', seg: [n1, rows - 3, n1, rows - 2] }];
    _stanze(k, stanze, porteL);
    tappeto(k, 1, n1 - 3, c + 0.5);
    // Altare in fondo alla navata, con i candelabri e due statue
    const au = n1 - 1.3;
    k.L.sopra += k.spr('altare', au, c + 0.5, 2, 90); k.occupa(au, c + 0.5, 1);
    k.luce(au, c + 0.5, 3, '#ffe9a8', 0.45);
    k.segna(au, c - 1.3, 'Altare', 'Terreno sacro: i non morti hanno svantaggio ai tiri per colpire qui vicino.');
    candelabro(k, au - 0.3, c - 1.6); candelabro(k, au - 0.3, c + 2.6);
    if (rows > 12) { k.L.sopra += k.spr('statua-angelo', au + 0.2, 2.4, 1.5, 90) + k.spr('statua-angelo', au + 0.2, rows - 2.4, 1.5, 90); k.occupa(au, 2.4, 0.7); k.occupa(au, rows - 2.4, 0.7); }
    // Panche in due blocchi ai lati della navata, rivolte all'altare
    // Ogni blocco va dalla navata centrale fin quasi alle colonne: una o due panche in fila
    const blocco = Math.max(2, (rows - 2) / 2 - 2.4), nP = blocco > 4.6 ? 2 : 1, lungP = Math.min(2.8, blocco / nP - 0.15);
    let prima = null;
    for (let u = 4.2; u < n1 - 4; u += 1.9) {
      [[c - 0.6, -1], [c + 1.6, 1]].forEach(([w0, verso]) => {
        for (let i = 0; i < nP; i++) {
          const w = w0 + verso * (lungP / 2 + i * (lungP + 0.15));
          k.L.sopra += k.spr('panca-chiesa', u, w, lungP, 90); k.occupa(u, w, 0.45);
          if (!prima) prima = [u, w];
        }
      });
    }
    if (prima) k.segna(prima[0], prima[1] - lungP / 2 - 0.5, 'Panche', 'Mezza copertura; scavalcarle costa movimento extra.');
    colonne(k, 3, n1 - 2.5, [1.8, rows - 1.8], 4);
    // Fonte all'ingresso
    k.L.sopra += k.spr('fonte', 2.6, c - 1.8, 1.5, 0); k.occupa(2.6, c - 1.8, 0.75);
    k.segna(2.6, c - 3.2, 'Fonte', 'Acqua santa: un\'ampolla lanciata fa 2d6 radiosi a un non morto o a un immondo.');
    // Sacrestia: scaffale, forziere, tavolo
    const sw = (1 + c - 1) / 2;
    k.L.sopra += k.spr('scaffale', n1 + 2, 1.45, 2.4, 0) + k.spr('forziere', cols - 1.8, c - 1.8, 1, 180) + k.spr('tavolo-lungo', n1 + 1.8, sw + 0.6, 1.8, 0);
    k.segna(n1 + 2, sw - 0.5, 'Sacrestia', 'Paramenti, ampolle e un forziere chiuso a chiave (Destrezza CD 15).');
    // Cappella laterale: il sarcofago del fondatore
    const cw2 = (c + 1 + rows - 1) / 2;
    k.L.sopra += k.spr('sarcofago', n1 + 2, cw2, 2.2, 0); k.occupa(n1 + 2, cw2, 1);
    candelabro(k, cols - 1.8, cw2 + 1.2);
    k.segna(n1 + 2, cw2 + 1.6, 'Cappella', 'Il sarcofago del fondatore: il coperchio pesa troppo per una persona sola.');
    return nome;
  };
  // Salone del banchetto con la cucina
  const castello_banchetto = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'Il banchetto di ' + r.pick(NOMI_CASTELLO) + ' ' + k.M.nomeLuogo(r, k.o.popolo);
    const c = Math.round(rows / 2), cu = 6;
    const stanze = [
      [cu, 1, cols - 1, rows - 1], // salone
      [1, 1, cu, rows - 1, 1], // cucina
    ];
    const porteL = [{ tipo: 'porta', seg: [cu, c, cu, c + 1] }, { tipo: 'porta', seg: [cols - 1, 2, cols - 1, 3] }, { tipo: 'porta', seg: [3, rows - 1, 4, rows - 1] }];
    _stanze(k, stanze, porteL);
    // Tavolo d'onore in fondo, con il trono dietro
    const tu = cols - 3;
    k.L.sopra += k.spr('tavolo-banchetto', tu, c, Math.min(5, rows - 4), 90); k.occupa(tu, c, 1.2);
    k.L.sopra += k.spr('trono', cols - 1.75, c, 1.5, 90); k.occupa(cols - 1.75, c, 0.7);
    k.segna(tu, c - Math.min(5, rows - 4) / 2 - 0.6, 'Tavolo d\'onore', 'Ribaltarlo dà tre quarti di copertura a chi sta dietro.');
    // Due file di tavoli lunghi con le panche
    const wT = [c - Math.max(2, rows * 0.22), c + Math.max(2, rows * 0.22)];
    const u0 = cu + 2.6, u1 = cols - 6;
    let primo = null;
    wT.forEach((w) => {
      for (let u = u0; u + 2.4 <= u1 + 2.6; u += 5.2) {
        k.L.sopra += k.spr('tavolo-banchetto', u + 2.2, w, 4.8, 0); k.occupa(u + 2.2, w, 1);
        k.L.sotto += k.spr('panca', u + 2.2, w - 1.15, 4, 0) + k.spr('panca', u + 2.2, w + 1.15, 4, 180);
        if (!primo) primo = [u + 2.2, w];
      }
    });
    if (primo) k.segna(primo[0], primo[1] - 2, 'Tavolate', 'Si sale sul tavolo con 1,5 m di movimento; piatti e boccali sono terreno difficile.');
    // Camino sulla parete lunga, stendardi
    const camU = (cu + cols - 1) / 2;
    k.L.sopra += k.spr('camino', camU, 1.5, 2.4, 0); k.occupa(camU, 1.6, 1.2); k.luce(camU, 2, 3.5, '#ff9b5e', 0.5);
    k.segna(camU + 2, 1.8, 'Camino', 'Chi ci finisce dentro prende 2d6 danni da fuoco.');
    for (let u = cu + 2; u < cols - 2; u += 4) if (Math.abs(u - camU) > 2.4) { k.L.sopra += k.spr('stendardo', u, rows - 1.6, 1.4, 180); }
    candelabro(k, cols - 3, c - Math.min(5, rows - 4) / 2 - 1.2);
    k.L.sopra += k.spr('botti', cu + 1.2, rows - 2.1, 1.8, 0); k.occupa(cu + 1.2, rows - 2.1, 0.9);
    // Cucina
    k.L.sopra += k.spr('forno', 1.9, 2, 1.8, 0) + k.spr('tavolo-lungo', 3.5, c, 2.2, 90) + k.spr('scaffale', 1.45, c + 2.5, 2, -90);
    k.occupa(1.9, 2, 0.9); k.occupa(3.5, c, 1); k.occupa(1.45, c + 2.5, 0.8);
    k.luce(1.9, 2, 2.6, '#ff9b5e', 0.5);
    merci(k, 2.5, rows - 2.5, 4, ['sacchi', 'barile', 'cassa', 'anfore']);
    k.segna(3.5, c - 2, 'Cucina', 'Coltelli, pentole bollenti e un forno acceso.');
    return nome;
  };

  /* ══════════════ MINIERA ══════════════ */
  // Puntello visto dall'alto: la trave di traverso sulla galleria e i due pali squadrati contro la roccia
  const puntello = (k, u, c) => {
    const { S, n1, X, Y } = k, tr = S * 0.34, pa = S * 0.52;
    k.L.defs += k.pattern('terreno-legno', 3);
    const trave = `x="${n1(X(u) - tr / 2)}" y="${n1(Y(c - 1.6))}" width="${n1(tr)}" height="${n1(S * 3.2)}"`;
    k.L.alto += `<rect ${trave} fill="#000" opacity="0.4" filter="url(#carto-b4)" transform="translate(${n1(S * 0.12)} ${n1(S * 0.16)})"/>` +
      `<rect ${trave} fill="url(#bm-p-terreno-legno)" stroke="#2a1c12" stroke-width="${n1(Math.max(1.2, S * 0.03))}"/><rect ${trave} fill="#5a3a1c" opacity="0.35"/>` +
      [c - 1.32, c + 1.32].map((w) => `<rect x="${n1(X(u) - pa / 2)}" y="${n1(Y(w) - pa / 2)}" width="${n1(pa)}" height="${n1(pa)}" fill="#6b4423" stroke="#24170d" stroke-width="${n1(Math.max(1.2, S * 0.035))}"/><path d="M${n1(X(u) - pa / 2)} ${n1(Y(w) - pa / 2)}L${n1(X(u) + pa / 2)} ${n1(Y(w) + pa / 2)}M${n1(X(u) + pa / 2)} ${n1(Y(w) - pa / 2)}L${n1(X(u) - pa / 2)} ${n1(Y(w) + pa / 2)}" stroke="#24170d" stroke-width="1" opacity="0.5"/>`).join('');
  };
  // Galleria principale con i binari, gallerie laterali verso le camere di scavo
  const miniera = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'La miniera di ' + k.M.nomeLuogo(r, k.o.popolo);
    const c = rows * r.range(0.42, 0.58);
    const principale = [[-1.5, c], [cols * 0.25, c], [cols * 0.5, c], [cols * 0.75, c], [cols + 1.5, c]];
    // Camere di scavo sopra e sotto la galleria, alternate
    const sale = [];
    const nS = cols > 26 ? 4 : cols > 20 ? 3 : 2;
    for (let i = 0; i < nS; i++) {
      const u = cols * (i + 0.5) / nS + r.range(-1, 1), su = i % 2 === 0 ? -1 : 1, f = Math.min(1, rows / 17);
      const ru = r.range(2.4, 3.2) * f, rw = r.range(1.8, 2.4) * f, w = su < 0 ? Math.max(rw + 0.8, c - 4.2 * f - rw * 0.5) : Math.min(rows - rw - 0.8, c + 4.2 * f + rw * 0.5);
      sale.push(A.blob(k, u, w, ru, rw, 0.3));
    }
    const gallerie = [principale].concat(sale.map((s, i) => A.lineaMorbida(k, [[s.cu, c], [s.cu + r.range(-0.6, 0.6), s.cw]], 0.4, 300 + i)));
    const dentro = A._grotta(k, sale, gallerie, 3);
    // Binari lungo la galleria, puntelli di legno a intervalli
    for (let u = 0.9; u < cols; u += 1.8) k.L.sotto += k.spr('binario', u, c, 1.9, 0);
    k.zona('strada', (u, w) => Math.abs(w - c) < 0.7);
    let primoP = null;
    for (let u = 2.5 + r.range(0, 1); u < cols - 1; u += r.range(3.6, 4.6)) {
      if (sale.some((s) => Math.abs(s.cu - u) < 1.5)) continue;
      puntello(k, u, c); k.occupa(u, c - 1.3, 0.3); k.occupa(u, c + 1.3, 0.3);
      if (!primoP) primoP = u;
    }
    if (primoP) k.segna(primoP, c - 2.1, 'Puntelli', 'Abbatterne uno fa crollare la galleria: 4d10 contundenti, Destrezza CD 15 dimezza.');
    const uC = cols * r.range(0.3, 0.7);
    k.L.sopra += k.spr('carrello', uC, c, 1.9, 0); k.occupa(uC, c, 0.9);
    k.segna(uC, c + 1.4, 'Carrello', 'Spinto giù per i binari: 2d6 a chi è sulla sua strada, Destrezza CD 12 per scansarsi.');
    // Camere: minerale, attrezzi, lanterne, cristalli nell'ultima
    sale.forEach((s, i) => {
      metti(k, 'minerale', (u, w) => s.dentro(u, w, -0.8), 1.6, { raggio: 0.8 });
      if (r.chance(0.7)) metti(k, 'attrezzi', (u, w) => s.dentro(u, w, -0.6), 1.2, { strato: 'sotto' });
      const p = A.posto(k, (u, w) => s.dentro(u, w, -0.7), 0.5);
      if (p) lanterna(k, p[0], p[1]);
      if (i === sale.length - 1) {
        for (let j = 0; j < 3; j++) metti(k, ['cristalli-1', 'cristalli-2'], (u, w) => s.dentro(u, w, -0.6), 1.3, { raggio: 0.6 });
        k.luce(s.cu, s.cw, 3, '#a8e6ff', 0.4);
        k.segna(s.cu, s.cw - s.rw - 0.2, 'Vena di cristalli', 'Brillano al buio. Staccarli fa rumore: tutta la miniera lo sente.');
      }
    });
    const s0 = sale[0];
    k.segna(s0.cu + s0.ru * 0.6, s0.cw, 'Filone', 'Oro grezzo: 1d6 × 10 mo a chi passa un\'ora a scavare.');
    merci(k, cols - 2, c + (c > rows / 2 ? -1.8 : 1.8), 3, ['cassa', 'barile', 'sacchi']);
    if (r.chance(0.6)) metti(k, 'pozza-caverna', (u, w) => dentro(u, w) && Math.abs(w - c) > 2, 1.8, { strato: 'sotto', raggio: 0.9 });
    return nome;
  };

  /* ══════════════ FOGNE ══════════════ */
  // Come le stanze della cripta, ma senza muri sul bordo del foglio: le gallerie continuano fuori
  const _ambienti = (k, stanze, porteL, pat = 'terreno-pietra') => {
    A.roccia(k);
    k.L.defs += k.pattern(pat, 3);
    const gruppo = (u, w) => { const s = stanze.find(([a, b, c2, d]) => u > a && u < c2 && w > b && w < d); return s ? (s[4] || 0) : -1; };
    const dentro = (u, w) => gruppo(u, w) >= 0;
    stanze.forEach(([a, b, c2, d]) => { k.L.terra += `<rect x="${k.X(a)}" y="${k.Y(b)}" width="${(c2 - a) * k.S}" height="${(d - b) * k.S}" fill="url(#bm-p-${pat})"/>`; });
    k.pianta(dentro, false);
    const porta = (seg) => porteL.some(({ seg: p }) => p.join() === seg.join());
    const nuovi = [];
    for (let w = 0; w < k.rows; w++) for (let u = 0; u < k.cols; u++) {
      const g = gruppo(u + 0.5, w + 0.5);
      if (u + 1 < k.cols) { const g2 = gruppo(u + 1.5, w + 0.5), seg = [u + 1, w, u + 1, w + 1]; if (g !== g2 && !porta(seg)) nuovi.push(seg); }
      if (w + 1 < k.rows) { const g2 = gruppo(u + 0.5, w + 1.5), seg = [u, w + 1, u + 1, w + 1]; if (g !== g2 && !porta(seg)) nuovi.push(seg); }
    }
    nuovi.forEach((m) => k.muri.push(m));
    k.murature(nuovi, porteL);
    porteL.forEach((p) => k.porte.push(p));
    return { dentro, gruppo };
  };
  const _acquaSporca = (k, a, b, c2, d) => {
    k.L.defs += k.pattern('terreno-acqua-bassa', 4);
    const R = `x="${k.n1(k.X(a))}" y="${k.n1(k.Y(b))}" width="${k.n1((c2 - a) * k.S)}" height="${k.n1((d - b) * k.S)}"`;
    k.L.terra += `<rect ${R} fill="url(#bm-p-terreno-acqua-bassa)"/><rect ${R} fill="#5a4520" opacity="0.62" style="mix-blend-mode:multiply"/><rect ${R} fill="#6b5a2e" opacity="0.25"/><rect ${R} fill="none" stroke="#000" stroke-width="${k.n1(k.S * 0.5)}" opacity="0.35" filter="url(#carto-b4)"/>`;
    k.zona('acqua', (u, w) => u > a - 0.2 && u < c2 + 0.2 && w > b - 0.2 && w < d + 0.2);
  };
  const fogne = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'Le fogne di ' + k.M.nomeLuogo(r, k.o.popolo);
    const c = Math.round(rows * r.range(0.45, 0.6)), mezzo = 2.4;
    const t0 = c - 3, t1 = c + 3;
    // Galleria lungo tutta la mappa, il covo sopra, la cisterna sotto
    const covoU = Math.round(cols * r.range(0.15, 0.35)), covoW = Math.min(7, cols * 0.3);
    const stanze = [[0, t0, cols, t1], [covoU, 1, covoU + covoW, t0, 1]];
    const porteL = [{ tipo: 'porta', seg: [covoU + 2, t0, covoU + 3, t0] }];
    const giu = rows - t1 - 1 >= 3;
    if (giu) { const su = Math.round(cols * r.range(0.6, 0.75)); stanze.push([su, t1, Math.min(cols - 1, su + 5), rows - 1, 2]); porteL.push({ tipo: 'porta', seg: [su + 2, t1, su + 3, t1] }); }
    _ambienti(k, stanze, porteL);
    _acquaSporca(k, 0, c - mezzo / 2, cols, c + mezzo / 2);
    k.segna(cols * 0.55, c, 'Canale', 'Acqua sporca al petto: terreno difficile. Chi ci entra ferito fa Costituzione CD 11 o si ammala.');
    // Passerelle sul canale, grate e scarichi lungo le pareti
    const pas = [];
    for (let u = r.range(3, 5); u < cols - 2; u += r.range(7, 10)) { k.L.sopra += k.spr('passerella-legno', u, c, mezzo + 1.2, 90); k.occupa(u, c, 0.6); pas.push(u); }
    if (pas.length) k.segna(pas[0] + 1.2, c - 0.2, 'Passerella', 'Assi marce: con più di due persone sopra si spezza.');
    let primaG = null;
    for (let u = 2 + r.range(0, 2); u < cols - 1; u += r.range(5, 7)) {
      const w = r.chance(0.5) ? t0 + 0.9 : t1 - 0.9;
      if (!k.libero(u, w, 0.6)) continue;
      k.L.sotto += k.spr('grata', u, w, 1.1, 0); k.occupa(u, w, 0.5);
      k.luce(u, w, 1.6, '#e8f0ff', 0.35);
      if (!primaG) primaG = [u, w];
    }
    if (primaG) k.segna(primaG[0] + 1, primaG[1], 'Grata', 'Porta in strada, 3 metri più su. Il lucchetto è arrugginito (Forza CD 13).');
    for (let i = 0; i < 2; i++) {
      const u = r.range(2, cols - 2), su = i === 0;
      if (!k.libero(u, su ? t0 + 0.6 : t1 - 0.6, 0.7)) continue;
      k.L.sopra += k.spr('scarico', u, su ? t0 + 0.6 : t1 - 0.6, 1.3, su ? 0 : 180);
    }
    for (let i = 0; i < 3; i++) metti(k, 'rifiuti', (u, w) => w > t0 + 0.5 && w < t1 - 0.5 && Math.abs(w - c) > mezzo / 2 + 0.5, 1.4, { raggio: 0.7 });
    // Il covo dei ladri
    const cw = (1 + t0) / 2;
    k.L.sopra += k.spr('tavolo-tondo-1', covoU + covoW / 2, cw, 1.6, 0); k.occupa(covoU + covoW / 2, cw, 0.8);
    [0, 1, 2].forEach((j) => { const a = j / 3 * Math.PI * 2 + 0.4; k.L.sotto += k.spr('sgabello', covoU + covoW / 2 + Math.cos(a) * 1.1, cw + Math.sin(a) * 1.1, 0.6, 0); });
    if (t0 - 1 > 3) k.L.sopra += k.spr('letto', covoU + 1.2, 2.3, 1.9, 0);
    merci(k, covoU + covoW - 1.4, 2.2, 4);
    lanterna(k, covoU + covoW / 2 + 1.6, cw + 0.6);
    k.segna(covoU + covoW / 2, cw - 1.4, 'Covo', 'La gilda dei ladri tiene qui la refurtiva. Una trappola sulla porta (Saggezza (Percezione) CD 13).');
    if (giu) {
      const s = stanze[2], cu = (s[0] + s[2]) / 2, cw2 = (s[1] + s[3]) / 2;
      _acquaSporca(k, s[0] + 0.8, s[1] + 1.4, s[2] - 0.8, s[3] - 0.8);
      k.segna(cu, cw2, 'Cisterna', 'Acqua profonda e scura: si nuota. Qualcosa si muove sul fondo.');
    }
    return nome;
  };

  /* ══════════════ STRADA DI CITTA' ══════════════ */
  const TETTI = ['tetto-tegole', 'tetto-ardesia', 'tetto-scandole'];
  // Linea dritta con un punto ogni 0,6 quadretti (il carro aggiunto a mano cerca un tratto di strada)
  const dritta = ([u0, w0], [u1, w1]) => { const n = Math.max(2, Math.ceil(Math.hypot(u1 - u0, w1 - w0) / 0.6)); return Array.from({ length: n + 1 }, (_, i) => [u0 + (u1 - u0) * i / n, w0 + (w1 - w0) * i / n]); };
  // Case a schiera lungo il bordo di una strada orizzontale: la facciata sta sul bordo,
  // la casa va verso "verso" (-1 su, 1 giu') per "prof" quadretti. Restituisce le case messe.
  const fila = (k, u0, u1, bordoW, verso, prof) => {
    const case_ = [];
    let u = u0 + k.r.range(0, 0.4);
    while (u < u1 - 1.6) {
      const nome = k.r.pick(TETTI), im = k.img[nome];
      const p = Math.max(2.6, prof - k.r.range(0, 0.6)), larg = p * Math.min(im.w, im.h) / Math.max(im.w, im.h);
      if (u + larg > u1 + 0.2) break;
      const cu = u + larg / 2, cw = bordoW + verso * p / 2;
      A.edificio(k, nome, cu, cw, p, im.w > im.h ? 90 : (verso > 0 ? 0 : 180));
      case_.push([cu, cw, larg, p]);
      u += larg + (k.r.chance(0.25) ? k.r.range(0.6, 1.2) : 0.05); // a volte un passaggio tra due case
    }
    return case_;
  };
  const _strade = (k) => {
    k.L.defs += k.pattern('terreno-pietra', 3) + k.pattern('terreno-ciottolato', 3);
    // Lastricato dei cortili, un po' piu' scuro delle strade
    k.L.terra += k.tutto('terreno-pietra') + `<rect x="${k.X(0)}" y="${k.Y(0)}" width="${k.cols * k.S}" height="${k.rows * k.S}" fill="#3a3026" opacity="0.35" style="mix-blend-mode:multiply"/>`;
  };
  const lampione = (k, u, w) => { k.L.sopra += k.spr('lampione', u, w, 0.95, 0); k.occupa(u, w, 0.4); k.luce(u, w, 3, '#ffd27a', 0.42); };
  // Cose di strada: lampioni davanti alle case, carretto, tendone di una bottega, botti dell'acqua
  const arredi = (k, case_, dS, mezza) => {
    const { r } = k;
    let primoL = null;
    // Un lampione ogni tre case, sul marciapiede davanti alla facciata
    case_.forEach(([cu, cw, larg, p], i) => {
      if (i % 3 !== 1) return;
      const lw = dS(cu, cw - p / 2 - 0.7) < dS(cu, cw + p / 2 + 0.7) ? cw - p / 2 - 0.6 : cw + p / 2 + 0.6;
      if (k.libero(cu + larg / 2, lw, 0.4) && dS(cu + larg / 2, lw) < mezza + 0.2) { lampione(k, cu + larg / 2, lw); if (!primoL) primoL = [cu + larg / 2, lw]; }
    });
    if (primoL) k.segna(primoL[0], primoL[1] + (primoL[1] < k.rows / 2 ? 1 : -1), 'Lampioni', 'Luce fioca per 3 metri; il resto della strada, di notte, è buio.');
    // Tendone davanti a una bottega
    const b = r.pick(case_.filter(([cu]) => cu > 3 && cu < k.cols - 3));
    if (b) {
      const [cu, cw, , p] = b, su = dS(cu, cw - p / 2 - 0.8) < dS(cu, cw + p / 2 + 0.8), tw = su ? cw - p / 2 - 0.85 : cw + p / 2 + 0.85;
      k.L.alto += k.spr('tendone', cu, tw, 2.2, su ? 180 : 0); k.occupa(cu, tw, 0.9);
      k.segna(cu, tw + (su ? -1.3 : 1.3), 'Bottega', 'Chi cade dal tetto sul tendone lo strappa e atterra senza danni.');
    }
    const ca = metti(k, 'carretto', (u, w) => dS(u, w) < mezza - 0.9, 1.9, { raggio: 0.9, rot: r.pick([0, 180]) + r.range(-12, 12) });
    if (ca) k.segna(ca[0], ca[1] - 1.2, 'Carretto', 'Mezza copertura. Spinto in discesa travolge chi c\'è davanti (1d6).');
    for (let i = 0; i < 3; i++) metti(k, ['botte-pioggia', 'barile', 'cassa'], (u, w) => dS(u, w) > mezza - 0.6 && dS(u, w) < mezza + 0.3, 0.9, { raggio: 0.45 });
  };
  // Vicoli: una strada principale e un vicolo, case a schiera da tutte e due le parti
  const citta = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || r.pick(['Via ', 'Vicolo ', 'Contrada ']) + k.M.nomeLuogo(r, k.o.popolo);
    _strade(k);
    const wM = rows * r.range(0.46, 0.56), mezza = 1.5, uA = cols * r.range(0.32, 0.68), mezzaA = 1;
    const principale = dritta([-1.5, wM], [cols + 1.5, wM]), vicolo = dritta([uA, -1.5], [uA + r.range(-0.4, 0.4), wM]);
    const dS = A.via(k, 'strade', [principale, vicolo], 3, 'terreno-ciottolato');
    const prof = Math.min(3.8, wM - mezza - 1.4), profG = Math.min(3.8, rows - wM - mezza - 1.4);
    const case_ = []
      .concat(fila(k, -0.6, uA - mezzaA - 0.2, wM - mezza, -1, prof))
      .concat(fila(k, uA + mezzaA + 0.2, cols + 0.6, wM - mezza, -1, prof))
      .concat(fila(k, -0.6, cols + 0.6, wM + mezza, 1, profG));
    // Seconda fila di case, dietro un passaggio stretto: la citta' continua oltre il foglio
    const dietroSu = wM - mezza - prof - 1.1, dietroGiu = wM + mezza + profG + 1.1;
    if (dietroSu >= 1.8) { fila(k, -0.6, uA - mezzaA - 0.2, dietroSu, -1, dietroSu + 0.8); fila(k, uA + mezzaA + 0.2, cols + 0.6, dietroSu, -1, dietroSu + 0.8); }
    if (rows - dietroGiu >= 1.8) fila(k, -0.6, cols + 0.6, dietroGiu, 1, rows - dietroGiu + 0.8);
    k.segna(uA, Math.max(1.2, wM - mezza - prof - 0.8), 'Vicolo', 'Si passa uno alla volta. Dai tetti si salta giù (Destrezza (Acrobazia) CD 12).');
    if (case_.length) k.segna(case_[0][0], case_[0][1], 'Tetti', 'Si sale da una botte o dal carretto (Atletica CD 12): dietro i comignoli tre quarti di copertura.');
    // Cortili dietro le case: panni stesi e botti
    const retro = (u, w) => dS(u, w) > 2.2 && k.libero(u, w, 0.6);
    const pn = metti(k, 'panni-stesi', (u, w) => retro(u, w) && (Math.abs(w - (wM - mezza - prof - 0.55)) < 0.3 || Math.abs(w - (wM + mezza + profG + 0.55)) < 0.3), 2.6, { strato: 'alto', raggio: 0.8, rot: 0 });
    if (pn) k.segna(pn[0], pn[1] - 0.9, 'Panni stesi', 'Coprono la vista: chi sta dietro è nascosto.');
    for (let i = 0; i < 3; i++) metti(k, ['botte-pioggia', 'cassa', 'barile', 'legnaia'], (u, w) => retro(u, w), 1, { raggio: 0.5 });
    if (r.chance(0.6)) { const t = r.pick([[1.6, 1.6], [cols - 1.6, 1.6], [1.6, rows - 1.6], [cols - 1.6, rows - 1.6]]); if (k.libero(t[0], t[1], 1.4) && dS(t[0], t[1]) > 2.6) { k.L.alto += k.spr('torretta', t[0], t[1], 3, 0); k.occupa(t[0], t[1], 1.5); } }
    arredi(k, case_, dS, mezza);
    return nome;
  };
  // Piazzetta: quattro strade che entrano in una piazza con la fontana
  const citta_piazzetta = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'Piazza ' + k.M.nomeLuogo(r, k.o.popolo);
    _strade(k);
    const cu = cols * r.range(0.42, 0.58), cw = rows * r.range(0.44, 0.56), pu = Math.min(5, cols * 0.2), pw = Math.min(3.6, rows * 0.22), mezza = 1.4;
    k.maschera('piazza', `<rect x="${k.n1(k.X(cu - pu))}" y="${k.n1(k.Y(cw - pw))}" width="${k.n1(2 * pu * k.S)}" height="${k.n1(2 * pw * k.S)}" rx="${k.n1(k.S * 0.8)}" fill="#fff" filter="url(#carto-b4)"/>`);
    k.L.terra += k.riempi(k.viaPat('terreno-ciottolato'), 'piazza');
    const dX = A.via(k, 'strade', [dritta([-1.5, cw], [cols + 1.5, cw]), dritta([cu, -1.5], [cu, rows + 1.5])], 2.8, 'terreno-ciottolato');
    const inPiazza = (u, w) => Math.abs(u - cu) < pu && Math.abs(w - cw) < pw;
    k.zona('strada', inPiazza);
    const dS = (u, w) => inPiazza(u, w) ? 0 : dX(u, w);
    // Case lungo i quattro tratti di strada orizzontale; davanti alla piazza la facciata arretra
    const su = Math.min(4.4, cw - pw - 0.6), giu = Math.min(4.4, rows - cw - pw - 0.6);
    const suS = Math.min(4.4, cw - mezza - 0.8), giuS = Math.min(4.4, rows - cw - mezza - 0.8);
    const case_ = [];
    [[-1, suS, su], [1, giuS, giu]].forEach(([v, pS, pP]) => {
      case_.push(...fila(k, -0.6, cu - pu - 0.1, cw + v * mezza, v, pS)); // lungo la strada
      case_.push(...fila(k, cu - pu + 0.1, cu - mezza - 0.2, cw + v * pw, v, pP)); // sul lato della piazza
      case_.push(...fila(k, cu + mezza + 0.2, cu + pu - 0.1, cw + v * pw, v, pP));
      case_.push(...fila(k, cu + pu + 0.1, cols + 0.6, cw + v * mezza, v, pS));
    });
    // Fontana al centro, bancarelle e lampioni agli angoli della piazza
    k.L.sopra += k.spr('fontana', cu, cw, 2.6, 0); k.occupa(cu, cw, 1.3);
    k.segna(cu, cw - 1.8, 'Fontana', 'Tre quarti di copertura dietro la vasca; dentro, l\'acqua arriva alle ginocchia.');
    [[-1, -1], [1, 1]].forEach(([a, b]) => { const u = cu + a * (pu - 0.7), w = cw + b * (pw - 0.7); if (k.libero(u, w, 0.4)) lanterna(k, u, w); });
    for (let i = 0; i < 2; i++) metti(k, ['bancarella-rossa', 'bancarella-blu', 'bancarella-gialla'], (u, w) => inPiazza(u, w) && Math.hypot(u - cu, w - cw) > 2.2, 2, { raggio: 1, rot: r.pick([0, 90, 180, 270]) });
    k.segna(cu + pu - 1, cw + pw - 0.4, 'Piazza', 'All\'ora di mercato è terreno difficile per la folla: ogni quadretto costa il doppio.');
    arredi(k, case_, dS, mezza);
    return nome;
  };

  /* ══════════════ PIANTA DELLA NAVE (tipo "Nave" del Cartografo) ══════════════ */
  // I ponti uno sopra l'altro: coperta, sottocoperta (cabine e alloggi), stiva.
  // Non e' una scena del menu delle battle map: la usa solo il tipo "Nave" (o.scena = 'navepiani').
  const _tramezzo = (k, s, u, porta = true) => {
    // Parete di assi da un fianco all'altro, con una porta in mezzo
    const uu = Math.round(u), a = Math.ceil(s.cw - s.hw(s.tDi(uu)) + 0.2), b = Math.floor(s.cw + s.hw(s.tDi(uu)) - 0.2);
    const seg = [], pw = Math.floor(s.cw);
    for (let w = a; w < b; w++) if (!(porta && w === pw)) seg.push([uu, w, uu, w + 1]);
    seg.forEach((m) => k.muri.push(m));
    const porte = porta ? [{ tipo: 'porta', seg: [uu, pw, uu, pw + 1] }] : [];
    k.murature(seg, porte, 'terreno-legno');
    porte.forEach((p) => k.porte.push(p));
    return uu;
  };
  const navepiani = (k) => {
    const { r, cols, rows } = k;
    const nome = k.o.nome || 'La ' + r.pick(NOMI_NAVE);
    const n = k.o.ponti === '2' ? 2 : 3, fascia = rows / n;
    _mareAperto(k);
    k.L.terra += `<rect x="${k.X(0)}" y="${k.Y(0)}" width="${cols * k.S}" height="${rows * k.S}" fill="#06121a" opacity="0.55"/>`;
    const L = cols * 0.9, B = Math.min(fascia - 1.2, L * 0.32), destra = true;
    const scafi = [];
    for (let i = 0; i < n; i++) scafi.push(_scafo(k, (cols - L) / 2, fascia * (i + 0.5), L, B, destra));
    k.zona('acqua', (u, w) => !scafi.some((s) => s.dentro(u, w)));
    k.pianta((u, w) => scafi.some((s) => s.dentro(u, w, 0.3)));
    // Coperta, come la battle map della nave
    _ponte(k, scafi[0], { id: 'p0', scialuppa: false });
    k.segna(scafi[0].uDi(0.03) - 0.4, scafi[0].cw - scafi[0].B / 2 - 0.4, 'Coperta', 'Il ponte all\'aperto. Le scale scendono sottocoperta.');
    const sotto = scafi.slice(1);
    // Le scale tra i ponti stanno tutte nello stesso punto
    const tScale = 0.4;
    sotto.forEach((s, i) => {
      k.L.terra += `<path d="${s.d}" fill="#000" opacity="0.45" filter="url(#carto-b12)" transform="translate(${k.n1(k.S * 0.2)} ${k.n1(k.S * 0.3)})"/><path d="${s.d}" fill="url(#bm-p-terreno-legno)"/><path d="${s.d}" fill="#000" opacity="${0.18 + i * 0.12}"/>`;
      k.L.alto += `<path d="${s.d}" fill="none" stroke="#2a1c12" stroke-width="${k.n1(k.S * 0.34)}" stroke-linejoin="round"/>`;
      const us = s.uDi(tScale);
      k.L.sopra += k.spr('scale', us, s.cw - s.B * 0.25, 1.6, 0); k.occupa(us, s.cw - s.B * 0.25, 0.8);
      if (i === 0) {
        /* ── Sottocoperta: cabina del capitano a poppa, alloggi, cambusa a prua ── */
        const uC = _tramezzo(k, s, s.uDi(0.22)), uK = _tramezzo(k, s, s.uDi(0.74));
        const cuC = (s.uDi(0.02) + uC) / 2;
        k.L.sotto += k.spr('tappeto', cuC, s.cw, Math.min(2.6, s.B * 0.5), 90);
        k.L.sopra += k.spr('tavolo-lungo', cuC + 0.3, s.cw, 1.9, 90); k.occupa(cuC + 0.3, s.cw, 0.9);
        k.L.sotto += k.spr('sedia', cuC - 0.8, s.cw, 0.7, 90);
        k.L.sopra += k.spr('letto', cuC, s.cw - s.hw(s.tDi(cuC)) + 1.1, 1.8, 90) + k.spr('forziere', uC - 0.8, s.cw + s.hw(s.tDi(uC)) - 0.9, 0.9, 0);
        candelabro(k, uC - 0.9, s.cw - s.hw(s.tDi(uC)) + 0.9);
        k.segna(cuC, s.cw + s.B * 0.3, 'Cabina del capitano', 'Carte nautiche e il forziere della paga: chiuso a chiave (Destrezza CD 15).');
        // Alloggi: brande lungo i fianchi, un tavolo e i barili
        for (let u = uC + 1.2; u < uK - 1; u += 1.3) {
          [-1, 1].forEach((lato) => { const w = s.cw + lato * (s.hw(s.tDi(u)) - 0.75); if (k.libero(u, w, 0.45)) { k.L.sopra += k.spr('letto', u, w, 1.5, 0); k.occupa(u, w, 0.45); } });
        }
        const tu = (uC + uK) / 2 + 1.6;
        if (k.libero(tu, s.cw + 0.4, 0.9)) { k.L.sopra += k.spr('tavolo-tondo-2', tu, s.cw + 0.4, 1.4, 0); k.occupa(tu, s.cw + 0.4, 0.7); }
        k.segna((uC + uK) / 2, s.cw + 0.2, 'Alloggi', 'Le brande dell\'equipaggio: chi dorme è sorpreso. Tra le brande è terreno difficile.');
        // Cambusa a prua
        const uF = uK + 1.2;
        k.L.sopra += k.spr('forno', uF, s.cw - s.hw(s.tDi(uF)) + 1, 1.4, 0); k.occupa(uF, s.cw - s.hw(s.tDi(uF)) + 1, 0.7);
        k.luce(uF, s.cw - s.hw(s.tDi(uF)) + 1, 2.4, '#ff9b5e', 0.5);
        for (let j = 0, messi = 0; j < 20 && messi < 3; j++) { const u = uF + r.range(0, 1.6), w = s.cw + r.range(0, 1.4); if (s.dentro(u, w, 0.6) && k.libero(u, w, 0.36)) { k.L.sopra += k.spr(k.c(['sacchi', 'barile', 'anfore']), u, w, r.range(0.72, 0.9), r.range(0, 360)); k.occupa(u, w, 0.36); messi++; } }
        k.segna(uF + 0.6, s.cw - 0.4, 'Cambusa', 'La stufa è accesa: chi ci viene spinto contro prende 1d6 da fuoco.');
        k.segna(us, s.cw - s.B * 0.25 - 1.2, 'Scale', 'Collegano i ponti. Chi cade giù per le scale prende 1d6.');
      } else {
        /* ── Stiva: merci ovunque, la cella a prua, l'acqua di sentina ── */
        const uP = _tramezzo(k, s, s.uDi(0.8));
        for (let u = s.uDi(0.08); u < uP - 1; u += 1.6) {
          [-1, 1].forEach((lato) => { const w = s.cw + lato * (s.hw(s.tDi(u)) * 0.5); if (k.libero(u, w, 0.7) && r.chance(0.8)) merci(k, u, w, r.int(2, 3), ['cassa', 'barile', 'sacchi', 'botti', 'cassa']); });
        }
        k.segna(s.uDi(0.3), s.cw, 'Stiva', 'Buio pesto. Casse e botti: mezza copertura ovunque.');
        const cu = (uP + s.uDi(0.95)) / 2;
        k.L.sopra += k.spr('gabbia', cu, s.cw, Math.min(1.8, s.B * 0.4), 0); k.occupa(cu, s.cw, 0.8);
        k.L.sotto += k.spr('ossa', cu + 0.6, s.cw + 0.9, 0.8, r.range(0, 360));
        k.segna(cu, s.cw - 1.3, 'Cella', 'Sbarre di ferro: Forza CD 18 per piegarle. Dentro, un prigioniero che sa qualcosa.');
        // Acqua di sentina sul fondo
        const sw = `<ellipse cx="${k.n1(k.X(s.uDi(0.5)))}" cy="${k.n1(k.Y(s.cw + s.B * 0.15))}" rx="${k.n1(k.S * 2.4)}" ry="${k.n1(k.S * 0.6)}"/>`;
        k.L.terra += `<g fill="url(#bm-p-terreno-acqua-bassa)" opacity="0.5" filter="url(#carto-b4)">${sw}</g>`;
      }
    });
    return nome;
  };

  Object.assign(CartoBattagliaScene, { nave, nave_arrembaggio, castello, castello_tempio, castello_banchetto, miniera, fogne, citta, citta_piazzetta, navepiani });
})();

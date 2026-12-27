/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   BOSS.JS — Nello scontro, sotto il nome dei mostri che li hanno:
   azioni leggendarie e Resistenza leggendaria da spuntare, e poteri con
   ricarica (es. soffio 5-6) con il promemoria di tirare il d6 a inizio
   turno. I numeri si leggono dalla scheda (Compendio, homebrew, PNG);
   dalla scheda aperta nello scontro si possono cambiare (es. nella tana).

   Dati nel combattente: c.boss = { leg, res } (solo se cambiati a mano),
   c.spesi = { leg, res, ric: { nome: true }, tira: true }.
   ============================================================ */

const Boss = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const testo = (x) => typeof x === 'string' ? x : Array.isArray(x) ? x.map(testo).join('\n') : x && typeof x === 'object' ? [x.nome || x.name || '', x.descrizione || x.desc || ''].join(': ') : '';
  const primo = (t, re, altrimenti) => { const m = String(t).match(re); return m ? parseInt(m[1], 10) || altrimenti : 0; };

  // ── Cosa sa fare: dalla scheda da cui viene ──
  const _daTesto = (tratti, azioni, leg) => {
    const ric = [];
    (tratti + '\n' + azioni).split('\n').forEach((r) => {
      const m = r.match(/^\s*(.{2,60}?)\s*[(\[]\s*(?:ricarica|recharge)\s*(\d)(?:\s*[-–—]\s*6)?\s*[)\]]/i);
      if (m) ric.push({ nome: m[1].replace(/^[-*•\s]+/, ''), da: +m[2] });
    });
    return { leg, res: primo(tratti, /resistenza leggendaria\s*\(?\s*(\d+)?/i, 3), ric };
  };
  let _chiesto = false;
  const _fonte = (c) => {
    if (c.npcId) {
      const n = (App.getActiveCampaign()?.npcs || []).find((x) => x.id === c.npcId);
      if (n) return _daTesto(testo(n.tratti), testo(n.azioni), testo(n.azioniLeggendarie).trim() ? 3 : 0);
    }
    if (c.homebrewId) {
      const h = (Compendio._getHB ? Compendio._getHB() : []).find((x) => x.id === c.homebrewId);
      // Il campo raccoglie anche azioni bonus e reazioni: contano solo se si parla di leggendarie
      if (h) return _daTesto(testo(h.tratti), testo(h.azioni), primo(testo(h.legact), /(\d+) azioni leggendarie/i, 3) || (/leggendari/i.test(testo(h.legact)) ? 3 : 0));
    }
    if (c.tipo === 'pg') return null;
    if (!MonsterCache.isLoaded()) {
      if (!_chiesto) { _chiesto = true; MonsterCache.load().then(() => Sessione.conCombattente(c.id, null)).catch(() => {}); }
      return null;
    }
    const m = (c.monsterId && MonsterCache.get(c.monsterId)) || MonsterCache.getAll().find((x) => x.nome === c.nome || x.nome === String(c.nome || '').replace(/\s+#\d+$/, ''));
    if (!m) return null;
    const l = m.azioni_leggendarie, ha = Array.isArray(l) ? l.length : l?.azioni?.length;
    return _daTesto(testo(m.tratti), testo(m.azioni), ha ? primo(l.utilizzi || '3', /(\d+)/, 3) || 3 : 0);
  };
  const poteri = (c) => {
    if (c.tipo === 'pg') return { leg: 0, res: 0, ric: [] };
    const f = _fonte(c) || { leg: 0, res: 0, ric: [] };
    return { ...f, leg: c.boss?.leg ?? f.leg, res: c.boss?.res ?? f.res };
  };

  // ── Riga sotto il nome ──
  const _spese = (c) => ({ leg: 0, res: 0, ric: {}, ...(c.spesi || {}) });
  const _segni = (c, k, tot, nome) => {
    if (!tot) return '';
    const resta = Math.max(0, tot - _spese(c)[k]);
    return '<div class="boss-riga"><span>' + nome + ' <b>' + resta + '/' + tot + '</b></span><span class="boss-segni">' +
      Array.from({ length: tot }, (_, i) => '<button type="button" class="boss-segno' + (i < resta ? ' pieno' : '') + '" onclick="Boss.segna(\'' + c.id + '\',\'' + k + '\',' + (i < resta ? 1 : -1) + ')" aria-label="' + (i < resta ? 'Usa: ' : 'Restituisci: ') + nome + '"></button>').join('') + '</span></div>';
  };
  const riga = (c) => {
    const p = poteri(c), s = _spese(c);
    if (!p.leg && !p.res && !p.ric.length) return '';
    return '<div class="boss">' + _segni(c, 'leg', p.leg, 'Azioni leggendarie') + _segni(c, 'res', p.res, 'Resistenza leggendaria') +
      p.ric.map((r, i) => {
        const giu = !!s.ric[r.nome], num = r.da < 6 ? r.da + '–6' : '6';
        return '<div class="boss-riga' + (giu && s.tira ? ' ora' : '') + '"><span>' + esc(r.nome) + (giu ? ' <b>usato</b>, torna con ' + num : ' <b>pronto</b>') + '</span>' +
          '<span class="boss-tasti">' + (giu ? '<button type="button" class="btn btn-sm ' + (s.tira ? 'btn-primary' : 'btn-secondary') + '" onclick="Boss.tira(\'' + c.id + '\',' + i + ')">Tira d6</button><button type="button" class="btn btn-ghost btn-sm" onclick="Boss.usa(\'' + c.id + '\',' + i + ',false)">Pronto</button>'
            : '<button type="button" class="btn btn-secondary btn-sm" onclick="Boss.usa(\'' + c.id + '\',' + i + ',true)">Usa</button>') + '</span></div>';
      }).join('') + '</div>';
  };

  const segna = (id, k, n) => Sessione.conCombattente(id, (c) => { const s = _spese(c), tot = poteri(c)[k]; c.spesi = { ...s, [k]: Math.max(0, Math.min(tot, s[k] + n)) }; });
  const usa = (id, i, si) => Sessione.conCombattente(id, (c) => { const s = _spese(c), r = poteri(c).ric[i]; if (!r) return; const ric = { ...s.ric }; if (si) ric[r.nome] = true; else delete ric[r.nome]; c.spesi = { ...s, ric, tira: si ? false : s.tira }; });
  const tira = (id, i) => Sessione.conCombattente(id, (c) => {
    const s = _spese(c), r = poteri(c).ric[i]; if (!r) return;
    const d = 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 6, torna = d >= r.da, ric = { ...s.ric };
    if (torna) delete ric[r.nome];
    try { Storage.addDiceRoll('1d6', [d], d); } catch (e) {}
    c.spesi = { ...s, ric, tira: false };
    Toast.show('Ricarica di ' + r.nome + ': ' + d + (torna ? ', è di nuovo pronto' : ', non ancora'), torna ? 'success' : 'info', 3500);
  });

  // Chiamata da Sessione quando il turno passa a c
  const inizioTurno = (c, tutti) => {
    (tutti || []).forEach((x) => { if (x.spesi?.tira) x.spesi = { ...x.spesi, tira: false }; });
    if (!c || !c.spesi) return;
    const giu = Object.keys(c.spesi.ric || {});
    c.spesi = { ...c.spesi, leg: 0, tira: giu.length > 0 };
    if (giu.length && c.hp > 0) Toast.show(c.nome + ': tira la ricarica di ' + giu.join(', '), 'warning', 4500);
  };

  // Nell'intestazione: chi puo' ancora agire alla fine del turno di un altro
  const promemoria = (lista, attivo) => {
    const v = (lista || []).filter((c) => c.hp > 0 && c.id !== attivo?.id).map((c) => [c, Math.max(0, poteri(c).leg - _spese(c).leg)]).filter((x) => x[1]);
    return v.length ? '<div class="boss-promemoria">A fine turno, azioni leggendarie: ' + v.map(([c, n]) => esc(c.nome) + ' ' + n).join(', ') + '</div>' : '';
  };

  // Nella scheda aperta dallo scontro: quante ne ha
  const regola = (c) => {
    if (!c || c.tipo === 'pg') return '';
    const p = poteri(c), uno = (k, nome) => '<label>' + nome + '<input type="number" inputmode="numeric" class="form-input" min="0" max="9" value="' + p[k] + '" onchange="Boss.cambia(\'' + c.id + '\',\'' + k + '\',this.value)"></label>';
    return '<details class="boss-regola"' + (p.leg || p.res ? ' open' : '') + '><summary>È un boss?</summary><div>' + uno('leg', 'Azioni leggendarie') + uno('res', 'Resistenze leggendarie') + '</div></details>';
  };
  const cambia = (id, k, v) => Sessione.conCombattente(id, (c) => { c.boss = { ...(c.boss || {}), [k]: Math.max(0, Math.min(9, parseInt(v, 10) || 0)) }; });

  const st = document.createElement('style');
  st.textContent = `
    .boss { grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:4px 22px; padding:6px 14px; margin-top:6px; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 6%, transparent); }
    .boss-riga { display:flex; align-items:center; gap:10px; min-height:44px; font-size:0.95rem; color:var(--text-secondary); }
    .boss-riga > span:first-child { flex:1 1 auto; min-width:0; } .boss-riga b { color:var(--text-primary); }
    .boss-riga.ora { padding:0 10px; border-radius:12px; background:color-mix(in srgb, var(--accent-primary) 16%, transparent); color:var(--text-primary); }
    .boss-segni { display:flex; } .boss-tasti { display:flex; gap:6px; } .boss-tasti .btn { min-height:44px; padding:10px 16px; font-size:0.92rem; }
    .boss-segno { width:36px; height:44px; padding:0; border:0; background:none; cursor:pointer; display:grid; place-items:center; color:var(--ac); }
    .boss-segno::before { content:''; width:18px; height:18px; border:2px solid currentColor; transform:rotate(45deg); border-radius:4px; }
    .boss-segno.pieno::before { background:currentColor; }
    .boss-promemoria { font-size:0.9rem; line-height:1.45; color:var(--text-secondary); margin-top:2px; }
    .boss-regola { margin-bottom:12px; padding:4px 16px; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 6%, transparent); }
    .boss-regola div { display:flex; flex-wrap:wrap; gap:10px 18px; padding:4px 0 12px; } .boss-regola label { display:flex; align-items:center; gap:8px; font-size:0.95rem; } .boss-regola input { width:72px; min-height:44px; }
    @media (max-width:700px) { .boss { flex-direction:column; } }`;
  document.head.appendChild(st);

  return { riga, segna, usa, tira, inizioTurno, promemoria, regola, cambia, poteri };
})();
